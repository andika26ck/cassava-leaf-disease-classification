# Cassava Leaf Disease Classification

Aplikasi web lokal untuk eksperimen klasifikasi lima kelas daun singkong memakai CNN baseline, MobileNetV2, dan Grad-CAM. Keluaran bersifat akademik, bukan diagnosis ahli.

## Status dan dataset

Pipeline aplikasi sudah dijalankan pada GPU RTX 4060 Laptop (CUDA 12.1). Hasil di bawah berasal dari test split tersimpan yang sama untuk kedua model; jangan gunakan test set untuk pemilihan model.

Dataset berasal dari [Kaggle Cassava Leaf Disease Classification](https://www.kaggle.com/competitions/cassava-leaf-disease-classification). Arsip sumber berisi 21.397 gambar berlabel. Label canonical: CBB 1.087, CBSD 2.189, CGM 2.386, CMD 13.158, Healthy 2.577. Arsip asli tidak perlu dipindah; ekstrak manual ke `data/raw/` sehingga terdapat `train.csv`, `label_num_to_disease_map.json`, dan `train_images/`. TFRecord/test publik tidak dipakai dalam evaluasi berlabel.

## Windows setup

Python 3.12, Node.js 24, dan PyTorch 2.5.1+cu121 telah terdeteksi pada pemeriksaan lingkungan awal. GPU terdeteksi RTX 4060 Laptop, CUDA 12.1. Hasil aktual bisa berbeda di komputer lain.

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -c "import torch; print(torch.__version__, torch.cuda.is_available()); print(torch.cuda.get_device_name(0) if torch.cuda.is_available() else 'CPU')"
```

Jika instalasi versi PyTorch yang dikunci tidak menyediakan CUDA untuk platform Anda, pasang build PyTorch yang sesuai dari instruksi resmi PyTorch sebelum training. Kode melaporkan device aktual dan memakai CPU bila CUDA tidak aktif. Bila CUDA terdeteksi tetapi training gagal karena memori, turunkan `--batch` menjadi 16 atau 8.

## Validasi, split, training, evaluasi

```powershell
cd backend
python ml.py validate
python ml.py split
python ml.py train --model cnn --epochs 12 --batch 32
python ml.py evaluate --model cnn
python ml.py train --model mobilenet_v2 --epochs 12 --batch 16
python ml.py evaluate --model mobilenet_v2
```

Validasi memeriksa file, label, mapping, decode gambar dan duplikasi konten, lalu menulis `backend/artifacts/dataset_report.json`. Split stratified 70/15/15 seed 42 disimpan dan dipakai bersama. Training memakai augmentasi hanya pada train, ImageNet normalization, class-weighted cross entropy, AdamW, checkpoint validation macro-F1 terbaik, dan early stopping tiga epoch. MobileNetV2 dilatih dengan seluruh backbone fine-tunable. Hasil evaluasi test ditulis ke JSON lokal. File tersebut dan bobot diabaikan Git.

Arsitektur CNN: empat blok Conv2d 3×3 + BatchNorm + ReLU dengan kanal 3→32→64→128→256; MaxPool setelah tiga blok pertama, AdaptiveAvgPool, lalu Linear 256→5. Jumlah parameter 390.661. MobileNetV2 memakai `MobileNet_V2_Weights.DEFAULT`, mengganti classifier menjadi lima output, dan seluruh 2.230.277 parameter dapat di-fine-tune. Konfigurasi run aktual: AdamW, weighted cross entropy, seed 42, CNN batch 32/lr 0,0003; MobileNetV2 batch 16/lr 0,0001. Checkpoint terbaik dipilih lewat macro-F1 validation, bukan test.

## Hasil eksperimen aktual

| Model | Epoch training | Accuracy | Macro-F1 | Weighted-F1 | Macro recall | Test inferensi |
|---|---:|---:|---:|---:|---:|---:|
| CNN baseline | 7 (early stop) | 0,6012 | 0,4616 | 0,6261 | 0,5164 | 5,32 ms/gambar |
| MobileNetV2 pretrained | 6 (early stop) | 0,8019 | 0,6927 | 0,8119 | 0,7227 | 5,10 ms/gambar |

Keduanya diuji pada 3.210 sampel test. Recall per kelas CNN: CBB 0,558; CBSD 0,523; CGM 0,547; CMD 0,695; Healthy 0,259. MobileNetV2: CBB 0,675; CBSD 0,650; CGM 0,721; CMD 0,873; Healthy 0,694. Hasil MobileNetV2 lebih tinggi pada split ini, termasuk recall kelas minoritas; angka tidak menjamin generalisasi ke kondisi lapangan.

Baseline yang selalu menebak kelas mayoritas dari **train split** (CMD) menghasilkan accuracy 0,615, macro-F1 0,152, dan weighted-F1 0,468 pada test split. Halaman evaluasi menampilkan perbandingan baseline dan confusion matrix. Empat heatmap Grad-CAM (contoh benar dan salah untuk tiap model) telah ditinjau; catatan kualitatifnya ada di `docs/GRADCAM_REVIEW.md`.

## Web app

```powershell
cd frontend
npm install
npm run build
cd ../backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Buka `http://127.0.0.1:8000`. API tersedia pada `/api/health`, `/api/predict`, dan `/api/metrics`. Frontend menampilkan hasil per model hanya setelah artefak evaluasi tersedia. Inferensi memvalidasi JPEG/PNG aktual dengan batas 10 MB. Grad-CAM mengacu pada layer fitur terakhir dan prediction gambar yang sama.

## Demo publik gratis

Frontend React/Vite dapat dipasang sebagai project Vercel Hobby gratis. API FastAPI dan PyTorch dipasang sebagai Docker service Railway Free. Railway Free tidak meminta kartu kredit dan memberi kredit resource $5 setiap bulan. Service tidur setelah sekitar 5–10 menit idle; ketika kredit habis, service berhenti sampai siklus berikutnya. Batas resource tetap dapat menghalangi PyTorch saat startup atau prediksi, jadi cek health endpoint dan log setelah deploy.

### 1. Deploy backend ke Railway

1. Buat project baru dari repository GitHub ini.
2. Railway membaca `railway.json` di root dan membangun service dari `backend/Dockerfile`.
3. Buat domain publik dari **Settings → Networking → Generate Domain**.
4. Tambahkan environment variable `CORS_ORIGINS` berisi alamat Vercel setelah frontend dibuat, misalnya `https://nama-project.vercel.app`. Untuk beberapa alamat, pisahkan dengan koma.
5. Pastikan deployment sehat dengan membuka `https://DOMAIN-RAILWAY/api/health`. Response harus menunjukkan `status: ok` dan dua model tersedia.

### 2. Deploy frontend ke Vercel

1. Import repository GitHub yang sama di Vercel.
2. Set **Root Directory** ke `frontend`; framework preset **Vite**.
3. Tambahkan environment variable `VITE_API_URL` dengan alamat backend Railway, misalnya `https://DOMAIN-RAILWAY` tanpa garis miring di akhir.
4. Deploy. Vercel Hobby menyediakan hosting statis dan batas pemakaian bulanan gratis; bila batas terlampaui, fitur terkait dijeda sampai kuota pulih.
5. Salin domain Vercel, masukkan ke variable Railway `CORS_ORIGINS`, lalu redeploy backend agar browser diizinkan memanggil API.
6. Uji halaman analisis, metrik, unggah gambar, dan Grad-CAM dari domain Vercel. Request pertama setelah Railway tidur bisa lambat.

Checkpoint dua model (~11 MB total), metrik, dan kurva training disertakan agar API publik siap; dataset, ZIP, split rows, dan audit image tidak ikut. Railway Free menyediakan sampai 1 vCPU dan 0,5 GB RAM untuk service, tetapi pemakaian dibatasi kredit bulanan. Jika service gagal memuat PyTorch atau kreditnya habis, inferensi berhenti sampai masalah resource atau kuota teratasi.

## Keterbatasan

Pembagian random stratified bisa menempatkan foto duplikat dekat satu sama lain; laporan validasi mendeteksi hash identik, namun manifest saat ini belum melakukan group split otomatis. Data berasal dari kompetisi, kondisi lapangan bisa berbeda. Grad-CAM menunjukkan kontribusi aktivasi pada prediksi dan bukan bukti diagnosis yang benar atau lokalisasi penyakit. Railway Free tidur saat idle, menggunakan kredit resource bulanan, dan cold start dapat memperlambat request pertama.

## Struktur

- `backend/ml.py`: validasi, split, model, training dan evaluasi
- `backend/app/main.py`: API, inferensi, Grad-CAM dan penyajian frontend build
- `frontend/src`: antarmuka React
- `docs/`: brief dan protokol eksperimen/API/UI
- `data/raw/`, `backend/artifacts/`: data dan hasil lokal yang di-ignore

