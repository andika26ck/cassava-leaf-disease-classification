import { useEffect, useState } from 'react'
const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
type Metric = {status:string; accuracy?:number; macro_f1?:number; weighted_f1?:number; inference_ms_per_image?:number; device?:string; per_class?:{name:string;recall:number;f1:number}[]; confusion_matrix?:number[][]; timestamp?:string; majority_baseline?:{predicted_class:string;accuracy:number;macro_f1:number;weighted_f1:number}; training?:{curves:{epoch:number;loss:number;val_macro_f1:number}[];seconds:number;gpu?:string|null}}
type Result = {predicted_class:{name:string};confidence:number;probabilities:{name:string;probability:number}[];gradcam:{available:boolean;overlay_data_url:string|null};notice:string}
export default function App() {
  const [page,setPage]=useState(()=>['analysis','evaluation','dataset'].includes(location.hash.slice(1))?location.hash.slice(1):'analysis'),[file,setFile]=useState<File|null>(null),[preview,setPreview]=useState(''),[model,setModel]=useState('mobilenet_v2'),[busy,setBusy]=useState(false),[result,setResult]=useState<Result|null>(null),[opacity,setOpacity]=useState(55),[metrics,setMetrics]=useState<Record<string,Metric>>({}),[status,setStatus]=useState('memeriksa layanan')
  useEffect(()=>{if(!file){setPreview('');return}const u=URL.createObjectURL(file);setPreview(u);return()=>URL.revokeObjectURL(u)},[file])
  useEffect(()=>{fetch(`${API_BASE}/api/health`).then(r=>r.json()).then(d=>setStatus(`layanan aktif · ${d.device}`)).catch(()=>setStatus('API belum aktif')); fetch(`${API_BASE}/api/metrics`).then(r=>r.json()).then(d=>setMetrics(d.models||{})).catch(()=>{})},[])
  useEffect(()=>{const sync=()=>{const p=location.hash.slice(1);setPage(['analysis','evaluation','dataset'].includes(p)?p:'analysis')};addEventListener('hashchange',sync);return()=>removeEventListener('hashchange',sync)},[])
  async function run(){if(!file)return;setBusy(true);setResult(null);try{const fd=new FormData();fd.append('file',file);fd.append('model',model);fd.append('gradcam','true');const r=await fetch(`${API_BASE}/api/predict`,{method:'POST',body:fd});const d=await r.json();if(!r.ok)throw Error(d.detail||'Gagal');setResult(d)}catch(e){alert(e instanceof Error?e.message:'Gagal')}finally{setBusy(false)}}
  return (
    <main className="shell">
      <aside className="sidebar" aria-label="Navigasi utama">
        <div className="brand"><span className="brand-mark">C</span><span>Cassava<br />Field Lab</span></div>
        <nav>
          <a className={page==='analysis'?'active':''} href="#analysis" onClick={()=>setPage('analysis')}>Analisis</a>
          <a className={page==='evaluation'?'active':''} href="#evaluation" onClick={()=>setPage('evaluation')}>Evaluasi model</a>
          <a className={page==='dataset'?'active':''} href="#dataset" onClick={()=>setPage('dataset')}>Dataset & metode</a>
        </nav>
        <p className="local-status"><span /> {status}</p>
      </aside>
      <section className="content" id={page}>
        <header className="page-heading">
          <p className="eyebrow">PLANT PATHOLOGY · UAP MACHINE LEARNING</p>
          <h1>{page==='analysis'?'Analisis daun singkong':page==='evaluation'?'Evaluasi model':'Dataset & metode'}</h1>
          <p>{page==='analysis'?'Unggah satu foto untuk melihat prediksi kelas dan visualisasi Grad-CAM.':page==='evaluation'?'Bandingkan performa test split dan pola kesalahan kedua model.':'Sumber data, distribusi label, dan protokol eksperimen.'}</p>
        </header>
        {page==='analysis'&&<section className="panel upload-panel">
          <div className="panel-title"><div><p className="eyebrow">LANGKAH 01</p><h2>Pilih gambar daun</h2></div><span className="step-number">01</span></div>
          <label className="dropzone" htmlFor="leaf-image" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();const f=e.dataTransfer.files[0];if(f&&['image/jpeg','image/png'].includes(f.type)&&f.size<=10*1024*1024){setFile(f);setResult(null)}else if(f)alert('Pilih JPEG/PNG maksimum 10 MB.')}}>
            <span className="upload-icon" aria-hidden="true">↑</span>
            <strong>Tarik gambar ke sini</strong>
            <span>atau pilih file dari perangkat · JPG / PNG</span>
            <input id="leaf-image" type="file" accept="image/jpeg,image/png" onChange={e=>{const f=e.target.files?.[0];if(f&&(!['image/jpeg','image/png'].includes(f.type)||f.size>10*1024*1024)){alert('Pilih JPEG/PNG maksimum 10 MB.');e.currentTarget.value='';return}setFile(f||null);setResult(null)}} />
          </label>
          {file&&<div className="preview"><img src={preview} alt="Pratinjau gambar daun yang dipilih"/><span>{file.name}</span><button onClick={()=>{setFile(null);setResult(null)}}>Hapus</button></div>}
          <div className="controls"><label htmlFor="model">Model</label><select id="model" value={model} onChange={e=>setModel(e.target.value)}><option value="mobilenet_v2">MobileNetV2</option><option value="cnn">CNN baseline</option></select><button type="button" disabled={!file||busy} onClick={run}>{busy?'Menganalisis…':'Analisis gambar'}</button></div>
          {!file&&<p className="hint">Pilih gambar JPEG atau PNG, maksimum 10 MB.</p>}
        </section>}
        {page==='analysis'&&result&&<section className="panel results" aria-live="polite"><p className="eyebrow">HASIL PREDIKSI · {model}</p><h2>{result.predicted_class.name}</h2><p>Keyakinan model { (result.confidence*100).toFixed(1)}%</p><h3>Probabilitas kelas</h3>{result.probabilities.map(p=><div className="prob" key={p.name}><span>{p.name}</span><strong>{(p.probability*100).toFixed(1)}%</strong><meter min="0" max="1" value={p.probability}/></div>)}{result.gradcam.available&&result.gradcam.overlay_data_url&&<div className="cam"><h3>Grad-CAM</h3><label>Opasitas {opacity}% <input type="range" min="0" max="100" value={opacity} onChange={e=>setOpacity(+e.target.value)}/></label><div className="cam-image"><img src={preview} alt="Gambar asli"/><img src={result.gradcam.overlay_data_url} style={{opacity:opacity/100}} alt="Overlay Grad-CAM"/></div></div>}<p className="hint">{result.notice}</p></section>}
        {page==='evaluation'&&<section className="panel"><h2>Evaluasi model</h2>{['cnn','mobilenet_v2'].map(k=>{const m=metrics[k];return <article key={k}><h3>{k==='cnn'?'CNN baseline':'MobileNetV2'}</h3>{m?.status==='ready'?<><p>Test split · {m.timestamp} · Accuracy {(m.accuracy!*100).toFixed(1)}% · Macro-F1 {(m.macro_f1!*100).toFixed(1)}% · Weighted-F1 {(m.weighted_f1!*100).toFixed(1)}% · Inferensi {m.inference_ms_per_image?.toFixed(2)} ms/gambar ({m.device})</p>{m.majority_baseline&&<p className="baseline-note"><strong>Baseline mayoritas ({m.majority_baseline.predicted_class})</strong> · Accuracy {(m.majority_baseline.accuracy*100).toFixed(1)}% · Macro-F1 {(m.majority_baseline.macro_f1*100).toFixed(1)}% · Weighted-F1 {(m.majority_baseline.weighted_f1*100).toFixed(1)}%</p>}<div className="class-results">{m.per_class?.map(c=><p key={c.name}><strong>{c.name}</strong><br/>Recall {(c.recall*100).toFixed(1)}% · F1 {(c.f1*100).toFixed(1)}%</p>)}</div>{m.training&&<><h4>Kurva training: loss train dan macro-F1 validation</h4><div className="table-scroll"><table><thead><tr><th>Epoch</th><th>Train loss</th><th>Validation macro-F1</th></tr></thead><tbody>{m.training.curves.map(c=><tr key={c.epoch}><th>{c.epoch}</th><td>{c.loss.toFixed(3)}</td><td>{c.val_macro_f1.toFixed(3)}</td></tr>)}</tbody></table></div><p className="hint">Training {Math.round(m.training.seconds/60)} menit · {m.training.gpu||'CPU'}</p></>}{m.confusion_matrix&&<><h4>Confusion matrix (baris aktual, kolom prediksi)</h4><div className="table-scroll"><table><thead><tr><th>Aktual ↓ / Prediksi →</th>{m.per_class?.map(c=><th key={c.name}>{c.name}</th>)}</tr></thead><tbody>{m.confusion_matrix.map((row,i)=><tr key={i}><th>{m.per_class?.[i]?.name}</th>{row.map((v,j)=><td key={j}>{v}</td>)}</tr>)}</tbody></table></div></>}</>:<p>Hasil belum tersedia. Jalankan training dan evaluasi untuk model ini.</p>}</article>})}</section>}
        {page==='dataset'&&<section className="panel"><h2>Dataset & metode</h2><p>Dataset kompetisi Kaggle Cassava Leaf Disease Classification: validasi aktual menemukan 21.397 gambar berlabel, semua file terbaca dan tidak ada duplikasi hash. Pembagian stratified 70/15/15 dengan seed 42; augmentasi hanya untuk train, resize 224×224. Training memakai class weighted cross entropy.</p><div className="class-results"><p>Cassava Bacterial Blight (CBB): 1.087</p><p>Cassava Brown Streak Disease (CBSD): 2.189</p><p>Cassava Green Mottle (CGM): 2.386</p><p>Cassava Mosaic Disease (CMD): 13.158</p><p>Healthy: 2.577</p></div><p>CMD berjumlah 61,5%, sehingga macro-F1 dan recall per kelas perlu dibaca bersama accuracy. MobileNetV2 menggunakan bobot ImageNet dan fine-tuning seluruh jaringan.</p><p>Grad-CAM menyoroti aktivasi yang berkontribusi pada keluaran model; ini bukan validasi diagnosis atau batas penyakit.</p></section>}
        {page==='analysis'&&<section className="notice"><strong>Catatan penggunaan</strong><p>Prediksi dan Grad-CAM merupakan keluaran model eksperimen akademik, bukan diagnosis ahli.</p></section>}
      </section>
    </main>
  );
}
