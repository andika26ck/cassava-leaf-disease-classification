"""Select one correct and one incorrect held-out example per model for Grad-CAM review."""
import base64, io, json
from pathlib import Path
import pandas as pd
import torch
from torch.utils.data import DataLoader
from fastapi.testclient import TestClient
from app.main import app
from ml import ART, NAMES, Leaves, build

def main():
    device=torch.device("cuda" if torch.cuda.is_available() else "cpu")
    manifest=pd.read_csv(ART/"split_manifest.csv"); rows=manifest[manifest.split=="test"].reset_index(drop=True)
    audit=ART/"gradcam_audit"; audit.mkdir(parents=True,exist_ok=True); report=[]; client=TestClient(app)
    for name in ("cnn","mobilenet_v2"):
        ck=torch.load(ART/f"{name}.pt",map_location=device,weights_only=False); model=build(name).to(device); model.load_state_dict(ck["model"]); model.eval()
        loader=DataLoader(Leaves(rows,False),batch_size=32,shuffle=False,num_workers=0); selected=[]; offset=0
        with torch.inference_mode():
            for images,labels in loader:
                preds=model(images.to(device)).argmax(1).cpu().tolist()
                for j,(actual,pred) in enumerate(zip(labels.tolist(),preds)):
                    kind="correct" if actual==pred else "incorrect"
                    if not any(x["kind"]==kind for x in selected): selected.append({"index":offset+j,"kind":kind,"actual":actual,"predicted":pred})
                    if len(selected)==2: break
                offset+=len(labels)
                if len(selected)==2: break
        for item in selected:
            row=rows.iloc[item["index"]]; image_path=Path(__file__).resolve().parents[1]/"data"/"raw"/"train_images"/str(row.image_id)
            with image_path.open("rb") as f: response=client.post("/api/predict",data={"model":name,"gradcam":"true"},files={"file":(image_path.name,f,"image/jpeg")})
            response.raise_for_status(); payload=response.json(); overlay=payload["gradcam"]["overlay_data_url"]
            if not overlay: raise RuntimeError(f"Grad-CAM absent for {name}/{row.image_id}")
            image_bytes=base64.b64decode(overlay.split(",",1)[1]); filename=f"{name}_{item['kind']}_{row.image_id}.png"; (audit/filename).write_bytes(image_bytes)
            from PIL import Image
            base=Image.open(image_path).convert("RGBA"); heat=Image.open(io.BytesIO(image_bytes)).convert("RGBA"); composite=Image.alpha_composite(base,heat); composite_name=f"{name}_{item['kind']}_{row.image_id}_review.png"; composite.save(audit/composite_name)
            report.append({"model":name,"sample_id":str(row.image_id),"actual_class":NAMES[item["actual"]],"predicted_class":NAMES[item["predicted"]],"case":item["kind"],"confidence":payload["confidence"],"overlay_file":filename,"review_composite":composite_name})
    (audit/"review.json").write_text(json.dumps({"device":str(device),"samples":report,"interpretation":"Check whether highlighted regions plausibly overlap leaf tissue. Grad-CAM is model sensitivity, not disease ground-truth localization."},indent=2),encoding="utf-8")
    print(json.dumps(report,indent=2))
if __name__=="__main__": main()
