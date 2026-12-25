"""Cassava data preparation, training, evaluation and model definitions."""
from __future__ import annotations
import argparse, hashlib, json, os, random, time
from pathlib import Path
import numpy as np
import pandas as pd
from PIL import Image, UnidentifiedImageError
import torch
import torchvision
from torch import nn
from torch.utils.data import Dataset, DataLoader
from torchvision import transforms, models
from sklearn.model_selection import train_test_split
from sklearn.metrics import accuracy_score, precision_recall_fscore_support, confusion_matrix

ROOT = Path(__file__).resolve().parents[1]
RAW = ROOT / "data" / "raw"
ART = Path(os.environ.get("CASSAVA_ARTIFACTS_DIR", ROOT / "backend" / "artifacts"))
NAMES = ["Cassava Bacterial Blight (CBB)", "Cassava Brown Streak Disease (CBSD)", "Cassava Green Mottle (CGM)", "Cassava Mosaic Disease (CMD)", "Healthy"]
SEED = 42

def seed_all(seed=SEED):
    random.seed(seed); np.random.seed(seed); torch.manual_seed(seed)
    if torch.cuda.is_available(): torch.cuda.manual_seed_all(seed)

def validate():
    csv, mapping, images = RAW/"train.csv", RAW/"label_num_to_disease_map.json", RAW/"train_images"
    if not csv.exists() or not mapping.exists() or not images.is_dir(): raise FileNotFoundError(f"Dataset files missing under {RAW}. Extract the archive there first.")
    df = pd.read_csv(csv)
    if not {"image_id", "label"}.issubset(df.columns): raise ValueError("train.csv requires image_id and label columns")
    df.label = pd.to_numeric(df.label, errors="raise").astype(int)
    if not df.label.between(0,4).all(): raise ValueError("Labels must be in range 0–4")
    mp = json.loads(mapping.read_text(encoding="utf-8")); actual=[mp[str(i)] for i in range(5)]
    if actual != NAMES: raise ValueError(f"Unexpected class mapping: {actual}")
    missing=[]; bad=[]; hashes={}; duplicates=[]
    for name in df.image_id:
        p=images/str(name)
        if not p.is_file(): missing.append(str(name)); continue
        try:
            with Image.open(p) as im: im.verify()
            digest=hashlib.sha256(p.read_bytes()).hexdigest()
            if digest in hashes: duplicates.append([hashes[digest],str(name)])
            else: hashes[digest]=str(name)
        except (OSError, UnidentifiedImageError): bad.append(str(name))
    report={"rows":len(df),"class_names":NAMES,"class_counts":{NAMES[int(k)]:int(v) for k,v in df.label.value_counts().sort_index().items()},"missing":missing,"unreadable":bad,"duplicate_content_pairs":duplicates[:100],"duplicate_pair_count":len(duplicates)}
    ART.mkdir(parents=True,exist_ok=True); (ART/"dataset_report.json").write_text(json.dumps(report,indent=2),encoding="utf-8")
    if missing or bad: raise ValueError(f"Data integrity failed: {len(missing)} missing, {len(bad)} unreadable. See artifacts/dataset_report.json")
    print(json.dumps(report,indent=2)); return df

def make_split():
    df=validate(); train, rem=train_test_split(df,test_size=.30,random_state=SEED,stratify=df.label); val,test=train_test_split(rem,test_size=.5,random_state=SEED,stratify=rem.label)
    out=pd.concat([train.assign(split="train"),val.assign(split="validation"),test.assign(split="test")]); out.to_csv(ART/"split_manifest.csv",index=False); print(f"Saved {len(out)} rows; 70/15/15, seed={SEED}")

