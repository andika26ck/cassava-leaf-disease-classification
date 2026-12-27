import { useCallback, useEffect, useState } from 'react'
import {
  BarChart3,
  Database,
  Eye,
  FileText,
  History,
  Home,
  LayoutDashboard,
  Leaf,
  Menu,
  Moon,
  RefreshCw,
  ScanLine,
  Settings,
  Sun,
  X,
} from 'lucide-react'
import { FALLBACK_METRICS } from './data/projectData'
import type {
  DisplayPreferences,
  HistoryItem,
  ModelKey,
  ModelMetrics,
  PageId,
  PredictionResult,
} from './types'
import { MODEL_LABELS, downloadFile } from './utils/format'
import { OverviewPage } from './pages/OverviewPage'
import { LandingPage } from './pages/LandingPage'
import { AnalysisPage } from './pages/AnalysisPage'
import { EvaluationPage } from './pages/EvaluationPage'
import { ExplainabilityPage } from './pages/ExplainabilityPage'
import { DatasetPage } from './pages/DatasetPage'
import { HistoryPage } from './pages/HistoryPage'
import { ReportsPage } from './pages/ReportsPage'
import { SettingsPage } from './pages/SettingsPage'

const API_BASE = (import.meta.env.VITE_API_URL || '').replace(/\/$/, '')
const MAX_FILE = 10 * 1024 * 1024

const NAV_ITEMS: Array<{ id: PageId; label: string; group: string; icon: typeof LayoutDashboard }> = [
  { id: 'home', label: 'Beranda', group: 'UTAMA', icon: Home },
  { id: 'overview', label: 'Ringkasan', group: 'UTAMA', icon: LayoutDashboard },
  { id: 'analysis', label: 'Analisis', group: 'UTAMA', icon: ScanLine },
  { id: 'evaluation', label: 'Evaluasi Model', group: 'RISET', icon: BarChart3 },
  { id: 'explainability', label: 'Audit Grad-CAM', group: 'RISET', icon: Eye },
  { id: 'dataset', label: 'Dataset & Metode', group: 'RISET', icon: Database },
  { id: 'history', label: 'Riwayat', group: 'UTILITAS', icon: History },
  { id: 'reports', label: 'Laporan', group: 'UTILITAS', icon: FileText },
  { id: 'settings', label: 'Pengaturan', group: 'UTILITAS', icon: Settings },
]

const PAGE_META: Record<PageId, { title: string; subtitle: string }> = {
  home: {
    title: 'Beranda',
    subtitle: 'Halaman pengantar Cassava Field Lab sebelum masuk ke ruang kerja dashboard.',
  },
  overview: {
    title: 'Ringkasan Riset',
    subtitle: 'Performa eksperimen CNN vs MobileNetV2, distribusi data, dan akses cepat analisis.',
  },
  analysis: {
    title: 'Analisis Daun Singkong',
    subtitle: 'Unggah citra atau pilih sampel uji untuk prediksi model dan visualisasi Grad-CAM.',
  },
  evaluation: {
    title: 'Evaluasi Model',
    subtitle: 'Kurva training, radar F1 per kelas, confusion matrix interaktif, dan analisis kesalahan.',
  },
  explainability: {
    title: 'Audit Explainability Grad-CAM',
    subtitle: 'Tinjauan kualitatif 4 kasus nyata (benar & salah) untuk menilai sensitivitas model.',
  },
  dataset: {
    title: 'Dataset & Metode',
    subtitle: 'Referensi 5 kelas penyakit, distribusi stratified 70/15/15, dan arsitektur model.',
  },
  history: {
    title: 'Riwayat Analisis',
    subtitle: 'Log prediksi lokal di browser Anda (maks. 50 entri, tanpa menyimpan file gambar).',
  },
  reports: {
    title: 'Laporan & Ekspor',
    subtitle: 'Unduh CSV/JSON metrik atau cetak lembar ringkasan eksperimen untuk laporan UAP.',
  },
  settings: {
    title: 'Pengaturan',
    subtitle: 'Preferensi tampilan dashboard, format metrik, dan diagnostik koneksi backend.',
  },
}

