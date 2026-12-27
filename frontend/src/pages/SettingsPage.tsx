import { RefreshCw, Trash2 } from 'lucide-react'
import type { DisplayPreferences } from '../types'
import { Badge, Panel, PanelHeader } from '../components/UiPrimitives'

type Props = {
  prefs: DisplayPreferences
  onUpdatePrefs: (patch: Partial<DisplayPreferences>) => void
  historyCount: number
  onClearHistory: () => void
  apiBase: string
  apiStatus: 'checking' | 'online' | 'offline'
  device: string
  metricsSource: 'live' | 'snapshot'
  onRefreshHealth: () => void
}

export function SettingsPage({
  prefs,
  onUpdatePrefs,
  historyCount,
  onClearHistory,
  apiBase,
  apiStatus,
  device,
  metricsSource,
  onRefreshHealth,
}: Props) {
  return (
    <div className="page-stack">
      <Panel>
        <PanelHeader
          eyebrow="PREFERENSI TAMPILAN"
          title="Pengaturan Antarmuka"
          subtitle="Seluruh preferensi disimpan otomatis di localStorage browser Anda."
        />

        <div className="setting-row">
          <div>
            <b>Tema Warna</b>
            <small>Pilih mode terang botanical atau mode gelap kontras tinggi.</small>
          </div>
          <select
            className="select-input compact"
            value={prefs.theme}
            onChange={(e) => onUpdatePrefs({ theme: e.target.value as 'light' | 'dark' })}
          >
            <option value="light">Terang (Botanical)</option>
            <option value="dark">Gelap (Forest Night)</option>
          </select>
        </div>

        <div className="setting-row">
          <div>
            <b>Format Skor & Metrik</b>
            <small>Tampilkan nilai probabilitas & F1 dalam persen (80,2%) atau desimal (0,802).</small>
          </div>
          <select
            className="select-input compact"
            value={prefs.showPercent ? 'percent' : 'decimal'}
            onChange={(e) => onUpdatePrefs({ showPercent: e.target.value === 'percent' })}
          >
            <option value="percent">Persentase (%)</option>
            <option value="decimal">Desimal (0–1)</option>
          </select>
        </div>

        <div className="setting-row">
          <div>
            <b>Model Default Halaman Analisis</b>
            <small>Arsitektur awal yang dipilih saat membuka mode satu model.</small>
          </div>
          <select
            className="select-input compact"
            value={prefs.defaultModel}
            onChange={(e) =>
              onUpdatePrefs({ defaultModel: e.target.value as 'cnn' | 'mobilenet_v2' })
            }
          >
            <option value="mobilenet_v2">MobileNetV2</option>
            <option value="cnn">CNN Baseline</option>
          </select>
        </div>

        <div className="setting-row">
          <div>
            <b>Mode Default Viewer Grad-CAM</b>
            <small>Pilih tampilan awal saat hasil aktivasi atau studi kasus dimuat.</small>
          </div>
          <select
            className="select-input compact"
            value={prefs.defaultCamMode}
            onChange={(e) =>
              onUpdatePrefs({
                defaultCamMode: e.target.value as 'overlay' | 'side-by-side' | 'split',
              })
            }
          >
            <option value="overlay">Overlay + Opasitas</option>
            <option value="side-by-side">Berdampingan (Side-by-side)</option>
            <option value="split">Tirai Geser (Split)</option>
          </select>
        </div>
      </Panel>

      <Panel>
        <PanelHeader
          eyebrow="DIAGNOSTIK LAYANAN"
          title="Status Koneksi & Backend"
          subtitle="Informasi endpoint inferensi publik (Railway Free) dan sumber metrik aktif."
          action={
            <button type="button" className="button secondary btn-sm" onClick={onRefreshHealth}>
              <RefreshCw size={14} /> Cek Ulang
            </button>
          }
        />

        <div className="setting-row">
          <div>
            <b>Status API</b>
            <small>Server inferensi FastAPI + PyTorch.</small>
          </div>
          <Badge tone={apiStatus === 'online' ? 'green' : apiStatus === 'checking' ? 'amber' : 'red'}>
            {apiStatus === 'online'
              ? `Online · ${device || 'cpu'}`
              : apiStatus === 'checking'
                ? 'Memeriksa…'
                : 'Offline'}
          </Badge>
        </div>

        <div className="setting-row">
          <div>
            <b>Sumber Data Evaluasi</b>
            <small>Metrik diambil live dari backend saat terhubung, dengan fallback snapshot terverifikasi.</small>
          </div>
          <Badge tone={metricsSource === 'live' ? 'green' : 'amber'}>
            {metricsSource === 'live' ? 'Live /api/metrics' : 'Bundled Snapshot'}
          </Badge>
        </div>

        <div className="setting-row">
          <div>
            <b>Endpoint Backend</b>
            <small>Diatur melalui environment variable VITE_API_URL saat build.</small>
          </div>
          <code className="endpoint-value">{apiBase || 'same-origin'}</code>
        </div>
      </Panel>

      <Panel>
        <PanelHeader
          eyebrow="PENYIMPANAN LOKAL"
          title="Manajemen Data Browser"
        />
        <div className="setting-row">
          <div>
            <b>Riwayat Analisis</b>
            <small>{historyCount} entri tersimpan pada perangkat ini (maks. 50).</small>
          </div>
          <button
            type="button"
            className="button danger-outline btn-sm"
            disabled={!historyCount}
            onClick={onClearHistory}
          >
            <Trash2 size={14} /> Hapus Riwayat
          </button>
        </div>
      </Panel>
    </div>
  )
}