class Leaves(Dataset):
    def __init__(self, rows, aug):
        self.rows=rows.reset_index(drop=True); self.tf=transforms.Compose(([transforms.RandomResizedCrop(224,scale=(.75,1)),transforms.RandomHorizontalFlip(),transforms.RandomRotation(15)] if aug else [transforms.Resize((224,224))])+[transforms.ToTensor(),transforms.Normalize([.485,.456,.406],[.229,.224,.225])])
    def __len__(self): return len(self.rows)
    def __getitem__(self,i):
        r=self.rows.iloc[i]
        with Image.open(RAW/"train_images"/str(r.image_id)) as im: x=self.tf(im.convert("RGB"))
        return x,int(r.label)

class Baseline(nn.Module):
    def __init__(self):
        super().__init__(); self.features=nn.Sequential(nn.Conv2d(3,32,3,padding=1),nn.BatchNorm2d(32),nn.ReLU(),nn.MaxPool2d(2),nn.Conv2d(32,64,3,padding=1),nn.BatchNorm2d(64),nn.ReLU(),nn.MaxPool2d(2),nn.Conv2d(64,128,3,padding=1),nn.BatchNorm2d(128),nn.ReLU(),nn.MaxPool2d(2),nn.Conv2d(128,256,3,padding=1),nn.BatchNorm2d(256),nn.ReLU(),nn.AdaptiveAvgPool2d(1)); self.classifier=nn.Linear(256,5)
    def forward(self,x): return self.classifier(self.features(x).flatten(1))

def build(name, pretrained=False):
    if name=="cnn": return Baseline()
    weights=models.MobileNet_V2_Weights.DEFAULT if pretrained else None
    m=models.mobilenet_v2(weights=weights); m.classifier[1]=nn.Linear(m.last_channel,5); return m

def train(name, epochs=12, batch=32):
    seed_all(); dev=torch.device("cuda" if torch.cuda.is_available() else "cpu"); print(f"device={dev}; gpu={torch.cuda.get_device_name(0) if dev.type=='cuda' else 'none'}; cuda={torch.version.cuda}")
    manifest=ART/"split_manifest.csv"
    if not manifest.exists(): raise FileNotFoundError("Run `python ml.py split` first")
    df=pd.read_csv(manifest); train_df=df[df.split=="train"]; val_df=df[df.split=="validation"]
    loaders={"train":DataLoader(Leaves(train_df,True),batch_size=batch,shuffle=True,num_workers=0,pin_memory=dev.type=="cuda"),"validation":DataLoader(Leaves(val_df,False),batch_size=batch,num_workers=0,pin_memory=dev.type=="cuda")}
    model=build(name,pretrained=name=="mobilenet_v2").to(dev); counts=train_df.label.value_counts().reindex(range(5),fill_value=1).values; weights=torch.tensor(len(train_df)/(5*counts),dtype=torch.float,device=dev)
    lr=1e-4 if name=="mobilenet_v2" else 3e-4; opt=torch.optim.AdamW(model.parameters(),lr=lr); criterion=nn.CrossEntropyLoss(weight=weights); best=-1; stale=0; curves=[]; started=time.time(); started_at=time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime())
    for epoch in range(epochs):
        model.train(); loss_sum=0
        for x,y in loaders["train"]:
            x,y=x.to(dev),y.to(dev); opt.zero_grad(set_to_none=True); loss=criterion(model(x),y); loss.backward(); opt.step(); loss_sum+=loss.item()
        model.eval(); ys=[]; ps=[]
        with torch.no_grad():
            for x,y in loaders["validation"]: ps.extend(model(x.to(dev)).argmax(1).cpu().tolist()); ys.extend(y.tolist())
        _,_,f1,_=precision_recall_fscore_support(ys,ps,average="macro",zero_division=0); curves.append({"epoch":epoch+1,"loss":loss_sum/len(loaders["train"]),"val_macro_f1":float(f1)}); print(curves[-1])
        if f1>best:
            best=f1; stale=0; torch.save({"model":model.state_dict(),"name":name,"seed":SEED,"config":{"epochs_max":epochs,"batch_size":batch,"lr":opt.param_groups[0]["lr"],"optimizer":"AdamW","loss":"class-weighted cross entropy","image_size":224,"early_stopping_patience":3,"pretrained":name=="mobilenet_v2"},"class_names":NAMES},ART/f"{name}.pt")
        else: stale+=1
        if stale>=3: break
    (ART/f"{name}_training.json").write_text(json.dumps({"model":name,"seed":SEED,"started_at_utc":started_at,"epochs_completed":len(curves),"batch_size":batch,"optimizer":"AdamW","learning_rate":lr,"loss":"class-weighted cross entropy","device":str(dev),"gpu":torch.cuda.get_device_name(0) if dev.type=="cuda" else None,"cuda":torch.version.cuda,"torch":torch.__version__,"torchvision":torchvision.__version__,"parameter_count":sum(p.numel() for p in model.parameters()),"seconds":time.time()-started,"curves":curves},indent=2))

