import { useState } from 'react'
import {
  AlertCircle,
  CheckCircle2,
  GitCompareArrows,
  ImagePlus,
  Loader2,
  RotateCcw,
  Sparkles,
  Trash2,
  Upload,
} from 'lucide-react'
import { SAMPLE_IMAGES } from '../data/projectData'
import type { ModelKey, PageId, PredictionResult, SampleImageInfo } from '../types'
import { MODEL_LABELS, fmtScore, shortClass } from '../utils/format'
import { ResultCard } from '../components/ResultCard'
import { Badge, Notice, Panel, PanelHeader } from '../components/UiPrimitives'

type Props = {
  file: File | null
  preview: string
  model: ModelKey
  mode: 'single' | 'compare'
  busy: boolean
  results: PredictionResult[]
  error: string
  apiStatus: 'checking' | 'online' | 'offline'
  showPercent: boolean
  defaultCamMode: 'overlay' | 'side-by-side' | 'split'
  onSelectFile: (f?: File, source?: 'upload' | 'sample') => void
  onModelChange: (m: ModelKey) => void
  onModeChange: (m: 'single' | 'compare') => void
  onRun: () => void
  onReset: () => void
  onClearError: () => void
  onCopyResult: (r: PredictionResult) => void
  onNavigate: (page: PageId) => void
}

