<div align="center">

# Cassava Field Lab

**Klasifikasi Penyakit Daun Singkong Menggunakan CNN Baseline dan MobileNetV2 dengan Visualisasi Grad-CAM**

[![Live Demo](https://img.shields.io/badge/Demo_Live-Vercel-24513a?style=flat-square&logo=vercel&logoColor=white)](https://cassava-leaf-disease-classification.vercel.app/)
[![Backend API](https://img.shields.io/badge/API-FastAPI_·_Railway-193b29?style=flat-square&logo=fastapi&logoColor=white)](https://cassava-leaf-disease-classification-production.up.railway.app/api/health)
[![PyTorch](https://img.shields.io/badge/PyTorch-2.5.1_%2B_CUDA_12.1-ee4c2c?style=flat-square&logo=pytorch&logoColor=white)](https://pytorch.org/)
[![React](https://img.shields.io/badge/React-18_·_TypeScript_·_Vite-2f6547?style=flat-square&logo=react&logoColor=white)](https://react.dev/)
[![Dataset](https://img.shields.io/badge/Dataset-Kaggle_21.397_Citra-b06e35?style=flat-square&logo=kaggle&logoColor=white)](https://www.kaggle.com/competitions/cassava-leaf-disease-classification)

Aplikasi web dan eksperimen akademik **Ujian Akhir Praktikum (UAP) Machine Learning** untuk mengklasifikasikan lima kelas kondisi daun singkong secara transparan, dilengkapi analisis ketimpangan kelas, perbandingan terhadap *majority-class baseline*, serta audit visual **Grad-CAM**.

> **Catatan Akademik:** Keluaran model bersifat demonstrasi eksperimental, bukan diagnosis ahli pertanian atau rekomendasi penanganan tanaman.

</div>

---

## Ringkasan Cepat

| Metrik / Atribut | Nilai Aktual |
|---|---|
| **Model Terbaik** | MobileNetV2 (ImageNet pretrained, full fine-tuning) |
| **Accuracy (Test Split)** | **80,19%** (`+20,07 pp` vs CNN Baseline · `+18,69 pp` vs Majority Baseline) |
| **Macro-F1 (Test Split)** | **69,27%** (`+23,11 pp` vs CNN Baseline · `+54,04 pp` vs Majority Baseline) |
| **Weighted-F1 (Test Split)** | **81,19%** |
| **Latensi Inferensi GPU** | `5,10 ms / citra` (RTX 4060 Laptop, batch evaluasi 32) |
| **Total Dataset Berlabel** | `21.397` citra (`0` missing · `0` corrupt · `0` duplikat hash) |
| **Protokol Split** | Stratified `70 / 15 / 15` (`14.977` train · `3.210` val · `3.210` test · seed `42`) |

---

## Daftar Isi

- [Latar Belakang & Tujuan](#latar-belakang--tujuan)
- [Arsitektur Sistem & Fitur Dashboard](#arsitektur-sistem--fitur-dashboard)
- [Pipeline End-to-End](#pipeline-end-to-end)
- [Dataset & Penanganan Imbalance](#dataset--penanganan-imbalance)
- [Arsitektur Model & Konfigurasi Training](#arsitektur-model--konfigurasi-training)
- [Hasil Eksperimen Aktual](#hasil-eksperimen-aktual)
- [Audit Kualitatif Grad-CAM](#audit-kualitatif-grad-cam)
- [Instalasi & Menjalankan Secara Lokal](#instalasi--menjalankan-secara-lokal)
- [Referensi API](#referensi-api)
- [Deployment Publik (Vercel + Railway)](#deployment-publik-vercel--railway)
- [Struktur Repositori](#struktur-repositori)
- [Keterbatasan & Ruang Pengembangan](#keterbatasan--ruang-pengembangan)
- [Referensi](#referensi)

---

## Latar Belakang & Tujuan

Penyakit daun singkong seperti *Cassava Mosaic Disease* (CMD) dan *Cassava Bacterial Blight* (CBB) dapat menurunkan hasil panen secara signifikan apabila terlambat dikenali. Proyek ini membangun pipeline klasifikasi *end-to-end* yang dapat diaudit, dengan fokus pada tiga hal:

1. **Komparasi adil** antara arsitektur CNN yang dilatih dari nol (*from scratch*) dan transfer learning **MobileNetV2** pada split data yang identik.
2. **Evaluasi yang jujur terhadap ketimpangan kelas**, karena CMD mencakup **61,5%** dari total dataset sehingga *accuracy* tunggal dapat menyesatkan.
3. **Interpretabilitas visual** menggunakan Grad-CAM pada kedua model — termasuk peninjauan contoh prediksi salah agar keterbatasan peta aktivasi terdokumentasi dengan jelas.

---

## Arsitektur Sistem & Fitur Dashboard

```mermaid
flowchart LR
    A["Citra Daun (Upload / Sampel Uji)"] --> B["Frontend React + TypeScript (Vercel)"]
    B -->|"POST /api/predict"| C["Backend FastAPI + PyTorch (Railway)"]
    B -->|"GET /api/metrics"| C
    C --> D["CNN Baseline (.pt) / MobileNetV2 (.pt)"]
    D --> E["Softmax Probabilities (5 Kelas)"]
    D --> F["Grad-CAM Hook (Layer Konvolusi Akhir)"]
    E --> B
    F --> B
```

Antarmuka **Cassava Field Lab** terdiri dari halaman **Beranda (Hero)** dan 8 menu workspace dengan tema *Botanical Research Lab* (mode terang & gelap, responsif hingga `390px`):

| Halaman | Rute Hash | Fitur Utama |
|---|---|---|
| **Beranda** | `#home` | Hero eksperimen, pratinjau live audit Grad-CAM, ringkasan 3 pilar riset, dan galeri 5 kelas. |
| **Ringkasan** | `#overview` | KPI dengan delta performa, bar chart model vs baseline, donut chart distribusi dataset, dan sorotan Grad-CAM. |
| **Analisis** | `#analysis` | Upload drag-and-drop, 5 sampel uji cepat dari *test split*, mode tunggal / perbandingan 2 model, chart probabilitas Recharts, selisih probabilitas, dan viewer Grad-CAM 3 mode (**Overlay / Side-by-side / Split-curtain**). |
| **Evaluasi Model** | `#evaluation` | Bar chart global, **Radar Chart F1 per kelas**, kurva **Train Loss & Val Macro-F1**, toggle F1/Recall/Precision, **Confusion Matrix interaktif** (`Jumlah` / `% Baris`), **Top-6 pasangan tertukar**, dan tabel hyperparameter aktual. |
| **Audit Grad-CAM** | `#explainability` | 4 studi kasus nyata (prediksi benar & salah pada CNN dan MobileNetV2) lengkap dengan filter, confidence, dan catatan observasi. |
| **Dataset & Metode** | `#dataset` | Stacked bar chart split `Train/Val/Test`, kartu panduan visual & gejala 5 kelas, pipeline 6 tahap, dan spesifikasi arsitektur. |
| **Riwayat** | `#history` | Log lokal di `localStorage` (maks. 50 entri), statistik kesepakatan 2 model, filter kelas/mode, dan ekspor CSV. |
| **Laporan & Pengaturan** | `#reports`, `#settings` | Ekspor CSV/JSON, pratinjau lembar ringkasan UAP siap cetak PDF (`@media print`), toggle persen/desimal, serta diagnostik koneksi API. |

---

## Pipeline End-to-End

Seluruh alur eksperimen dari data mentah hingga aplikasi web yang dapat dipakai pengguna akhir dijalankan secara berurutan dan reproduksibel:

```mermaid
flowchart TD
    S1["1. Akuisisi & Validasi Data<br/>21.397 citra · SHA-256 · cek decode & label"] --> S2["2. Stratified Split (Seed 42)<br/>Train 14.977 (70%) · Val 3.210 (15%) · Test 3.210 (15%)"]
    S2 --> S3["3. Preprocessing & Augmentasi<br/>Train: Crop + Flip + Rotate(15°) · Val/Test: Resize 224×224<br/>Normalisasi ImageNet"]
    S3 --> S4A["4a. Training CNN Baseline<br/>390.661 params · AdamW 3e-4 · Batch 32<br/>Class-Weighted CE · Early Stop (Ep 7)"]
    S3 --> S4B["4b. Fine-Tuning MobileNetV2<br/>2.230.277 params · ImageNet · AdamW 1e-4 · Batch 16<br/>Class-Weighted CE · Early Stop (Ep 6)"]
    S4A --> S5["5. Pemilihan Checkpoint Terbaik<br/>Berdasarkan Validation Macro-F1 (CNN Ep 4 · MNetV2 Ep 3)"]
    S4B --> S5
    S5 --> S6["6. Evaluasi Held-Out Test Split (3.210 citra)<br/>Accuracy · Macro/Weighted-F1 · Confusion Matrix · Latensi"]
    S6 --> S7["7. Audit Kualitatif Grad-CAM<br/>4 kasus uji (benar & salah) pada layer konvolusi akhir"]
    S7 --> S8["8. Deployment & Inferensi Live<br/>FastAPI + PyTorch (Railway) · React + Recharts (Vercel)"]
```

| Tahap | Implementasi | Artefak Keluaran |
|---|---|---|
| **1. Validasi** | `python ml.py validate` | `dataset_report.json` (`0` hilang, `0` corrupt, `0` duplikat) |
| **2. Split** | `python ml.py split` | `split_manifest.csv` (tetap & identik untuk kedua model) |
| **3. Training** | `python ml.py train --model <nama>` | `cnn.pt`, `mobilenet_v2.pt`, `*_training.json` (kurva epoch) |
| **4. Evaluasi** | `python ml.py evaluate --model <nama>` | `*_metrics.json` (metrik global, per kelas, confusion matrix, baseline) |
| **5. Audit Grad-CAM** | `python inspect_gradcam.py` | Overlay & catatan kualitatif (`docs/GRADCAM_REVIEW.md`) |
| **6. Serving** | `uvicorn app.main:app` + `vite build` | `/api/health`, `/api/metrics`, `/api/predict` & dashboard interaktif |

---

## Dataset & Penanganan Imbalance

Dataset bersumber dari kompetisi [Kaggle — Cassava Leaf Disease Classification](https://www.kaggle.com/competitions/cassava-leaf-disease-classification). File arsip lokal (`cassava-leaf-disease-classification.zip`) **tidak** disertakan di Git; seluruh `21.397` citra berlabel telah divalidasi (`missing: 0`, `unreadable: 0`, `duplicate_pair_count: 0` berdasarkan hash SHA-256).

### Spesimen & Distribusi Split (`Stratified 70 / 15 / 15`, Seed `42`)

<div align="center">

| CBB | CBSD | CGM | CMD | Healthy |
|:---:|:---:|:---:|:---:|:---:|
| <img src="frontend/public/samples/sample_cbb.jpg" width="135" alt="CBB" /> | <img src="frontend/public/samples/sample_cbsd.jpg" width="135" alt="CBSD" /> | <img src="frontend/public/samples/sample_cgm.jpg" width="135" alt="CGM" /> | <img src="frontend/public/samples/sample_cmd.jpg" width="135" alt="CMD" /> | <img src="frontend/public/samples/sample_healthy.jpg" width="135" alt="Healthy" /> |
| `5,1%` | `10,2%` | `11,2%` | `61,5%` | `12,0%` |

</div>

| ID | Kelas | Train (70%) | Val (15%) | Test (15%) | Total | Proporsi | Bobot Loss (`w_c`) |
|---:|---|---:|---:|---:|---:|---:|---:|
| `0` | Cassava Bacterial Blight (CBB) | 761 | 163 | 163 | 1.087 | 5,08% | `3,94` |
| `1` | Cassava Brown Streak Disease (CBSD) | 1.532 | 328 | 329 | 2.189 | 10,23% | `1,96` |
| `2` | Cassava Green Mottle (CGM) | 1.670 | 358 | 358 | 2.386 | 11,15% | `1,79` |
| `3` | Cassava Mosaic Disease (CMD) | 9.210 | 1.974 | 1.974 | 13.158 | 61,49% | `0,33` |
| `4` | Healthy | 1.804 | 387 | 386 | 2.577 | 12,04% | `1,66` |
| | **Total** | **14.977** | **3.210** | **3.210** | **21.397** | **100,0%** | — |

Rumus bobot kelas dihitung hanya dari *train split*: `w_c = N_train / (5 × n_c)`. Augmentasi (`RandomResizedCrop(224, scale=(0.75, 1.0))`, `RandomHorizontalFlip`, `RandomRotation(15°)`) diterapkan **hanya pada data train**; validasi dan test memakai transformasi deterministik `Resize((224, 224))` dan normalisasi ImageNet.

---

## Arsitektur Model & Konfigurasi Training

| Atribut | CNN Baseline (From Scratch) | MobileNetV2 (Transfer Learning) |
|---|---|---|
| **Backbone** | 4 blok `Conv2d(3×3) → BatchNorm → ReLU` (`3 → 32 → 64 → 128 → 256`) + `MaxPool2d(2)` × 3 | `torchvision.models.mobilenet_v2` (`MobileNet_V2_Weights.DEFAULT`, full fine-tuning) |
| **Classifier Head** | `AdaptiveAvgPool2d(1) → Linear(256, 5)` | `Linear(1280, 5)` |
| **Total Parameter** | `390.661` | `2.230.277` |
| **Optimizer / LR** | `AdamW` / `3e-4` | `AdamW` / `1e-4` |
| **Batch Size / Input** | `32` / `224 × 224 × 3` | `16` / `224 × 224 × 3` |
| **Loss Function** | Class-weighted Cross Entropy | Class-weighted Cross Entropy |
| **Early Stopping** | Patience `3` (berhenti di epoch `7`, best epoch `4`) | Patience `3` (berhenti di epoch `6`, best epoch `3`) |
| **Durasi Training (RTX 4060)** | `14m 46d` (`886,4 s`) | `13m 38d` (`818,0 s`) |
| **Target Layer Grad-CAM** | `features[-3]` | `features[-1]` |

Seluruh checkpoint terbaik dipilih menggunakan **validation macro-F1** (bukan *test split*), dengan `seed = 42`, `PyTorch 2.5.1+cu121`, `torchvision 0.20.1+cu121`, dan GPU **NVIDIA GeForce RTX 4060 Laptop (CUDA 12.1)**.

---

## Hasil Eksperimen Aktual

### Perbandingan Global (Test Split: `3.210` Citra)

| Model | Accuracy | Macro Precision | Macro Recall | Macro-F1 | Weighted-F1 | Inferensi (GPU)* |
|---|---:|---:|---:|---:|---:|---:|
| **Majority Baseline** (selalu CMD) | 61,50% | 12,30% | 20,00% | 15,23% | 46,83% | — |
| **CNN Baseline** | 60,12% | 45,91% | 51,64% | 46,16% | 62,61% | `5,32 ms` |
| **MobileNetV2 (Pretrained)** | **80,19%** | **67,94%** | **72,27%** | **69,27%** | **81,19%** | **`5,10 ms`** |

*\*Angka latensi merujuk pada run evaluasi yang tersimpan di Git HEAD (`2026-12-25`). Seluruh metrik klasifikasi tetap sama pada evaluasi ulang lokal.*

### Perbandingan Per Kelas (Test Split)

| Kelas | Support | CNN Prec | CNN Recall | CNN F1 | MNetV2 Prec | MNetV2 Recall | MNetV2 F1 | Δ F1 |
|---|---:|---:|---:|---:|---:|---:|---:|---:|
| **CBB** | 163 | 31,6% | 55,8% | 40,4% | 46,4% | 67,5% | **55,0%** | `+14,6 pp` |
| **CBSD** | 329 | 31,9% | 52,3% | 39,6% | 78,1% | 65,0% | **71,0%** | `+31,3 pp` |
| **CGM** | 358 | 31,0% | 54,7% | 39,6% | 67,9% | 72,1% | **69,9%** | `+30,4 pp` |
| **CMD** | 1.974 | 89,6% | 69,5% | 78,3% | 95,9% | 87,3% | **91,4%** | `+13,2 pp` |
| **Healthy** | 386 | 45,5% | 25,9% | 33,0% | 51,3% | 69,4% | **59,0%** | `+26,0 pp` |

> **Insight Kunci:** *Majority baseline* meraih accuracy `61,5%` semata-mata karena dominasi kelas CMD, tetapi gagal total di 4 kelas lainnya (`macro-F1 15,2%`). Fine-tuning **MobileNetV2** meningkatkan F1 di seluruh kelas minoritas antara `+14,6 pp` hingga `+31,3 pp`.

---

## Audit Kualitatif Grad-CAM

Empat sampel *test split* (satu benar dan satu salah untuk tiap model) ditinjau secara kualitatif menggunakan overlay hangat transparan (dokumentasi lengkap di [`docs/GRADCAM_REVIEW.md`](docs/GRADCAM_REVIEW.md)):

| Model | File Citra | Aktual → Prediksi | Confidence | Status | Observasi Utama |
|---|---|---|---:|---|---|
| CNN | `3267041557.jpg` | `CBSD → CBSD` | 53,4% | Benar | Aktivasi menyebar luas di permukaan daun; tidak menelusuri batas lesi spesifik. |
| CNN | `3481863039.jpg` | `CMD → CBSD` | 36,4% | Salah | Respons meluber ke objek/latar belakang blur di atas daun. |
| MobileNetV2 | `3481863039.jpg` | `CMD → CMD` | 97,4% | Benar | Pada citra yang sama, aktivasi lebih terfokus pada jaringan daun tengah/bawah. |
| MobileNetV2 | `1034735631.jpg` | `CBSD → Healthy` | 79,6% | Salah | Salah klasifikasi dengan *confidence* tinggi; bukti bahwa skor tinggi dan Grad-CAM bukan jaminan diagnosis benar. |

---

## Instalasi & Menjalankan Secara Lokal

### Prasyarat
- **Python 3.10+** (diuji dengan Python `3.12`)
- **Node.js 18+** (diuji dengan Node.js `24`)
- *(Opsional untuk training)* GPU NVIDIA + PyTorch build CUDA

### 1. Setup Backend

```powershell
cd backend
py -3.12 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -c "import torch; print(torch.__version__, torch.cuda.is_available()); print(torch.cuda.get_device_name(0) if torch.cuda.is_available() else 'CPU')"
```

### 2. Reproduksi Pipeline ML *(opsional jika ingin training ulang)*

Ekstrak arsip dataset Kaggle ke `data/raw/` (harus berisi `train.csv`, `label_num_to_disease_map.json`, dan `train_images/`), lalu jalankan:

```powershell
cd backend
python ml.py validate
python ml.py split
python ml.py train --model cnn --epochs 12 --batch 32
python ml.py evaluate --model cnn
python ml.py train --model mobilenet_v2 --epochs 12 --batch 16
python ml.py evaluate --model mobilenet_v2
```

### 3. Build Frontend & Jalankan Satu Origin Lokal

```powershell
cd frontend
npm install
npm run build

cd ../backend
python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
```

Buka `http://127.0.0.1:8000` di browser. Checkpoint kedua model (`cnn.pt` dan `mobilenet_v2.pt`, total ~11 MB) sudah disertakan sehingga aplikasi dapat langsung melakukan inferensi tanpa training ulang.

---

## Referensi API

Kontrak lengkap tersedia di [`docs/API_CONTRACT.md`](docs/API_CONTRACT.md).

| Endpoint | Method | Deskripsi |
|---|---|---|
| `/api/health` | `GET` | Status kesiapan layanan, perangkat inferensi (`cuda` / `cpu`), dan ketersediaan model. |
| `/api/metrics` | `GET` | Metrik evaluasi tersimpan (`cnn` & `mobilenet_v2`), confusion matrix, baseline, dan kurva training. |
| `/api/predict` | `POST` | Multipart form: `file` (JPEG/PNG, maks. `10 MB`), `model` (`cnn` \| `mobilenet_v2`), `gradcam` (`bool`). Mengembalikan kelas, confidence, probabilitas 5 kelas, dan data URL overlay Grad-CAM. |

---

## Deployment Publik (Vercel + Railway)

- **Frontend (Vercel):** Import repositori ini, set **Root Directory** ke `frontend`, framework preset **Vite**, dan isi environment variable `VITE_API_URL` dengan URL backend Railway tanpa garis miring di akhir.
- **Backend (Railway):** Railway membaca `railway.json` di root dan membangun Docker image dari `backend/Dockerfile`. Set `CORS_ORIGINS` berisi domain Vercel frontend agar browser diizinkan memanggil `/api/*`.
- **Catatan Cold Start:** Railway Free menidurkan service setelah idle beberapa menit sehingga request prediksi pertama dapat lebih lambat; saat backend belum terhubung, dashboard tetap menampilkan metrik evaluasi terverifikasi (*snapshot*).

---

## Struktur Repositori

```text
cassava-leaf-disease-classification/
├── backend/
│   ├── app/main.py               # FastAPI server, inferensi, Grad-CAM, static serving
│   ├── artifacts/                # Checkpoint (.pt) & JSON metrik/training yang dipakai API
│   ├── ml.py                     # Validasi dataset, stratified split, training & evaluasi
│   ├── inspect_gradcam.py        # Skrip audit kualitatif 4 sampel Grad-CAM
│   ├── Dockerfile                # Container image backend untuk Railway
│   └── requirements*.txt         # Dependensi lokal & deploy
├── frontend/
│   ├── public/
│   │   ├── audit/                # Citra & overlay audit Grad-CAM terkompresi
│   │   └── samples/              # 5 sampel daun uji cepat (CBB..Healthy)
│   ├── src/
│   │   ├── components/           # ConfusionMatrixHeatmap, GradCamViewer, ResultCard, UI primitives
│   │   ├── data/projectData.ts   # Metadata dataset, spesifikasi model & snapshot metrik
│   │   ├── pages/                # Landing, Overview, Analysis, Evaluation, Explainability, Dataset, History, Reports, Settings
│   │   ├── utils/format.ts       # Formatter metrik, tanggal, confusion pairs & ekspor file
│   │   ├── App.tsx               # Shell navigasi, state global & integrasi API
│   │   ├── styles.css            # Design system Botanical Research Lab (light/dark/print)
│   │   └── types.ts              # Definisi tipe TypeScript
│   └── package.json              # React 18, TypeScript, Vite, Recharts, Lucide
├── docs/                         # Project brief, experiment plan, API contract, UI design, Grad-CAM review
├── Dockerfile                    # Dockerfile root
├── railway.json                  # Konfigurasi deployment Railway
└── README.md
```

---

## Keterbatasan & Ruang Pengembangan

- **Split acak terstratifikasi:** Validasi hash SHA-256 memastikan `0` duplikat *byte-identik*, namun belum melakukan *group split* berbasis kemiripan visual (*perceptual hash*).
- **Generalisasi lapangan:** Citra berasal dari dataset kompetisi Kaggle; variasi kamera, pencahayaan ekstrem, atau latar kompleks dapat memengaruhi performa.
- **Interpretasi Grad-CAM:** Peta aktivasi hanya menunjukkan area yang berkontribusi terhadap logits kelas terpilih, bukan segmentasi batas lesi penyakit yang tervalidasi pakar.
- **Arah pengembangan:** *Class-balanced focal loss* atau *label smoothing*, eksperimen arsitektur lanjutan (*EfficientNet / ConvNeXt*), *test-time augmentation* (TTA), dan *perceptual deduplication*.

---

## Referensi

- Makerere AI Lab & Kaggle. *Cassava Leaf Disease Classification*. [Link Kompetisi](https://www.kaggle.com/competitions/cassava-leaf-disease-classification)
- Sandler, M., Howard, A., Zhu, M., Zhmoginov, A., & Chen, L.-C. (2018). *MobileNetV2: Inverted Residuals and Linear Bottlenecks*. CVPR.
- Selvaraju, R. R., et al. (2017). *Grad-CAM: Visual Explanations from Deep Networks via Gradient-based Localization*. ICCV.
- PyTorch & torchvision Documentation. [pytorch.org](https://pytorch.org/docs/stable/index.html)

---

<div align="center">

Dikembangkan oleh **[@andika26ck](https://github.com/andika26ck)** untuk UAP Machine Learning — Semester VII

</div>