def evaluate(name):
    dev=torch.device("cuda" if torch.cuda.is_available() else "cpu"); ck=torch.load(ART/f"{name}.pt",map_location=dev,weights_only=False); m=build(name).to(dev); m.load_state_dict(ck["model"]); m.eval(); df=pd.read_csv(ART/"split_manifest.csv"); loader=DataLoader(Leaves(df[df.split=="test"],False),batch_size=32,num_workers=0); ys=[]; ps=[]; t=time.perf_counter()
    with torch.no_grad():
        for x,y in loader: ps.extend(m(x.to(dev)).argmax(1).cpu().tolist()); ys.extend(y.tolist())
    if dev.type=="cuda": torch.cuda.synchronize()
    latency=(time.perf_counter()-t)/len(ys)*1000; p,r,f,_=precision_recall_fscore_support(ys,ps,labels=range(5),zero_division=0)
    majority=int(df[df.split=="train"].label.value_counts().idxmax()); base=[majority]*len(ys); bp,br,bf,_=precision_recall_fscore_support(ys,base,labels=range(5),zero_division=0)
    baseline={"name":"Majority-class baseline","predicted_class":NAMES[majority],"accuracy":float(accuracy_score(ys,base)),"macro_f1":float(bf.mean()),"weighted_f1":float(precision_recall_fscore_support(ys,base,average="weighted",zero_division=0)[2]),"per_class":[{"name":NAMES[i],"precision":float(bp[i]),"recall":float(br[i]),"f1":float(bf[i])} for i in range(5)],"confusion_matrix":confusion_matrix(ys,base,labels=range(5)).tolist()}
    result={"status":"ready","model":name,"timestamp":time.strftime("%Y-%m-%dT%H:%M:%SZ",time.gmtime()),"device":str(dev),"class_names":NAMES,"accuracy":accuracy_score(ys,ps),"macro_precision":float(p.mean()),"macro_recall":float(r.mean()),"macro_f1":float(f.mean()),"weighted_f1":precision_recall_fscore_support(ys,ps,average="weighted",zero_division=0)[2],"per_class":[{"name":NAMES[i],"precision":float(p[i]),"recall":float(r[i]),"f1":float(f[i])} for i in range(5)],"confusion_matrix":confusion_matrix(ys,ps,labels=range(5)).tolist(),"majority_baseline":baseline,"inference_ms_per_image":latency,"test_samples":len(ys)}
    (ART/f"{name}_metrics.json").write_text(json.dumps(result,indent=2)); print(json.dumps(result,indent=2))

if __name__=="__main__":
    ap=argparse.ArgumentParser(); ap.add_argument("command",choices=["validate","split","train","evaluate"]); ap.add_argument("--model",choices=["cnn","mobilenet_v2"]); ap.add_argument("--epochs",type=int,default=12); ap.add_argument("--batch",type=int,default=32); a=ap.parse_args()
    if a.command=="validate": validate()
    elif a.command=="split": make_split()
    elif a.command=="train": train(a.model,a.epochs,a.batch)
    else: evaluate(a.model)
