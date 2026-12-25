from pathlib import Path
import base64, io, json
import os
import torch
from fastapi import FastAPI, UploadFile, File, Form, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import FileResponse
from PIL import Image, UnidentifiedImageError
from torchvision import transforms
try:
    from ..ml import ART, NAMES, ROOT, build
except ImportError:  # Supports the documented `cd backend; uvicorn app.main:app` command.
    from ml import ART, NAMES, ROOT, build

app=FastAPI(title="Cassava Leaf Disease Classifier",version="1.0.0")
origins=[origin.strip() for origin in os.environ.get("CORS_ORIGINS", "http://127.0.0.1:5173,http://localhost:5173").split(",") if origin.strip()]
app.add_middleware(CORSMiddleware,allow_origins=origins,allow_credentials=False,allow_methods=["GET","POST","OPTIONS"],allow_headers=["*"])
DEVICE=torch.device("cuda" if torch.cuda.is_available() else "cpu")
MODELS={}; TRANSFORM=transforms.Compose([transforms.Resize((224,224)),transforms.ToTensor(),transforms.Normalize([.485,.456,.406],[.229,.224,.225])])
NOTICE="Hasil ini adalah prediksi model untuk demonstrasi akademik, bukan diagnosis ahli. Grad-CAM bukan bukti batas penyakit."
def load_model(name):
    if name not in ("cnn","mobilenet_v2"): raise HTTPException(400,"Model identifier tidak dikenal")
    if name not in MODELS:
        path=ART/f"{name}.pt"
        if not path.is_file(): raise HTTPException(503,f"Checkpoint {name} belum tersedia. Jalankan training terlebih dahulu.")
        try:
            ck=torch.load(path,map_location=DEVICE,weights_only=False); model=build(name).to(DEVICE); model.load_state_dict(ck["model"]); model.eval(); MODELS[name]=model
        except Exception as e: raise HTTPException(503,f"Checkpoint {name} tidak dapat dimuat: {e}")
    return MODELS[name]
@app.get("/api/health")
def health(): return {"status":"ok","device":str(DEVICE),"models":{m:{"available":(ART/f"{m}.pt").is_file()} for m in ("cnn","mobilenet_v2")}}
@app.get("/api/metrics")
def metrics():
    data={}
    for m in ("cnn","mobilenet_v2"):
        p=ART/f"{m}_metrics.json"; data[m]=json.loads(p.read_text()) if p.exists() else {"status":"not_ready","message":"Evaluasi belum dijalankan."}
        training=ART/f"{m}_training.json"
        if p.exists() and training.exists(): data[m]["training"] = json.loads(training.read_text())
    return {"status":"ready" if any(x.get("status")=="ready" for x in data.values()) else "not_ready","models":data}
@app.post("/api/predict")
def predict(file:UploadFile=File(...), model:str=Form(...), gradcam:bool=Form(True)):
    if file.content_type not in ("image/jpeg","image/png"): raise HTTPException(415,"Unggah berkas JPEG atau PNG.")
    raw=file.file.read(10*1024*1024+1)
    if len(raw)>10*1024*1024: raise HTTPException(413,"Ukuran gambar maksimum 10 MB.")
    try: img=Image.open(io.BytesIO(raw)).convert("RGB")
    except (UnidentifiedImageError,OSError): raise HTTPException(400,"Isi berkas bukan gambar yang dapat dibaca.")
    m=load_model(model); x=TRANSFORM(img).unsqueeze(0).to(DEVICE); activation={}; grad={}; handle=None; target=m.features[-1] if model=="mobilenet_v2" else m.features[-3]
    if gradcam:
        def capture(mod, inp, out):
            activation["v"] = out
            out.register_hook(lambda g: grad.update(v=g))
        handle=target.register_forward_hook(capture)
    with torch.enable_grad() if gradcam else torch.no_grad():
        logits=m(x); probs=torch.softmax(logits,1)[0]; idx=int(probs.argmax())
        if gradcam: logits[0,idx].backward()
    if handle: handle.remove()
    overlay=None
    if gradcam and "v" in activation and "v" in grad:
        a=activation["v"][0].detach(); g=grad["v"][0].detach(); cam=torch.relu((g.mean((1,2),keepdim=True)*a).sum(0)); cam=cam/(cam.max()+1e-8); cam=torch.nn.functional.interpolate(cam[None,None],size=(img.height,img.width),mode="bilinear",align_corners=False)[0,0].cpu().numpy()
        import numpy as np
        # Transparent warm overlay: low-activation background stays visually untouched.
        green=(255*(1-.72*cam)).clip(0,255); alpha=(np.clip((cam-.12)/.88,0,1)*205).astype("uint8")
        rgba=np.stack([np.full_like(cam,255),green,np.full_like(cam,35),alpha],-1).astype("uint8")
        bio=io.BytesIO(); Image.fromarray(rgba,mode="RGBA").save(bio,format="PNG"); overlay="data:image/png;base64,"+base64.b64encode(bio.getvalue()).decode()
    return {"model":model,"predicted_class":{"id":idx,"name":NAMES[idx]},"confidence":float(probs[idx]),"probabilities":[{"id":i,"name":n,"probability":float(probs[i])} for i,n in enumerate(NAMES)],"gradcam":{"available":overlay is not None,"overlay_data_url":overlay},"notice":NOTICE}
@app.get("/{path:path}")
def frontend(path:str):
    f=ROOT/"frontend"/"dist"/(path or "index.html")
    if f.is_file(): return FileResponse(f)
    index=ROOT/"frontend"/"dist"/"index.html"
    if index.exists(): return FileResponse(index)
    raise HTTPException(404,"Frontend build belum tersedia.")