export function AnalysisPage({
  file,
  preview,
  model,
  mode,
  busy,
  results,
  error,
  apiStatus,
  showPercent,
  defaultCamMode,
  onSelectFile,
  onModelChange,
  onModeChange,
  onRun,
  onReset,
  onClearError,
  onCopyResult,
  onNavigate,
}: Props) {
  const [dragging, setDragging] = useState(false)
  const [loadingSample, setLoadingSample] = useState<string | null>(null)
  const [activeSample, setActiveSample] = useState<SampleImageInfo | null>(null)

  async function pickSample(sample: SampleImageInfo) {
    setLoadingSample(sample.id)
    try {
      const res = await fetch(sample.src)
      const blob = await res.blob()
      const sampleFile = new File([blob], `${sample.slug}_${sample.imageId}`, { type: 'image/jpeg' })
      setActiveSample(sample)
      onSelectFile(sampleFile, 'sample')
    } catch {
      setActiveSample(null)
    } finally {
      setLoadingSample(null)
    }
  }

  function handleClear() {
    setActiveSample(null)
    onReset()
  }

  const agreed =
    mode === 'compare' &&
    results.length === 2 &&
    results[0].predicted_class.name === results[1].predicted_class.name

  const diffRows =
    mode === 'compare' && results.length === 2
      ? results[0].probabilities.map((p) => {
          const other = results[1].probabilities.find((o) => o.name === p.name)
          return {
            name: p.name,
            code: shortClass(p.name),
            cnn: p.probability,
            mobilenet: other?.probability ?? 0,
            delta: (other?.probability ?? 0) - p.probability,
          }
        })
      : []

  return (
    <div className="page-stack">
      <div className="analysis-top-grid">
        <Panel className="upload-panel">
          <PanelHeader
            eyebrow="LANGKAH 01 · INPUT CITRA"
            title="Pilih atau unggah foto daun"
            subtitle="Format JPEG atau PNG, ukuran maksimum 10 MB."
            action={<Badge tone="sage">01 / 02</Badge>}
          />

          <label
            className={`dropzone ${file ? 'has-file' : ''} ${dragging ? 'dragging' : ''}`}
            htmlFor="leaf-image"
            onDragOver={(e) => {
              e.preventDefault()
              setDragging(true)
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault()
              setDragging(false)
              setActiveSample(null)
              onSelectFile(e.dataTransfer.files[0], 'upload')
            }}
          >
            {preview ? (
              <div className="dropzone-preview">
                <img src={preview} alt="Pratinjau daun yang dipilih" />
                <div className="preview-overlay-hint">
                  <ImagePlus size={16} /> Klik atau tarik untuk mengganti gambar
                </div>
              </div>
            ) : (
              <>
                <span className="upload-glyph">
                  <Upload size={22} />
                </span>
                <strong>Tarik & lepas gambar daun singkong</strong>
                <span>atau klik untuk menjelajahi file · JPG / PNG · maks. 10 MB</span>
              </>
            )}
            <input
              id="leaf-image"
              type="file"
              accept="image/jpeg,image/png"
              onChange={(e) => {
                setActiveSample(null)
                onSelectFile(e.target.files?.[0], 'upload')
              }}
            />
          </label>

          {file && (
            <div className="file-row">
              <img src={preview} alt="Thumbnail file" />
              <div className="file-meta">
                <b title={file.name}>{file.name}</b>
                <span>
                  {(file.size / 1024 / 1024).toFixed(2)} MB · {file.type === 'image/png' ? 'PNG' : 'JPEG'}
                  {activeSample ? ` · Label aktual test set: ${activeSample.shortCode}` : ''}
                </span>
              </div>
              <label className="button secondary btn-sm" htmlFor="leaf-image">
                Ganti
              </label>
              <button
                type="button"
                className="icon-button danger"
                onClick={handleClear}
                aria-label="Hapus gambar"
                title="Hapus gambar"
              >
                <Trash2 size={15} />
              </button>
            </div>
          )}

          <div className="sample-strip">
            <div className="sample-strip-head">
              <span>
                <Sparkles size={13} /> Atau uji cepat sampel dari test split:
              </span>
              <small>1 klik langsung muat citra nyata</small>
            </div>
            <div className="sample-grid">
              {SAMPLE_IMAGES.map((sample) => {
                const isSelected = activeSample?.id === sample.id
                return (
                  <button
                    key={sample.id}
                    type="button"
                    className={`sample-chip ${isSelected ? 'active' : ''}`}
                    onClick={() => pickSample(sample)}
                    title={sample.note}
                    disabled={loadingSample === sample.id || busy}
                  >
                    <img src={sample.src} alt={`Sampel ${sample.shortCode}`} />
                    <div>
                      <b>{sample.shortCode}</b>
                      <small>{loadingSample === sample.id ? 'Memuat…' : 'Test set'}</small>
                    </div>
                  </button>
                )
              })}
            </div>
          </div>
        </Panel>

        <Panel className="controls-panel">
          <PanelHeader
            eyebrow="LANGKAH 02 · KONFIGURASI"
            title="Pilih mode & model"
            subtitle="Jalankan satu model atau bandingkan prediksi keduanya berdampingan."
            action={<Badge tone="sage">02 / 02</Badge>}
          />

          <div className="control-group">
            <span className="control-label">Mode analisis</span>
            <div className="mode-cards" role="radiogroup" aria-label="Mode analisis">
              <button
                type="button"
                role="radio"
                aria-checked={mode === 'single'}
                className={`mode-card ${mode === 'single' ? 'active' : ''}`}
                onClick={() => onModeChange('single')}
              >
                <span className="mode-radio-dot" />
                <div>
                  <b>Satu model</b>
                  <small>Cepat & fokus pada 1 arsitektur pilihan.</small>
                </div>
              </button>
              <button
                type="button"
                role="radio"
                aria-checked={mode === 'compare'}
                className={`mode-card ${mode === 'compare' ? 'active' : ''}`}
                onClick={() => onModeChange('compare')}
              >
                <span className="mode-radio-dot" />
                <div>
                  <b>Bandingkan dua model</b>
                  <small>Uji CNN & MobileNetV2 sekaligus pada gambar yang sama.</small>
                </div>
              </button>
            </div>
          </div>

          {mode === 'single' && (
            <div className="control-group">
              <label className="control-label" htmlFor="model-select">
                Arsitektur model
              </label>
              <select
                id="model-select"
                className="select-input"
                value={model}
                onChange={(e) => onModelChange(e.target.value as ModelKey)}
              >
                <option value="mobilenet_v2">MobileNetV2 (Direkomendasikan · Macro-F1 69,3%)</option>
                <option value="cnn">CNN Baseline (Pembanding · Macro-F1 46,2%)</option>
              </select>
            </div>
          )}

          {activeSample && (
            <div className="sample-note-box">
              <b>Info sampel terpilih</b>
              <p>
                {activeSample.fullName} (<code>{activeSample.imageId}</code>) — {activeSample.note}.
              </p>
            </div>
          )}

          <div className="action-stack">
            <button
              type="button"
              className="button primary btn-lg"
              disabled={!file || busy || apiStatus === 'offline'}
              onClick={onRun}
            >
              {busy ? (
                <>
                  <Loader2 size={16} className="spin" /> Memproses inferensi & Grad-CAM…
                </>
              ) : (
                <>
                  <Sparkles size={16} /> {mode === 'compare' ? 'Bandingkan CNN & MobileNetV2' : 'Jalankan Analisis'}
                </>
              )}
            </button>
            {(file || results.length > 0) && (
              <button type="button" className="button secondary" onClick={handleClear} disabled={busy}>
                <RotateCcw size={14} /> Reset analisis
              </button>
            )}
          </div>

          {busy && (
            <div className="progress-note" role="status">
              Mengirim gambar ke backend inferensi. Jika server Railway baru bangun dari mode idle,
              request pertama dapat memerlukan beberapa detik lebih lama.
            </div>
          )}

          {apiStatus === 'offline' && (
            <div className="inline-alert" role="alert">
              <AlertCircle size={16} />
              <div>
                <b>Backend inferensi tidak terjangkau</b>
                <span>
                  Tombol analisis dinonaktifkan sementara. Anda tetap dapat menjelajahi tab Evaluasi
                  dan Audit Grad-CAM.
                </span>
              </div>
            </div>
          )}

          {error && (
            <div className="inline-alert" role="alert">
              <AlertCircle size={16} />
              <div>
                <b>Pesan sistem</b>
                <span>{error}</span>
              </div>
              <button type="button" onClick={onClearError} aria-label="Tutup pesan">
                ×
              </button>
            </div>
          )}

          <p className="controls-footnote">
            Seluruh prediksi dihitung live melalui <code>/api/predict</code> dengan Grad-CAM pada
            layer konvolusi terakhir.
          </p>
        </Panel>
      </div>

      {results.length > 0 && (
        <section className="results-section" aria-live="polite">
          <div className="results-heading">
            <div>
              <p className="eyebrow">HASIL PREDIKSI LIVE</p>
              <h2>{mode === 'compare' ? 'Perbandingan CNN vs MobileNetV2' : 'Pembacaan Model'}</h2>
            </div>
            <button type="button" className="button secondary" onClick={handleClear}>
              <RotateCcw size={14} /> Analisis gambar lain
            </button>
          </div>

          {mode === 'compare' && results.length === 2 && (
            <div className={`agreement-banner ${agreed ? 'agree' : 'disagree'}`}>
              {agreed ? <CheckCircle2 size={20} /> : <GitCompareArrows size={20} />}
              <div>
                <b>{agreed ? 'Kedua model sepakat pada kelas yang sama' : 'Prediksi kedua model berbeda'}</b>
                <small>
                  {agreed
                    ? `${results[0].predicted_class.name} · CNN ${fmtScore(results[0].confidence, showPercent)} vs MobileNetV2 ${fmtScore(results[1].confidence, showPercent)}`
                    : `CNN: ${shortClass(results[0].predicted_class.name)} (${fmtScore(results[0].confidence, showPercent)}) · MobileNetV2: ${shortClass(results[1].predicted_class.name)} (${fmtScore(results[1].confidence, showPercent)})`}
                  {activeSample
                    ? ` · Label aktual: ${activeSample.shortCode}`
                    : ''}
                </small>
              </div>
            </div>
          )}

          <div className={`result-grid ${results.length === 1 ? 'single' : ''}`}>
            {results.map((r) => (
              <ResultCard
                key={r.model}
                result={r}
                preview={preview}
                showPercent={showPercent}
                defaultCamMode={defaultCamMode}
                onCopy={() => onCopyResult(r)}
              />
            ))}
          </div>

          {diffRows.length > 0 && (
            <Panel className="mt-gap">
              <PanelHeader
                eyebrow="SELISIH PROBABILITAS"
                title="Perbandingan Skor antar Model"
                subtitle="Kolom delta menunjukkan selisih probabilitas MobileNetV2 dikurangi CNN Baseline."
              />
              <div className="table-scroll">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th className="left">Kelas</th>
                      <th>{MODEL_LABELS.cnn}</th>
                      <th>{MODEL_LABELS.mobilenet_v2}</th>
                      <th>Delta (M − C)</th>
                    </tr>
                  </thead>
                  <tbody>
                    {diffRows.map((row) => (
                      <tr key={row.name}>
                        <th className="left">
                          <b>{row.code}</b> <span className="muted-inline">{row.name}</span>
                        </th>
                        <td>{fmtScore(row.cnn, showPercent)}</td>
                        <td>{fmtScore(row.mobilenet, showPercent)}</td>
                        <td className={row.delta >= 0 ? 'txt-green' : 'txt-amber'}>
                          {row.delta >= 0 ? '+' : ''}
                          {(row.delta * 100).toFixed(1)} pp
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </Panel>
          )}

          <Notice title="Interpretasi terbatas (Penggunaan Akademik)">
            Skor probabilitas adalah keluaran softmax model pada citra masukan dan bukan kepastian
            diagnosis ahli pertanian. Grad-CAM menunjukkan sensitivitas aktivasi, bukan batas lesi
            penyakit.{' '}
            <button type="button" className="inline-link-btn" onClick={() => onNavigate('evaluation')}>
              Bandingkan dengan performa test split →
            </button>
          </Notice>
        </section>
      )}
    </div>
  )
}