const DEFAULT_PREFS: DisplayPreferences = {
  theme: 'light',
  showPercent: true,
  defaultModel: 'mobilenet_v2',
  defaultCamMode: 'overlay',
  compactNumbers: false,
}

function readPrefs(): DisplayPreferences {
  try {
    const saved = localStorage.getItem('cfl-prefs')
    if (saved) return { ...DEFAULT_PREFS, ...JSON.parse(saved) }
    const legacyTheme = localStorage.getItem('cfl-theme')
    if (legacyTheme === 'dark' || legacyTheme === 'light') {
      return { ...DEFAULT_PREFS, theme: legacyTheme }
    }
  } catch {
    // ignore storage errors
  }
  return DEFAULT_PREFS
}

function readHistory(): HistoryItem[] {
  try {
    return JSON.parse(localStorage.getItem('cfl-history') || '[]')
  } catch {
    return []
  }
}

function getHashPage(): PageId {
  const hash = location.hash.slice(1)
  if (!hash) return 'home'
  return NAV_ITEMS.some((item) => item.id === hash) ? (hash as PageId) : 'home'
}

async function readResponse(response: Response) {
  const raw = await response.text()
  let data: any = null
  if (raw) {
    try {
      data = JSON.parse(raw)
    } catch {
      data = null
    }
  }
  if (!response.ok) {
    throw new Error(
      typeof data?.detail === 'string'
        ? data.detail
        : raw
          ? `Permintaan gagal (HTTP ${response.status}).`
          : `Server mengirim respons kosong (HTTP ${response.status}).`,
    )
  }
  if (!data || typeof data !== 'object') {
    throw new Error('Server memberi respons kosong atau format data tidak dikenali.')
  }
  return data
}

function mergeMetrics(liveModels: Record<string, ModelMetrics>): Record<ModelKey, ModelMetrics> {
  const merged: Record<ModelKey, ModelMetrics> = {
    cnn: { ...FALLBACK_METRICS.cnn },
    mobilenet_v2: { ...FALLBACK_METRICS.mobilenet_v2 },
  }
  ;(['cnn', 'mobilenet_v2'] as ModelKey[]).forEach((key) => {
    const live = liveModels[key]
    if (live?.status === 'ready') {
      merged[key] = {
        ...FALLBACK_METRICS[key],
        ...live,
        training: live.training
          ? { ...FALLBACK_METRICS[key].training!, ...live.training }
          : FALLBACK_METRICS[key].training,
      }
    }
  })
  return merged
}

