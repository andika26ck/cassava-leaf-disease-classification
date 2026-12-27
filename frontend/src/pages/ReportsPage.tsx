import { Download, FileJson, FileSpreadsheet, Printer } from 'lucide-react'
import { DATASET_INFO, MODEL_SPECS } from '../data/projectData'
import type { HistoryItem, ModelKey, ModelMetrics } from '../types'
import {
  MODEL_LABELS,
  downloadFile,
  fmtDateID,
  fmtDuration,
  fmtNum,
  fmtPct,
  shortClass,
} from '../utils/format'
import { Badge, Notice, Panel, PanelHeader } from '../components/UiPrimitives'

type Props = {
  metrics: Record<ModelKey, ModelMetrics>
  history: HistoryItem[]
  onExportHistory: () => void
}

export function ReportsPage({ metrics, history, onExportHistory }: Props) {
  const cnn = metrics.cnn
  const mob = metrics.mobilenet_v2

  function exportMetricsCsv() {
    const rows = [
      ['model', 'accuracy', 'macro_precision', 'macro_recall', 'macro_f1', 'weighted_f1', 'inference_ms', 'class', 'precision', 'recall', 'f1'],
    ]
    ;(['cnn', 'mobilenet_v2'] as ModelKey[]).forEach((key) => {
      const m = metrics[key]
      m.per_class?.forEach((c) => {
        rows.push([
          key,
          String(m.accuracy ?? ''),
          String(m.macro_precision ?? ''),
          String(m.macro_recall ?? ''),
          String(m.macro_f1 ?? ''),
          String(m.weighted_f1 ?? ''),
          String(m.inference_ms_per_image ?? ''),
          c.name,
          String(c.precision),
          String(c.recall),
          String(c.f1),
        ])
      })
    })
    downloadFile(
      'cassava-field-lab-metrik.csv',
      rows.map((r) => r.map((v) => `"${v.replaceAll('"', '""')}"`).join(',')).join('\n'),
    )
  }

  function exportMetricsJson() {
    const payload = {
      project: 'Klasifikasi Penyakit Daun Singkong (CNN & MobileNetV2 + Grad-CAM)',
      exported_at: new Date().toISOString(),
      dataset: DATASET_INFO,
      models: { cnn, mobilenet_v2: mob },
      local_history_count: history.length,
    }
    downloadFile(
      'cassava-field-lab-laporan.json',
      JSON.stringify(payload, null, 2),
      'application/json;charset=utf-8',
    )
  }

  return (
    <div className="page-stack">
      <div className="report-grid-3">
        <Panel className="report-card">
          <div className="report-icon">
            <FileSpreadsheet size={20} />
          </div>
          <p className="eyebrow">METRIK EKSPERIMEN</p>
          <h3>Ringkasan Evaluasi CSV</h3>
          <p className="body-copy">
            Ekspor seluruh metrik global dan per-kelas (Precision, Recall, F1) dari kedua model
            beserta latensi inferensi.
          </p>
          <button type="button" className="button primary" onClick={exportMetricsCsv}>
            <Download size={15} /> Unduh Metrik CSV
          </button>
          <small>Siap · 2 model × 5 kelas (10 baris)</small>
        </Panel>

        <Panel className="report-card">
          <div className="report-icon">
            <FileJson size={20} />
          </div>
          <p className="eyebrow">REPRODUCIBILITY</p>
          <h3>Paket Laporan JSON</h3>
          <p className="body-copy">
            Metadata dataset, konfigurasi training, kurva epoch, dan confusion matrix lengkap dalam
            satu file terstruktur.
          </p>
          <button type="button" className="button secondary" onClick={exportMetricsJson}>
            <Download size={15} /> Unduh Laporan JSON
          </button>
          <small>Termasuk metadata GPU & seed</small>
        </Panel>

        <Panel className="report-card">
          <div className="report-icon">
            <Download size={20} />
          </div>
          <p className="eyebrow">RIWAYAT LOKAL</p>
          <h3>Ekspor Riwayat Prediksi</h3>
          <p className="body-copy">
            Unduh log waktu, nama file, model, kelas terprediksi, dan skor dari browser ini. Data
            citra tidak disertakan.
          </p>
          <button
            type="button"
            className={history.length ? 'button primary' : 'button secondary'}
            disabled={!history.length}
            onClick={onExportHistory}
          >
            <Download size={15} /> Unduh Riwayat CSV
          </button>
          <small>{history.length} entri tersedia di browser</small>
        </Panel>
      </div>

      <Panel className="printable-report">
        <PanelHeader
          eyebrow="PRATINJAU RINGKASAN UAP"
          title="Lembar Ringkasan Eksperimen"
          subtitle="Siap dicetak atau disimpan sebagai PDF untuk lampiran laporan praktikum."
          action={
            <button type="button" className="button secondary btn-sm no-print" onClick={() => window.print()}>
              <Printer size={14} /> Cetak / Simpan PDF
            </button>
          }
        />

        <div className="report-meta-grid">
          <div>
            <span>JUDUL PROYEK</span>
            <b>Klasifikasi Penyakit Daun Singkong (CNN & MobileNetV2 + Grad-CAM)</b>
          </div>
          <div>
            <span>DATASET</span>
            <b>{fmtNum(DATASET_INFO.totalImages)} citra · Stratified 70/15/15 (seed {DATASET_INFO.seed})</b>
          </div>
          <div>
            <span>EVALUASI TERAKHIR</span>
            <b>{fmtDateID(mob.timestamp)}</b>
          </div>
          <div>
            <span>HARDWARE TRAINING</span>
            <b>{mob.training?.gpu || 'NVIDIA GeForce RTX 4060 Laptop GPU'}</b>
          </div>
        </div>

        <h4 className="section-subhead">Tabel Perbandingan Utama (Test Split: 3.210 Citra)</h4>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th className="left">Model</th>
                <th>Params</th>
                <th>Epoch</th>
                <th>Durasi</th>
                <th>Accuracy</th>
                <th>Macro-F1</th>
                <th>Weighted-F1</th>
                <th>Latensi</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th className="left">Majority Baseline (CMD)</th>
                <td>—</td>
                <td>—</td>
                <td>—</td>
                <td>{fmtPct(mob.majority_baseline?.accuracy)}</td>
                <td>{fmtPct(mob.majority_baseline?.macro_f1)}</td>
                <td>{fmtPct(mob.majority_baseline?.weighted_f1)}</td>
                <td>—</td>
              </tr>
              <tr>
                <th className="left">{MODEL_LABELS.cnn}</th>
                <td>{fmtNum(MODEL_SPECS.cnn.params)}</td>
                <td>{cnn.training?.epochs_completed}</td>
                <td>{fmtDuration(cnn.training?.seconds)}</td>
                <td>{fmtPct(cnn.accuracy)}</td>
                <td>{fmtPct(cnn.macro_f1)}</td>
                <td>{fmtPct(cnn.weighted_f1)}</td>
                <td>{(cnn.inference_ms_per_image ?? 0).toFixed(2)} ms</td>
              </tr>
              <tr>
                <th className="left">
                  <b>{MODEL_LABELS.mobilenet_v2}</b> <Badge tone="green">Terbaik</Badge>
                </th>
                <td>{fmtNum(MODEL_SPECS.mobilenet_v2.params)}</td>
                <td>{mob.training?.epochs_completed}</td>
                <td>{fmtDuration(mob.training?.seconds)}</td>
                <td><b>{fmtPct(mob.accuracy)}</b></td>
                <td><b>{fmtPct(mob.macro_f1)}</b></td>
                <td><b>{fmtPct(mob.weighted_f1)}</b></td>
                <td>{(mob.inference_ms_per_image ?? 0).toFixed(2)} ms</td>
              </tr>
            </tbody>
          </table>
        </div>

        <h4 className="section-subhead mt-gap">Perbandingan Recall & F1 per Kelas</h4>
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th className="left">Kelas</th>
                <th>CNN Recall</th>
                <th>CNN F1</th>
                <th>MobileNetV2 Recall</th>
                <th>MobileNetV2 F1</th>
                <th>Peningkatan F1</th>
              </tr>
            </thead>
            <tbody>
              {mob.per_class?.map((c, idx) => {
                const cRec = cnn.per_class?.[idx]?.recall ?? 0
                const cF1 = cnn.per_class?.[idx]?.f1 ?? 0
                const delta = (c.f1 - cF1) * 100
                return (
                  <tr key={c.name}>
                    <th className="left">
                      <b>{shortClass(c.name)}</b> — {c.name}
                    </th>
                    <td>{fmtPct(cRec)}</td>
                    <td>{fmtPct(cF1)}</td>
                    <td>{fmtPct(c.recall)}</td>
                    <td><b>{fmtPct(c.f1)}</b></td>
                    <td className="txt-green">+{delta.toFixed(1)} pp</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </Panel>

      <Notice title="Catatan Ekspor">
        Seluruh angka dalam laporan diambil langsung dari hasil evaluasi tersimpan pada proyek ini.
        Aplikasi ini tidak menghasilkan rekomendasi pengobatan atau diagnosis klinis tanaman.
      </Notice>
    </div>
  )
}
