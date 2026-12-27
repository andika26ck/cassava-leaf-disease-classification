import { useState } from 'react'
import { AlertTriangle, Cpu, Clock, Layers, TrendingUp } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  Line,
  LineChart,
  PolarAngleAxis,
  PolarGrid,
  PolarRadiusAxis,
  Radar,
  RadarChart,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { MODEL_SPECS } from '../data/projectData'
import type { ModelKey, ModelMetrics } from '../types'
import {
  MODEL_LABELS,
  fmtDateID,
  fmtDuration,
  fmtNum,
  fmtPct,
  fmtScore,
  getBestEpoch,
  getRowSupport,
  getTopConfusions,
  shortClass,
} from '../utils/format'
import { ConfusionMatrixHeatmap } from '../components/ConfusionMatrixHeatmap'
import { Badge, CustomChartTooltip, Notice, Panel, PanelHeader, StatCard } from '../components/UiPrimitives'

type Props = {
  metrics: Record<ModelKey, ModelMetrics>
  metricsSource: 'live' | 'snapshot'
  showPercent: boolean
}

export function EvaluationPage({ metrics, metricsSource, showPercent }: Props) {
  const [selectedModel, setSelectedModel] = useState<ModelKey>('mobilenet_v2')
  const [classMetricMode, setClassMetricMode] = useState<'f1' | 'recall' | 'precision'>('f1')

  const cnn = metrics.cnn
  const mob = metrics.mobilenet_v2
  const active = metrics[selectedModel]
  const baseline = mob.majority_baseline || cnn.majority_baseline
  const bestCnn = getBestEpoch(cnn)
  const bestMob = getBestEpoch(mob)

  const summaryCompare = [
    {
      metric: 'Accuracy',
      Baseline: Number(((baseline?.accuracy ?? 0) * 100).toFixed(1)),
      CNN: Number(((cnn.accuracy ?? 0) * 100).toFixed(1)),
      MobileNetV2: Number(((mob.accuracy ?? 0) * 100).toFixed(1)),
    },
    {
      metric: 'Macro Precision',
      Baseline: 12.3,
      CNN: Number(((cnn.macro_precision ?? 0) * 100).toFixed(1)),
      MobileNetV2: Number(((mob.macro_precision ?? 0) * 100).toFixed(1)),
    },
    {
      metric: 'Macro Recall',
      Baseline: 20.0,
      CNN: Number(((cnn.macro_recall ?? 0) * 100).toFixed(1)),
      MobileNetV2: Number(((mob.macro_recall ?? 0) * 100).toFixed(1)),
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
  ]

  const maxEpoch = Math.max(cnn.training?.curves?.length ?? 0, mob.training?.curves?.length ?? 0)
  const curveData = Array.from({ length: maxEpoch }, (_, idx) => {
    const ep = idx + 1
    const c = cnn.training?.curves?.find((p) => p.epoch === ep)
    const m = mob.training?.curves?.find((p) => p.epoch === ep)
    return {
      epoch: `Ep ${ep}`,
      cnnLoss: c ? Number(c.loss.toFixed(3)) : null,
      mobLoss: m ? Number(m.loss.toFixed(3)) : null,
      cnnF1: c ? Number((c.val_macro_f1 * 100).toFixed(1)) : null,
      mobF1: m ? Number((m.val_macro_f1 * 100).toFixed(1)) : null,
    }
  })

  const classCompareData = (mob.per_class ?? []).map((item, i) => ({
    code: shortClass(item.name),
    name: item.name,
    CNN: Number((((cnn.per_class?.[i]?.[classMetricMode] ?? 0) * 100)).toFixed(1)),
    MobileNetV2: Number((((item[classMetricMode] ?? 0) * 100)).toFixed(1)),
  }))

  const radarData = (mob.per_class ?? []).map((item, i) => ({
    class: shortClass(item.name),
    CNN: Number(((cnn.per_class?.[i]?.f1 ?? 0) * 100).toFixed(1)),
    MobileNetV2: Number((item.f1 * 100).toFixed(1)),
  }))

  const supportList = getRowSupport(active)
  const topConfusions = getTopConfusions(active, 6)

  return (
    <div className="page-stack">
      <div className="eval-meta-bar">
        <div className="eval-meta-badges">
          <Badge tone={metricsSource === 'live' ? 'green' : 'amber'}>
            {metricsSource === 'live' ? 'Sumber: Live API /api/metrics' : 'Sumber: Snapshot Evaluasi Tersimpan'}
          </Badge>
          <Badge tone="sage">Test Split: 3.210 citra (Stratified 15%)</Badge>
          <Badge tone="neutral">Evaluasi: {fmtDateID(mob.timestamp)}</Badge>
        </div>
      </div>

      <section className="stat-grid">
        <StatCard
          label="MOBILENETV2 MACRO-F1"
          value={fmtScore(mob.macro_f1, showPercent)}
          meta={`vs CNN ${fmtScore(cnn.macro_f1, showPercent)}`}
          delta={`+${(((mob.macro_f1 ?? 0) - (cnn.macro_f1 ?? 0)) * 100).toFixed(1)} pp`}
          deltaPositive
          icon={<TrendingUp size={16} />}
          accent="green"
        />
        <StatCard
          label="MOBILENETV2 ACCURACY"
          value={fmtScore(mob.accuracy, showPercent)}
          meta={`vs Baseline CMD ${fmtScore(baseline?.accuracy, showPercent)}`}
          delta={`+${(((mob.accuracy ?? 0) - (baseline?.accuracy ?? 0)) * 100).toFixed(1)} pp`}
          deltaPositive
          icon={<Layers size={16} />}
          accent="green"
        />
        <StatCard
          label="LATENSI INFERENSI (GPU)"
          value={`${(mob.inference_ms_per_image ?? 0).toFixed(2)} ms`}
          meta={`CNN: ${(cnn.inference_ms_per_image ?? 0).toFixed(2)} ms / citra`}
          icon={<Clock size={16} />}
        />
        <StatCard
          label="TRAINING ENVIRONMENT"
          value="RTX 4060"
          meta={`CUDA ${mob.training?.cuda || '12.1'} · PyTorch ${mob.training?.torch?.split('+')[0] || '2.5.1'}`}
          icon={<Cpu size={16} />}
        />
      </section>

      <div className="grid-2-uneven">
        <Panel>
          <PanelHeader
            eyebrow="KOMPARASI GLOBAL"
            title="CNN vs MobileNetV2 vs Majority Baseline"
            subtitle="Accuracy sendiri menyesatkan karena menebak CMD terus-menerus sudah memberi 61,5% accuracy namun hanya 15,2% macro-F1."
          />
          <div className="chart-box-md">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={summaryCompare} margin={{ top: 10, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                <XAxis dataKey="metric" tick={{ fontSize: 11, fill: 'var(--muted)' }} tickLine={false} />
                <YAxis
                  domain={[0, 100]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: 'var(--muted)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CustomChartTooltip formatter={(v) => `${v.toFixed(1)}%`} />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Baseline" name="Majority Baseline" fill="#c7b28a" radius={[4, 4, 0, 0]} />
                <Bar dataKey="CNN" name="CNN Baseline" fill="#7aa082" radius={[4, 4, 0, 0]} />
                <Bar dataKey="MobileNetV2" name="MobileNetV2" fill="#28523a" radius={[4, 4, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            eyebrow="PROFIL KESEIMBANGAN"
            title="Radar F1-Score per Kelas"
            subtitle="Semakin luas dan seimbang poligon, semakin merata performa model di kelas minoritas."
          />
          <div className="chart-box-md">
            <ResponsiveContainer width="100%" height="100%">
              <RadarChart data={radarData} outerRadius="74%">
                <PolarGrid stroke="var(--line)" />
                <PolarAngleAxis dataKey="class" tick={{ fontSize: 12, fill: 'var(--ink)', fontWeight: 600 }} />
                <PolarRadiusAxis angle={30} domain={[0, 100]} tick={{ fontSize: 10, fill: 'var(--muted)' }} />
                <Radar name="MobileNetV2" dataKey="MobileNetV2" stroke="#28523a" fill="#28523a" fillOpacity={0.28} strokeWidth={2} />
                <Radar name="CNN Baseline" dataKey="CNN" stroke="#b8743c" fill="#b8743c" fillOpacity={0.18} strokeWidth={2} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Tooltip content={<CustomChartTooltip formatter={(v) => `${v.toFixed(1)}%`} />} />
              </RadarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      </div>

      <div className="grid-2">
        <Panel>
          <PanelHeader
            eyebrow="KURVA TRAINING · LOSS"
            title="Penurunan Train Loss per Epoch"
            subtitle="Class-weighted cross entropy loss; early stopping patience 3."
          />
          <div className="chart-box-sm">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={curveData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                <XAxis dataKey="epoch" tick={{ fontSize: 12, fill: 'var(--muted)' }} tickLine={false} />
                <YAxis domain={[0.4, 1.5]} tick={{ fontSize: 11, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomChartTooltip formatter={(v) => v.toFixed(3)} />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Line
                  type="monotone"
                  dataKey="cnnLoss"
                  name="CNN Train Loss"
                  stroke="#b8743c"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                  connectNulls={false}
                />
                <Line
                  type="monotone"
                  dataKey="mobLoss"
                  name="MobileNetV2 Train Loss"
                  stroke="#28523a"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="chart-caption">
            Durasi training aktual: CNN {fmtDuration(cnn.training?.seconds)} (7 epoch) · MobileNetV2{' '}
            {fmtDuration(mob.training?.seconds)} (6 epoch).
          </p>
        </Panel>

        <Panel>
          <PanelHeader
            eyebrow="KURVA TRAINING · VALIDASI"
            title="Validation Macro-F1 per Epoch"
            subtitle={`Checkpoint terbaik dipilih dari val macro-F1: CNN Ep ${bestCnn?.epoch ?? '-'} (${fmtPct(bestCnn?.val_macro_f1)}) · MobileNetV2 Ep ${bestMob?.epoch ?? '-'} (${fmtPct(bestMob?.val_macro_f1)}).`}
          />
          <div className="chart-box-sm">
            <ResponsiveContainer width="100%" height="100%">
              <LineChart data={curveData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                <XAxis dataKey="epoch" tick={{ fontSize: 12, fill: 'var(--muted)' }} tickLine={false} />
                <YAxis
                  domain={[25, 75]}
                  tickFormatter={(v) => `${v}%`}
                  tick={{ fontSize: 11, fill: 'var(--muted)' }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip content={<CustomChartTooltip formatter={(v) => `${v.toFixed(1)}%`} />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                {bestMob && (
                  <ReferenceLine
                    x={`Ep ${bestMob.epoch}`}
                    stroke="#28523a"
                    strokeDasharray="4 4"
                    label={{ value: 'Best MNet', position: 'insideTopRight', fontSize: 10, fill: '#28523a' }}
                  />
                )}
                <Line
                  type="monotone"
                  dataKey="cnnF1"
                  name="CNN Val Macro-F1"
                  stroke="#b8743c"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                  connectNulls={false}
                />
                <Line
                  type="monotone"
                  dataKey="mobF1"
                  name="MobileNetV2 Val Macro-F1"
                  stroke="#28523a"
                  strokeWidth={2.5}
                  dot={{ r: 4 }}
                  connectNulls={false}
                />
              </LineChart>
            </ResponsiveContainer>
          </div>
          <p className="chart-caption">
            Garis putus menandai epoch penyimpanan checkpoint terbaik MobileNetV2. Test set tidak
            pernah dipakai untuk pemilihan epoch.
          </p>
        </Panel>
      </div>

      <Panel>
        <PanelHeader
          eyebrow="KOMPARASI PER KELAS"
          title="Perbandingan F1, Recall, dan Precision per Kelas"
          subtitle="Lihat seberapa jauh MobileNetV2 mengangkat performa pada kelas minoritas (CBB, CBSD, CGM, Healthy)."
          action={
            <div className="segmented-control" role="tablist">
              {(['f1', 'recall', 'precision'] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  className={classMetricMode === m ? 'active' : ''}
                  onClick={() => setClassMetricMode(m)}
                >
                  {m === 'f1' ? 'F1-Score' : m === 'recall' ? 'Recall' : 'Precision'}
                </button>
              ))}
            </div>
          }
        />
        <div className="chart-box-sm">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={classCompareData} margin={{ top: 10, right: 16, left: -12, bottom: 0 }}>
              <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
              <XAxis dataKey="code" tick={{ fontSize: 12, fill: 'var(--ink)', fontWeight: 600 }} tickLine={false} />
              <YAxis
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fontSize: 11, fill: 'var(--muted)' }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<CustomChartTooltip formatter={(v) => `${v.toFixed(1)}%`} />} />
              <Legend wrapperStyle={{ fontSize: 12 }} />
              <Bar dataKey="CNN" name="CNN Baseline" fill="#c08352" radius={[5, 5, 0, 0]} />
              <Bar dataKey="MobileNetV2" name="MobileNetV2" fill="#28523a" radius={[5, 5, 0, 0]} />
            </BarChart>
          </ResponsiveContainer>
        </div>
      </Panel>

      <Panel>
        <PanelHeader
          eyebrow="INSPEKSI MODEL MENDALAM"
          title="Confusion Matrix, Tabel Metrik & Analisis Kesalahan"
          subtitle="Pilih model untuk meninjau pola salah klasifikasi dan rincian support per kelas."
          action={
            <div className="segmented-control" role="tablist">
              <button
                type="button"
                className={selectedModel === 'mobilenet_v2' ? 'active' : ''}
                onClick={() => setSelectedModel('mobilenet_v2')}
              >
                MobileNetV2
              </button>
              <button
                type="button"
                className={selectedModel === 'cnn' ? 'active' : ''}
                onClick={() => setSelectedModel('cnn')}
              >
                CNN Baseline
              </button>
            </div>
          }
        />

        {active.confusion_matrix && active.class_names && (
          <ConfusionMatrixHeatmap
            matrix={active.confusion_matrix}
            classNames={active.class_names}
            title={`Confusion Matrix — ${MODEL_LABELS[selectedModel]}`}
          />
        )}

        <div className="mt-gap">
          <h4 className="section-subhead">Metrik Lengkap per Kelas ({MODEL_LABELS[selectedModel]})</h4>
          <div className="table-scroll">
            <table className="data-table">
              <thead>
                <tr>
                  <th className="left">Kelas</th>
                  <th>Precision</th>
                  <th>Recall</th>
                  <th>F1-Score</th>
                  <th>Support</th>
                </tr>
              </thead>
              <tbody>
                {active.per_class?.map((c, idx) => (
                  <tr key={c.name}>
                    <th className="left">
                      <b>{shortClass(c.name)}</b>
                      <span className="cell-sub">{c.name}</span>
                    </th>
                    <td>{fmtScore(c.precision, showPercent)}</td>
                    <td>{fmtScore(c.recall, showPercent)}</td>
                    <td>
                      <b>{fmtScore(c.f1, showPercent)}</b>
                    </td>
                    <td>{fmtNum(supportList[idx])}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        <div className="mt-gap">
          <h4 className="section-subhead">
            <AlertTriangle size={14} className="inline-icon txt-amber" /> Top-6 Pasangan Paling Sering Tertukar
          </h4>
          <div className="confusion-pairs">
            {topConfusions.map((pair) => (
              <div className="pair-row" key={`${pair.actualCode}-${pair.predictedCode}`}>
                <div className="pair-label">
                  <Badge tone="neutral">{pair.actualCode}</Badge>
                  <span className="pair-arrow">→</span>
                  <Badge tone="amber">{pair.predictedCode}</Badge>
                </div>
                <div className="pair-bar-wrap">
                  <div className="pair-bar">
                    <i style={{ width: `${Math.min(100, pair.rate * 100 * 2.2)}%` }} />
                  </div>
                </div>
                <div className="pair-stats">
                  <b>{pair.count}</b>
                  <small>{fmtPct(pair.rate)} dr {pair.rowTotal}</small>
                </div>
              </div>
            ))}
          </div>
        </div>
      </Panel>

      <Panel>
        <PanelHeader
          eyebrow="SPESIFIKASI & HYPERPARAMETER"
          title="Ringkasan Konfigurasi Run Aktual"
          subtitle="Seluruh parameter dibaca langsung dari artifact training untuk menjamin reproduksibilitas."
        />
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th className="left">Atribut</th>
                <th>CNN Baseline</th>
                <th>MobileNetV2</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <th className="left">Arsitektur</th>
                <td>{MODEL_SPECS.cnn.backbone}</td>
                <td>{MODEL_SPECS.mobilenet_v2.backbone}</td>
              </tr>
              <tr>
                <th className="left">Pretrained Weights</th>
                <td>{MODEL_SPECS.cnn.pretrained}</td>
                <td>{MODEL_SPECS.mobilenet_v2.pretrained}</td>
              </tr>
              <tr>
                <th className="left">Jumlah Parameter</th>
                <td>{fmtNum(cnn.training?.parameter_count)}</td>
                <td>{fmtNum(mob.training?.parameter_count)}</td>
              </tr>
              <tr>
                <th className="left">Optimizer / Learning Rate</th>
                <td>{cnn.training?.optimizer} / {cnn.training?.learning_rate}</td>
                <td>{mob.training?.optimizer} / {mob.training?.learning_rate}</td>
              </tr>
              <tr>
                <th className="left">Batch Size / Image Size</th>
                <td>{cnn.training?.batch_size} / {cnn.training?.image_size}×{cnn.training?.image_size}</td>
                <td>{mob.training?.batch_size} / {mob.training?.image_size}×{mob.training?.image_size}</td>
              </tr>
              <tr>
                <th className="left">Loss Function</th>
                <td>Class-weighted Cross Entropy</td>
                <td>Class-weighted Cross Entropy</td>
              </tr>
              <tr>
                <th className="left">Early Stopping / Seed</th>
                <td>{cnn.training?.epochs_completed} epoch (best Ep {bestCnn?.epoch}) · Seed {cnn.training?.seed}</td>
                <td>{mob.training?.epochs_completed} epoch (best Ep {bestMob?.epoch}) · Seed {mob.training?.seed}</td>
              </tr>
              <tr>
                <th className="left">Layer Target Grad-CAM</th>
                <td><code>{MODEL_SPECS.cnn.gradcamLayer}</code></td>
                <td><code>{MODEL_SPECS.mobilenet_v2.gradcamLayer}</code></td>
              </tr>
            </tbody>
          </table>
        </div>
      </Panel>

      <Notice title="Catatan Metodologi Evaluasi">
        Dataset memiliki ketimpangan kelas tinggi (CMD 61,5%). Majority-class baseline yang selalu
        memilih CMD meraih accuracy 61,5%, weighted-F1 46,8%, tetapi macro-F1 hanya 15,2%. Nilai
        macro-F1 dan recall per kelas lebih representatif untuk menilai kemampuan deteksi penyakit
        minoritas.
      </Notice>
    </div>
  )
}