export default function App() {
  const [page, setPage] = useState<PageId>(getHashPage)
  const [prefs, setPrefs] = useState<DisplayPreferences>(readPrefs)
  const [mobileNavOpen, setMobileNavOpen] = useState(false)

  const [file, setFile] = useState<File | null>(null)
  const [fileSource, setFileSource] = useState<'upload' | 'sample'>('upload')
  const [preview, setPreview] = useState('')
  const [model, setModel] = useState<ModelKey>(prefs.defaultModel)
  const [mode, setMode] = useState<'single' | 'compare'>('compare')
  const [busy, setBusy] = useState(false)
  const [results, setResults] = useState<PredictionResult[]>([])
  const [error, setError] = useState('')

  const [metrics, setMetrics] = useState<Record<ModelKey, ModelMetrics>>(FALLBACK_METRICS)
  const [metricsSource, setMetricsSource] = useState<'live' | 'snapshot'>('snapshot')
  const [apiStatus, setApiStatus] = useState<'checking' | 'online' | 'offline'>('checking')
  const [device, setDevice] = useState('')
  const [history, setHistory] = useState<HistoryItem[]>(readHistory)

  useEffect(() => {
    document.documentElement.dataset.theme = prefs.theme
    localStorage.setItem('cfl-prefs', JSON.stringify(prefs))
    localStorage.setItem('cfl-theme', prefs.theme)
  }, [prefs])

  useEffect(() => {
    if (!file) {
      setPreview('')
      return
    }
    const url = URL.createObjectURL(file)
    setPreview(url)
    return () => URL.revokeObjectURL(url)
  }, [file])

  const checkHealth = useCallback(async () => {
    setApiStatus('checking')
    try {
      const data = await readResponse(await fetch(`${API_BASE}/api/health`))
      setApiStatus(data.status === 'ok' ? 'online' : 'offline')
      setDevice(data.device || '')
    } catch {
      setApiStatus('offline')
    }
  }, [])

  useEffect(() => {
    let active = true
    checkHealth()
    const timer = window.setInterval(checkHealth, 60000)

    fetch(`${API_BASE}/api/metrics`)
      .then(readResponse)
      .then((data) => {
        if (!active || !data?.models) return
        const hasReady = ['cnn', 'mobilenet_v2'].some((k) => data.models[k]?.status === 'ready')
        if (hasReady) {
          setMetrics(mergeMetrics(data.models))
          setMetricsSource('live')
        }
      })
      .catch(() => {
        // Fallback snapshot already active
      })

    return () => {
      active = false
      clearInterval(timer)
    }
  }, [checkHealth])

  useEffect(() => {
    const syncHash = () => {
      setPage(getHashPage())
      setMobileNavOpen(false)
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
    window.addEventListener('hashchange', syncHash)
    return () => window.removeEventListener('hashchange', syncHash)
  }, [])

  function navigate(target: PageId) {
    if (location.hash.slice(1) !== target) {
      location.hash = target
    } else {
      setPage(target)
      window.scrollTo({ top: 0, behavior: 'auto' })
    }
    setMobileNavOpen(false)
  }

  function updatePrefs(patch: Partial<DisplayPreferences>) {
    setPrefs((prev) => {
      const next = { ...prev, ...patch }
      if (patch.defaultModel) setModel(patch.defaultModel)
      return next
    })
  }

  function saveHistory(next: HistoryItem[]) {
    const trimmed = next.slice(0, 50)
    setHistory(trimmed)
    localStorage.setItem('cfl-history', JSON.stringify(trimmed))
  }

  function selectFile(f?: File, source: 'upload' | 'sample' = 'upload') {
    setError('')
    setResults([])
    if (!f) {
      setFile(null)
      return
    }
    if (!['image/jpeg', 'image/png'].includes(f.type)) {
      setFile(null)
      setError('Format belum didukung. Pilih gambar JPEG atau PNG.')
      return
    }
    if (f.size > MAX_FILE) {
      setFile(null)
      setError('Ukuran gambar melebihi batas 10 MB. Pilih file yang lebih kecil.')
      return
    }
    setFileSource(source)
    setFile(f)
  }

  async function requestPrediction(which: ModelKey): Promise<PredictionResult> {
    if (!file) throw new Error('Pilih gambar terlebih dahulu.')
    const fd = new FormData()
    fd.append('file', file)
    fd.append('model', which)
    fd.append('gradcam', 'true')
    return (await readResponse(await fetch(`${API_BASE}/api/predict`, { method: 'POST', body: fd }))) as PredictionResult
  }

  async function runAnalysis() {
    if (!file || busy) return
    setBusy(true)
    setError('')
    setResults([])
    try {
      const next =
        mode === 'compare'
          ? await Promise.all((['cnn', 'mobilenet_v2'] as ModelKey[]).map(requestPrediction))
          : [await requestPrediction(model)]
      setResults(next)
      saveHistory([
        {
          id: crypto.randomUUID(),
          date: new Date().toISOString(),
          filename: file.name,
          mode,
          source: fileSource,
          results: next,
        },
        ...history,
      ])
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Analisis gagal. Periksa koneksi backend dan coba lagi.')
    } finally {
      setBusy(false)
    }
  }

  function resetAnalysis() {
    setFile(null)
    setResults([])
    setError('')
    const input = document.getElementById('leaf-image') as HTMLInputElement | null
    if (input) input.value = ''
  }

  function exportHistoryCsv() {
    const rows = [['waktu', 'nama_file', 'sumber', 'mode', 'model', 'prediksi', 'skor']]
    history.forEach((h) =>
      h.results.forEach((r) =>
        rows.push([
          h.date,
          h.filename,
          h.source || 'upload',
          h.mode,
          MODEL_LABELS[r.model] || r.model,
          r.predicted_class.name,
          `${(r.confidence * 100).toFixed(2)}%`,
        ]),
      ),
    )
    downloadFile(
      'cassava-field-lab-riwayat.csv',
      rows.map((r) => r.map((v) => `"${String(v).replaceAll('"', '""')}"`).join(',')).join('\n'),
    )
  }

  async function copyResult(r: PredictionResult) {
    const text =
      `${MODEL_LABELS[r.model] || r.model}: ${r.predicted_class.name} (${(r.confidence * 100).toFixed(1)}%)\n` +
      r.probabilities.map((p) => `- ${p.name}: ${(p.probability * 100).toFixed(1)}%`).join('\n') +
      `\n\n${r.notice}`
    try {
      await navigator.clipboard.writeText(text)
    } catch {
      setError('Clipboard tidak tersedia di browser ini.')
    }
  }

  const navGroups = ['UTAMA', 'RISET', 'UTILITAS']
  const currentMeta = PAGE_META[page]

  if (page === 'home') {
    return (
      <LandingPage
        cnn={metrics.cnn}
        mobilenet={metrics.mobilenet_v2}
        theme={prefs.theme}
        apiStatus={apiStatus}
        device={device}
        onToggleTheme={() => updatePrefs({ theme: prefs.theme === 'light' ? 'dark' : 'light' })}
        onNavigate={navigate}
      />
    )
  }

  return (
    <div className="app-shell">
      {mobileNavOpen && (
        <div
          className="sidebar-backdrop"
          aria-hidden="true"
          onClick={() => setMobileNavOpen(false)}
        />
      )}

      <aside className={`sidebar ${mobileNavOpen ? 'open' : ''}`}>
        <div className="sidebar-brand-row">
          <a
            className="brand"
            href="#home"
            title="Kembali ke Beranda"
            onClick={(e) => {
              e.preventDefault()
              navigate('home')
            }}
          >
            <span className="brand-mark">
              <Leaf size={20} />
            </span>
            <span>
              <b>Cassava Lab</b>
              <small>PLANT PATHOLOGY · UAP</small>
            </span>
          </a>
          <button
            type="button"
            className="mobile-close-btn"
            aria-label="Tutup menu"
            onClick={() => setMobileNavOpen(false)}
          >
            <X size={18} />
          </button>
        </div>

        <nav className="sidebar-nav" aria-label="Navigasi utama">
          {navGroups.map((group) => (
            <div className="nav-group" key={group}>
              <div className="nav-label">{group}</div>
              {NAV_ITEMS.filter((item) => item.group === group).map((item) => {
                const Icon = item.icon
                const active = page === item.id
                return (
                  <a
                    key={item.id}
                    href={`#${item.id}`}
                    className={active ? 'active' : ''}
                    aria-current={active ? 'page' : undefined}
                    onClick={(e) => {
                      e.preventDefault()
                      navigate(item.id)
                    }}
                  >
                    <Icon size={16} />
                    <span>{item.label}</span>
                  </a>
                )
              })}
            </div>
          ))}
        </nav>

        <div className="sidebar-footer">
          <span className={`status-dot ${apiStatus}`} />
          <div className="sidebar-status-text">
            <b>
              {apiStatus === 'online'
                ? 'API Terhubung'
                : apiStatus === 'checking'
                  ? 'Memeriksa API…'
                  : 'API Offline'}
            </b>
            <small>
              {apiStatus === 'online'
                ? `Device: ${device || 'cpu'}`
                : 'Mode data evaluasi lokal'}
            </small>
          </div>
          <button
            type="button"
            className="refresh-status"
            title="Periksa ulang status API"
            aria-label="Periksa ulang status API"
            onClick={checkHealth}
          >
            <RefreshCw size={14} className={apiStatus === 'checking' ? 'spin' : ''} />
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar no-print">
          <div className="topbar-left">
            <button
              type="button"
              className="mobile-menu-btn"
              aria-label="Buka menu navigasi"
              onClick={() => setMobileNavOpen(true)}
            >
              <Menu size={19} />
            </button>
            <span className="topbar-crumb">
              PLANT PATHOLOGY <i>/</i> <span>{currentMeta.title}</span>
            </span>
          </div>
          <div className="topbar-right">
            <span className={`api-pill ${apiStatus}`}>
              <span className={`status-dot ${apiStatus}`} />
              <span className="api-pill-label">
                {apiStatus === 'online'
                  ? `Backend aktif${device ? ` · ${device}` : ''}`
                  : apiStatus === 'checking'
                    ? 'Menghubungkan…'
                    : 'Offline'}
              </span>
            </span>
            <button
              type="button"
              className="theme-toggle"
              onClick={() => updatePrefs({ theme: prefs.theme === 'light' ? 'dark' : 'light' })}
              aria-label={prefs.theme === 'light' ? 'Aktifkan tema gelap' : 'Aktifkan tema terang'}
            >
              {prefs.theme === 'light' ? <Moon size={15} /> : <Sun size={15} />}
              <span>{prefs.theme === 'light' ? 'Gelap' : 'Terang'}</span>
            </button>
          </div>
        </header>

        <div className="content-wrap">
          <header className="page-heading">
            <div>
              <p className="eyebrow">CASSAVA FIELD LAB · EKSPERIMEN AKADEMIK</p>
              <h1>{currentMeta.title}</h1>
              <p className="page-subtitle">{currentMeta.subtitle}</p>
            </div>
          </header>

          {page === 'overview' && (
            <OverviewPage
              metrics={metrics}
              metricsSource={metricsSource}
              apiStatus={apiStatus}
              device={device}
              showPercent={prefs.showPercent}
              onNavigate={navigate}
            />
          )}

          {page === 'analysis' && (
            <AnalysisPage
              file={file}
              preview={preview}
              model={model}
              mode={mode}
              busy={busy}
              results={results}
              error={error}
              apiStatus={apiStatus}
              showPercent={prefs.showPercent}
              defaultCamMode={prefs.defaultCamMode}
              onSelectFile={selectFile}
              onModelChange={setModel}
              onModeChange={setMode}
              onRun={runAnalysis}
              onReset={resetAnalysis}
              onClearError={() => setError('')}
              onCopyResult={copyResult}
              onNavigate={navigate}
            />
          )}

          {page === 'evaluation' && (
            <EvaluationPage
              metrics={metrics}
              metricsSource={metricsSource}
              showPercent={prefs.showPercent}
            />
          )}

          {page === 'explainability' && (
            <ExplainabilityPage
              showPercent={prefs.showPercent}
              defaultCamMode={prefs.defaultCamMode}
            />
          )}

          {page === 'dataset' && <DatasetPage />}

          {page === 'history' && (
            <HistoryPage
              history={history}
              showPercent={prefs.showPercent}
              onDelete={(id) => saveHistory(history.filter((x) => x.id !== id))}
              onClearAll={() => saveHistory([])}
              onExportCsv={exportHistoryCsv}
              onNavigate={navigate}
            />
          )}

          {page === 'reports' && (
            <ReportsPage metrics={metrics} history={history} onExportHistory={exportHistoryCsv} />
          )}

          {page === 'settings' && (
            <SettingsPage
              prefs={prefs}
              onUpdatePrefs={updatePrefs}
              historyCount={history.length}
              onClearHistory={() => saveHistory([])}
              apiBase={API_BASE}
              apiStatus={apiStatus}
              device={device}
              metricsSource={metricsSource}
              onRefreshHealth={checkHealth}
            />
          )}

          <footer className="footer">
            <span>CASSAVA FIELD LAB · UAP MACHINE LEARNING</span>
            <span>Hasil eksperimen akademik — bukan diagnosis ahli pertanian</span>
          </footer>
        </div>
      </main>
    </div>
  )
}
