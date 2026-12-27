import {
  ArrowRight,
  BarChart3,
  CheckCircle2,
  Database,
  Eye,
  ExternalLink,
  Leaf,
  Moon,
  ScanLine,
  Sun,
  Zap,
} from 'lucide-react'
import { CLASS_INFO, DATASET_INFO } from '../data/projectData'
import type { ModelMetrics, PageId } from '../types'
import { fmtNum, fmtPct } from '../utils/format'

type Props = {
  cnn: ModelMetrics
  mobilenet: ModelMetrics
  theme: 'light' | 'dark'
  apiStatus: 'checking' | 'online' | 'offline'
  device: string
  onToggleTheme: () => void
  onNavigate: (page: PageId) => void
}

export function LandingPage({
  cnn,
  mobilenet,
  theme,
  apiStatus,
  device,
  onToggleTheme,
  onNavigate,
}: Props) {
  const f1Delta = ((mobilenet.macro_f1 ?? 0) - (cnn.macro_f1 ?? 0)) * 100

  return (
    <div className="home-shell">
      <header className="home-header">
        <div className="home-header-inner">
          <button
            type="button"
            className="home-brand"
            onClick={() => onNavigate('home')}
          >
            <span className="home-brand-mark">
              <Leaf size={18} />
            </span>
            <span>
              <b>Cassava Lab</b>
              <small>PLANT PATHOLOGY · UAP</small>
            </span>
          </button>

          <nav className="home-nav" aria-label="Navigasi utama">
            <button type="button" onClick={() => onNavigate('overview')}>
              Ringkasan
            </button>
            <button type="button" onClick={() => onNavigate('analysis')}>
              Analisis
            </button>
            <button type="button" onClick={() => onNavigate('evaluation')}>
              Evaluasi
            </button>
            <button type="button" onClick={() => onNavigate('explainability')}>
              Grad-CAM
            </button>
            <button type="button" onClick={() => onNavigate('dataset')}>
              Dataset
            </button>
          </nav>

          <div className="home-header-actions">
            <span className={`api-pill home-api-pill ${apiStatus}`}>
              <span className={`status-dot ${apiStatus}`} />
              <span>
                {apiStatus === 'online'
                  ? `API · ${device || 'cpu'}`
                  : apiStatus === 'checking'
                    ? 'Memeriksa…'
                    : 'Snapshot'}
              </span>
            </span>
            <button
              type="button"
              className="home-icon-btn"
              onClick={onToggleTheme}
              aria-label={theme === 'light' ? 'Aktifkan tema gelap' : 'Aktifkan tema terang'}
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>
            <button
              type="button"
              className="button primary btn-sm home-enter-btn"
              onClick={() => onNavigate('overview')}
            >
              Dashboard <ArrowRight size={14} />
            </button>
          </div>
        </div>
      </header>

      <main className="home-main">
        {/* Main Asymmetric Research Hero */}
        <section className="home-hero">
          <div className="home-hero-copy">
            <div className="home-eyebrow-pill">
              <span className="home-pulse-dot" aria-hidden="true" />
              RISET PATOLOGI TANAMAN · MACHINE LEARNING
            </div>

            <h1 className="home-display-title">
              Klasifikasi penyakit daun singkong berbasis{' '}
              <span>Deep Learning.</span>
            </h1>

            <p className="home-lead">
              Laboratorium web interaktif untuk membandingkan performa{' '}
              <b>CNN Baseline</b> dan <b>MobileNetV2</b> pada 21.397 citra daun
              singkong, lengkap dengan visualisasi aktivasi <b>Grad-CAM</b> dan
              evaluasi ketimpangan kelas yang transparan.
            </p>

            <div className="home-cta-row">
              <button
                type="button"
                className="button primary home-cta-lg"
                onClick={() => onNavigate('analysis')}
              >
                <ScanLine size={17} />
                Mulai Analisis Daun
                <ArrowRight size={16} />
              </button>
              <button
                type="button"
                className="button secondary home-cta-lg"
                onClick={() => onNavigate('overview')}
              >
                Masuk ke Dashboard
              </button>
            </div>

            <div className="home-stat-strip" aria-label="Ringkasan metrik utama">
              <div>
                <strong>{fmtNum(DATASET_INFO.totalImages)}</strong>
                <span>Citra berlabel</span>
              </div>
              <div>
                <strong>5 Kelas</strong>
                <span>4 penyakit · sehat</span>
              </div>
              <div>
                <strong>{fmtPct(mobilenet.accuracy)}</strong>
                <span>Accuracy MNetV2</span>
              </div>
              <div>
                <strong>{fmtPct(mobilenet.macro_f1)}</strong>
                <span>Macro-F1 (+{f1Delta.toFixed(1)} pp)</span>
              </div>
            </div>
          </div>

          <div className="home-hero-visual">
            <div className="showcase-card">
              <div className="showcase-head">
                <span className="showcase-tag">
                  <Eye size={13} /> GRAD-CAM LIVE AUDIT
                </span>
                <span className="showcase-model">MobileNetV2 · 3481863039.jpg</span>
              </div>

              <div className="showcase-img-wrap">
                <img
                  src="/audit/3481863039.jpg"
                  alt="Contoh citra daun singkong dengan Cassava Mosaic Disease"
                  className="showcase-base-img"
                />
                <img
                  src="/audit/mobilenet_v2_correct_3481863039_overlay.png"
                  alt="Overlay aktivasi Grad-CAM MobileNetV2"
                  className="showcase-cam-img"
                />
                <div className="showcase-result-float">
                  <CheckCircle2 size={18} className="showcase-check" />
                  <div>
                    <b>Cassava Mosaic Disease (CMD)</b>
                    <small>Confidence 97,4% · Prediksi tepat</small>
                  </div>
                </div>
              </div>

              <div className="showcase-foot">
                <div className="showcase-mini-legend">
                  <span>Rendah</span>
                  <i aria-hidden="true" />
                  <span>Aktivasi tinggi</span>
                </div>
                <span className="showcase-latency">
                  <Zap size={12} /> {(mobilenet.inference_ms_per_image ?? 5.1).toFixed(2)} ms / citra
                </span>
              </div>
            </div>

            <div className="showcase-sub-row">
              <button
                type="button"
                className="specimen-chip"
                onClick={() => onNavigate('explainability')}
              >
                <img src="/samples/sample_cbsd.jpg" alt="Sampel CBSD" />
                <div>
                  <b>CBSD</b>
                  <small>Audit CNN benar</small>
                </div>
              </button>
              <button
                type="button"
                className="specimen-chip"
                onClick={() => onNavigate('dataset')}
              >
                <img src="/samples/sample_healthy.jpg" alt="Sampel daun sehat" />
                <div>
                  <b>Healthy</b>
                  <small>12,0% dataset</small>
                </div>
              </button>
            </div>
          </div>
        </section>

        {/* Three Pillars */}
        <section className="home-section">
          <div className="home-section-head">
            <div>
              <p className="eyebrow">ARSITEKTUR EKSPERIMEN</p>
              <h2>Tiga komponen utama riset</h2>
            </div>
            <button
              type="button"
              className="ghost-btn"
              onClick={() => onNavigate('reports')}
            >
              Lihat Laporan UAP <ArrowRight size={13} />
            </button>
          </div>

          <div className="home-pillars-grid">
            <button
              type="button"
              className="pillar-card"
              onClick={() => onNavigate('evaluation')}
            >
              <div className="pillar-top">
                <span className="pillar-icon">
                  <BarChart3 size={18} />
                </span>
                <span className="pillar-num">01</span>
              </div>
              <h3>Komparasi Model &amp; Kurva</h3>
              <p>
                Evaluasi CNN Baseline (from scratch) vs MobileNetV2 (ImageNet fine-tuning) pada
                test split 3.210 citra dengan radar F1, kurva loss, dan confusion matrix interaktif.
              </p>
              <span className="pillar-link">
                Buka Evaluasi Model <ArrowRight size={14} />
              </span>
            </button>

            <button
              type="button"
              className="pillar-card"
              onClick={() => onNavigate('explainability')}
            >
              <div className="pillar-top">
                <span className="pillar-icon">
                  <Eye size={18} />
                </span>
                <span className="pillar-num">02</span>
              </div>
              <h3>Explainability Grad-CAM</h3>
              <p>
                Overlay transparan dengan mode Overlay, Side-by-side, dan Split-curtain — lengkap
                dengan audit kualitatif kasus prediksi benar maupun salah agar tidak menyesatkan.
              </p>
              <span className="pillar-link">
                Tinjau Audit Grad-CAM <ArrowRight size={14} />
              </span>
            </button>

            <button
              type="button"
              className="pillar-card"
              onClick={() => onNavigate('dataset')}
            >
              <div className="pillar-top">
                <span className="pillar-icon">
                  <Database size={18} />
                </span>
                <span className="pillar-num">03</span>
              </div>
              <h3>Penanganan Imbalance</h3>
              <p>
                CMD mencakup 61,5% dataset (12,1× lebih banyak dari CBB). Eksperimen menerapkan
                class-weighted loss, split stratified 70/15/15, dan perbandingan terhadap baseline.
              </p>
              <span className="pillar-link">
                Jelajahi Dataset &amp; Metode <ArrowRight size={14} />
              </span>
            </button>
          </div>
        </section>

        {/* 5 Disease Classes Specimen Strip */}
        <section className="home-section">
          <div className="home-section-head">
            <div>
              <p className="eyebrow">SPESIMEN DATASET · KAGGLE</p>
              <h2>Lima kelas daun singkong yang diklasifikasikan</h2>
            </div>
            <a
              className="ghost-btn"
              href={DATASET_INFO.sourceUrl}
              target="_blank"
              rel="noreferrer"
            >
              Sumber Kaggle <ExternalLink size={13} />
            </a>
          </div>

          <div className="home-classes-grid">
            {CLASS_INFO.map((c) => (
              <button
                key={c.code}
                type="button"
                className="home-class-tile"
                onClick={() => onNavigate('dataset')}
              >
                <div className="home-class-img">
                  <img src={c.sampleSrc} alt={`Contoh daun ${c.name}`} />
                  <span style={{ background: c.color }}>{c.code}</span>
                </div>
                <div className="home-class-body">
                  <b>{c.indonesianName}</b>
                  <small>
                    {fmtNum(c.count)} citra · {fmtPct(c.count / DATASET_INFO.totalImages)}
                  </small>
                </div>
              </button>
            ))}
          </div>
        </section>
      </main>

      <footer className="home-footer">
        <div className="home-footer-inner">
          <div>
            <b>Cassava Field Lab</b>
            <span>· UAP Machine Learning · CNN Baseline &amp; MobileNetV2</span>
          </div>
          <p>
            Aplikasi demonstrasi akademik — keluaran model bukan diagnosis ahli atau rekomendasi
            perawatan tanaman.
          </p>
        </div>
      </footer>
    </div>
  )
}
