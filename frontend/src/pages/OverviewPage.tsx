import {
  ArrowRight,
  Activity,
  BarChart3,
  Database,
  Eye,
  FlaskConical,
  Layers,
  ScanLine,
  Sparkles,
} from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { CLASS_INFO, DATASET_INFO, GRADCAM_AUDIT_CASES } from '../data/projectData'
import type { ModelKey, ModelMetrics, PageId } from '../types'
import { fmtNum, fmtPct, fmtScore } from '../utils/format'
import { Badge, CustomChartTooltip, Panel, PanelHeader, StatCard } from '../components/UiPrimitives'

type Props = {
  metrics: Record<ModelKey, ModelMetrics>
  metricsSource: 'live' | 'snapshot'
  apiStatus: 'checking' | 'online' | 'offline'
  device: string
  showPercent: boolean
  onNavigate: (page: PageId) => void
}

export function OverviewPage({
  metrics,
  metricsSource,
  apiStatus,
  device,
  showPercent,
  onNavigate,
}: Props) {
  const cnn = metrics.cnn
  const mob = metrics.mobilenet_v2
  const baseline = mob.majority_baseline || cnn.majority_baseline

  const accDelta = ((mob.accuracy ?? 0) - (cnn.accuracy ?? 0)) * 100
  const f1Delta = ((mob.macro_f1 ?? 0) - (cnn.macro_f1 ?? 0)) * 100

  const modelCompareData = [
    {
      metric: 'Accuracy',
      Baseline: Number(((baseline?.accuracy ?? 0) * 100).toFixed(1)),
      CNN: Number(((cnn.accuracy ?? 0) * 100).toFixed(1)),
      MobileNetV2: Number(((mob.accuracy ?? 0) * 100).toFixed(1)),
    },
    {
      metric: 'Macro-F1',
      Baseline: Number(((baseline?.macro_f1 ?? 0) * 100).toFixed(1)),
      CNN: Number(((cnn.macro_f1 ?? 0) * 100).toFixed(1)),
      MobileNetV2: Number(((mob.macro_f1 ?? 0) * 100).toFixed(1)),
    },
    {
      metric: 'Weighted-F1',
      Baseline: Number(((baseline?.weighted_f1 ?? 0) * 100).toFixed(1)),
      CNN: Number(((cnn.weighted_f1 ?? 0) * 100).toFixed(1)),
      MobileNetV2: Number(((mob.weighted_f1 ?? 0) * 100).toFixed(1)),
    },
    {
      metric: 'Macro Recall',
      Baseline: 20.0,
      CNN: Number(((cnn.macro_recall ?? 0) * 100).toFixed(1)),
      MobileNetV2: Number(((mob.macro_recall ?? 0) * 100).toFixed(1)),
    },
  ]

  const distributionData = CLASS_INFO.map((c) => ({
    name: c.code,
    fullName: c.name,
    value: c.count,
    pct: ((c.count / DATASET_INFO.totalImages) * 100).toFixed(1),
    color: c.color,
  }))

  return (
    <div className="page-stack">
      <section className="hero-card">
        <div className="hero-copy">
          <div className="hero-pills">
            <Badge tone="green">UAP Machine Learning</Badge>
            <Badge tone="sage">PyTorch · FastAPI · React</Badge>
          </div>
          <h2>
            Klasifikasi penyakit daun singkong dengan <em>explainability visual.</em>
          </h2>
          <p>
            Eksperimen komparatif antara <b>CNN Baseline</b> dan <b>MobileNetV2</b> pada 21.397 citra
            Kaggle, dilengkapi analisis ketimpangan kelas dan audit <b>Grad-CAM</b> interaktif.
          </p>
          <div className="hero-actions">
            <button type="button" className="button primary" onClick={() => onNavigate('analysis')}>
              <ScanLine size={16} /> Mulai Analisis <ArrowRight size={15} />
            </button>
            <button type="button" className="button secondary" onClick={() => onNavigate('evaluation')}>
              <BarChart3 size={16} /> Lihat Evaluasi Model
            </button>
          </div>
        </div>
        <div className="hero-visual" aria-hidden="true">
          <div className="hero-sample-mosaic">
            {CLASS_INFO.slice(0, 4).map((c) => (
              <div className="mosaic-tile" key={c.code}>
                <img src={c.sampleSrc} alt="" />
                <span>{c.code}</span>
              </div>
            ))}
          </div>
          <div className="hero-float-card">
            <Sparkles size={14} />
            <div>
              <b>MobileNetV2 Unggul</b>
              <small>Macro-F1 {fmtScore(mob.macro_f1, showPercent)} (+{f1Delta.toFixed(1)} poin vs CNN)</small>
            </div>
          </div>
        </div>
      </section>

      <section className="stat-grid">
        <StatCard
          label="TOTAL CITRA DATASET"
          value={fmtNum(DATASET_INFO.totalImages)}
          meta="5 kelas · 0 corrupt · 0 duplikat"
          icon={<Database size={16} />}
        />
        <StatCard
          label="ACCURACY MOBILENETV2"
          value={fmtScore(mob.accuracy, showPercent)}
          meta={`CNN Baseline: ${fmtScore(cnn.accuracy, showPercent)}`}
          delta={`+${accDelta.toFixed(1)} pp`}
          deltaPositive
          icon={<Activity size={16} />}
          accent="green"
        />
        <StatCard
          label="MACRO-F1 MOBILENETV2"
          value={fmtScore(mob.macro_f1, showPercent)}
          meta={`Baseline CMD: ${fmtScore(baseline?.macro_f1, showPercent)}`}
          delta={`+${f1Delta.toFixed(1)} pp`}
          deltaPositive
          icon={<Layers size={16} />}
          accent="green"
        />
        <StatCard
          label="LATENSI & API"
          value={`${(mob.inference_ms_per_image ?? 0).toFixed(2)} ms`}
          meta={
            apiStatus === 'online'
              ? `API aktif · ${device || 'cpu'} · ${metricsSource === 'live' ? 'metrik live' : 'snapshot'}`
              : 'Mode offline (data evaluasi tersedia)'
          }
          icon={<FlaskConical size={16} />}
        />
      </section>

      <div className="grid-2-uneven">
        <Panel>
          <PanelHeader
            eyebrow="PERBANDINGAN UTAMA"
            title="Performa Model vs Majority Baseline"
            subtitle="Dievaluasi pada test split yang sama (3.210 citra stratified). Macro-F1 menjadi metrik utama karena CMD mendominasi 61,5% data."
            action={
              <button type="button" className="ghost-btn" onClick={() => onNavigate('evaluation')}>
                Detail <ArrowRight size={13} />
              </button>
            }
          />
          <div className="chart-box-md">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={modelCompareData} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                <XAxis
                  dataKey="metric"
                  tick={{ fontSize: 12, fill: 'var(--muted)' }}
                  axisLine={{ stroke: 'var(--line)' }}
                  tickLine={false}
                />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: 'var(--muted)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{ fill: 'var(--wash)', opacity: 0.55 }}
                  content={<CustomChartTooltip formatter={(v) => `${v.toFixed(1)}%`} />}
                />
                <Bar dataKey="Baseline" name="Majority Baseline" fill="#c7b28a" radius={[5, 5, 0, 0]} />
                <Bar dataKey="CNN" name="CNN Baseline" fill="#7aa082" radius={[5, 5, 0, 0]} />
                <Bar dataKey="MobileNetV2" name="MobileNetV2" fill="#28523a" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
          <div className="chart-legend-inline">
            <span><i style={{ background: '#c7b28a' }} /> Majority Baseline (CMD)</span>
            <span><i style={{ background: '#7aa082' }} /> CNN Baseline</span>
            <span><i style={{ background: '#28523a' }} /> MobileNetV2</span>
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            eyebrow="DISTRIBUSI LABEL"
            title="Ketimpangan Kelas Dataset"
            subtitle="CMD 12,1× lebih banyak daripada CBB — alasan penggunaan class-weighted loss."
          />
          <div className="donut-wrap">
            <div className="chart-box-donut">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={distributionData}
                    dataKey="value"
                    nameKey="name"
                    innerRadius="56%"
                    outerRadius="86%"
                    paddingAngle={2}
                    stroke="var(--paper)"
                    strokeWidth={2}
                  >
                    {distributionData.map((d) => (
                      <Cell key={d.name} fill={d.color} />
                    ))}
                  </Pie>
                  <Tooltip
                    content={
                      <CustomChartTooltip
                        formatter={(val) => `${val.toLocaleString('id-ID')} citra (${fmtPct(val / DATASET_INFO.totalImages)})`}
                      />
                    }
                  />
                </PieChart>
              </ResponsiveContainer>
              <div className="donut-center">
                <strong>21,4k</strong>
                <span>citra</span>
              </div>
            </div>
            <div className="donut-legend">
              {distributionData.map((d) => (
                <div className="donut-legend-row" key={d.name}>
                  <i style={{ background: d.color }} />
                  <span title={d.fullName}>{d.name}</span>
                  <b>{d.pct}%</b>
                  <small>{fmtNum(d.value)}</small>
                </div>
              ))}
            </div>
          </div>
        </Panel>
      </div>

      <div className="grid-2">
        <Panel>
          <PanelHeader
            eyebrow="SOROTAN EXPLAINABILITY"
            title="Audit Kualitatif Grad-CAM"
            subtitle="4 contoh nyata dari test split menunjukkan keberhasilan sekaligus keterbatasan peta aktivasi."
            action={
              <button type="button" className="ghost-btn" onClick={() => onNavigate('explainability')}>
                Buka Galeri <ArrowRight size={13} />
              </button>
            }
          />
          <div className="audit-preview-grid">
            {GRADCAM_AUDIT_CASES.map((item) => (
              <button
                key={item.id}
                type="button"
                className="audit-mini-card"
                onClick={() => onNavigate('explainability')}
              >
                <div className="audit-mini-thumb">
                  <img src={item.origSrc} alt={`Sampel ${item.sampleId}`} />
                  <img src={item.overlaySrc} alt="" className="cam-overlay-layer" style={{ opacity: 0.72 }} />
                  <span className={`mini-status ${item.caseType}`}>
                    {item.caseType === 'correct' ? 'Benar' : 'Salah'}
                  </span>
                </div>
                <div className="audit-mini-info">
                  <b>{item.model === 'cnn' ? 'CNN' : 'MobileNetV2'}</b>
                  <small>
                    {item.actualCode} → {item.predictedCode} · {fmtPct(item.confidence)}
                  </small>
                </div>
              </button>
            ))}
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            eyebrow="ALUR KERJA DASHBOARD"
            title="Jelajahi Eksperimen"
            subtitle="Navigasi cepat ke setiap bagian proyek UAP."
          />
          <div className="workflow-list">
            <button type="button" className="workflow-row" onClick={() => onNavigate('analysis')}>
              <span className="wf-num">
                <ScanLine size={16} />
              </span>
              <div>
                <b>Analisis Gambar Langsung</b>
                <small>Unggah foto atau coba 5 sampel uji cepat + Grad-CAM interaktif.</small>
              </div>
              <ArrowRight size={16} className="wf-arrow" />
            </button>
            <button type="button" className="workflow-row" onClick={() => onNavigate('evaluation')}>
              <span className="wf-num">
                <BarChart3 size={16} />
              </span>
              <div>
                <b>Evaluasi & Kurva Training</b>
                <small>Kurva loss/F1, confusion matrix % & jumlah, serta pasangan tertukar.</small>
              </div>
              <ArrowRight size={16} className="wf-arrow" />
            </button>
            <button type="button" className="workflow-row" onClick={() => onNavigate('explainability')}>
              <span className="wf-num">
                <Eye size={16} />
              </span>
              <div>
                <b>Galeri Audit Grad-CAM</b>
                <small>Tinjau perbandingan prediksi benar dan salah antara CNN & MobileNetV2.</small>
              </div>
              <ArrowRight size={16} className="wf-arrow" />
            </button>
            <button type="button" className="workflow-row" onClick={() => onNavigate('dataset')}>
              <span className="wf-num">
                <Database size={16} />
              </span>
              <div>
                <b>Dataset, Gejala & Metode</b>
                <small>Referensi visual 5 kelas, split 70/15/15, dan arsitektur model.</small>
              </div>
              <ArrowRight size={16} className="wf-arrow" />
            </button>
          </div>
        </Panel>
      </div>
    </div>
  )
}
