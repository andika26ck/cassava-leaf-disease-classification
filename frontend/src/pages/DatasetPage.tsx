import { CheckCircle2, ExternalLink, ShieldCheck } from 'lucide-react'
import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts'
import { CLASS_INFO, DATASET_INFO, MODEL_SPECS, PIPELINE_STEPS } from '../data/projectData'
import { fmtNum, fmtPct } from '../utils/format'
import { Badge, CustomChartTooltip, Notice, Panel, PanelHeader, StatCard } from '../components/UiPrimitives'

export function DatasetPage() {
  const splitChartData = CLASS_INFO.map((c) => ({
    code: c.code,
    Train: c.train,
    Validation: c.validation,
    Test: c.test,
    total: c.count,
  }))

  const minCount = Math.min(...CLASS_INFO.map((c) => c.count))
  const maxCount = Math.max(...CLASS_INFO.map((c) => c.count))
  const imbalanceRatio = (maxCount / minCount).toFixed(1)

  return (
    <div className="page-stack">
      <section className="stat-grid">
        <StatCard
          label="TOTAL CITRA BERLABEL"
          value={fmtNum(DATASET_INFO.totalImages)}
          meta="5 kelas penyakit & sehat"
          icon={<ShieldCheck size={16} />}
        />
        <StatCard
          label="RASIO KETIMPANGAN"
          value={`${imbalanceRatio}×`}
          meta="CMD (13.158) vs CBB (1.087)"
          accent="amber"
        />
        <StatCard
          label="SPLIT STRATIFIED"
          value="70 / 15 / 15"
          meta={`Seed ${DATASET_INFO.seed} · dipakai identik`}
        />
        <StatCard
          label="AUDIT INTEGRITAS"
          value="100% Valid"
          meta="0 missing · 0 corrupt · 0 duplikat"
          icon={<CheckCircle2 size={16} />}
          accent="green"
        />
      </section>

      <div className="grid-2-uneven">
        <Panel>
          <PanelHeader
            eyebrow="DISTRIBUSI SPLIT"
            title="Jumlah Citra per Kelas & Split"
            subtitle="Pembagian stratified menjaga proporsi kelas identik pada Train (14.977), Validation (3.210), dan Test (3.210)."
          />
          <div className="chart-box-md">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={splitChartData} margin={{ top: 10, right: 14, left: -6, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="var(--line)" vertical={false} />
                <XAxis dataKey="code" tick={{ fontSize: 12, fill: 'var(--ink)', fontWeight: 600 }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomChartTooltip formatter={(v) => `${v.toLocaleString('id-ID')} citra`} />} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar dataKey="Train" stackId="a" fill="#28523a" />
                <Bar dataKey="Validation" stackId="a" fill="#7aa082" />
                <Bar dataKey="Test" stackId="a" fill="#c99a63" radius={[5, 5, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>

        <Panel>
          <PanelHeader
            eyebrow="RINGKASAN SPLIT"
            title="Komposisi & Sumber Data"
            subtitle="Dataset resmi kompetisi Kaggle Cassava Leaf Disease."
          />
          <div className="split-bar-lg">
            <i style={{ width: '70%' }} title="Train 70%" />
            <i style={{ width: '15%' }} title="Validation 15%" />
            <i style={{ width: '15%' }} title="Test 15%" />
          </div>
          <div className="split-kpi-row">
            <div>
              <span className="dot" style={{ background: '#28523a' }} />
              <b>Train (70%)</b>
              <small>{fmtNum(DATASET_INFO.splits.train)}</small>
            </div>
            <div>
              <span className="dot" style={{ background: '#7aa082' }} />
              <b>Val (15%)</b>
              <small>{fmtNum(DATASET_INFO.splits.validation)}</small>
            </div>
            <div>
              <span className="dot" style={{ background: '#c99a63' }} />
              <b>Test (15%)</b>
              <small>{fmtNum(DATASET_INFO.splits.test)}</small>
            </div>
          </div>

          <div className="class-share-list">
            {CLASS_INFO.map((c) => (
              <div className="class-share-row" key={c.code}>
                <span className="cs-code" style={{ background: c.color }}>
                  {c.code}
                </span>
                <div className="cs-track-wrap">
                  <div className="cs-label">
                    <b>{c.indonesianName}</b>
                    <span>
                      {fmtNum(c.count)} ({fmtPct(c.count / DATASET_INFO.totalImages)})
                    </span>
                  </div>
                  <div className="cs-track">
                    <i
                      style={{
                        width: `${(c.count / DATASET_INFO.totalImages) * 100}%`,
                        background: c.color,
                      }}
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <a
            className="source-link"
            href={DATASET_INFO.sourceUrl}
            target="_blank"
            rel="noreferrer"
          >
            Buka Sumber Dataset Kaggle <ExternalLink size={13} />
          </a>
        </Panel>
      </div>

      <Panel>
        <PanelHeader
            eyebrow="CONTOH CITRA DATASET"
            title="Contoh gambar per kelas"
            subtitle="Sampel citra berlabel dari test split. Nama kelas mengikuti label dataset proyek."
        />
        <div className="disease-cards-grid">
          {CLASS_INFO.map((c) => (
            <article className="disease-card" key={c.code}>
              <div className="disease-img">
                <img src={c.sampleSrc} alt={`Contoh daun ${c.name}`} />
                <span className="disease-code-pill" style={{ background: c.color }}>
                  ID {c.id} · {c.code}
                </span>
              </div>
              <div className="disease-body">
                <h3>{c.indonesianName}</h3>
                <p className="disease-en">{c.name}</p>
                <div className="disease-meta">
                  <Badge tone={c.isHealthy ? 'green' : 'sage'}>
                    {fmtNum(c.count)} citra · {fmtPct(c.count / DATASET_INFO.totalImages)}
                  </Badge>
                </div>
              </div>
            </article>
          ))}
        </div>
      </Panel>

      <Panel>
        <PanelHeader
          eyebrow="ALUR EKSPERIMEN"
          title="Pipeline End-to-End Proyek"
          subtitle="Protokol reproduksibel yang diimplementasikan di backend/ml.py."
        />
        <div className="pipeline-grid">
          {PIPELINE_STEPS.map((s) => (
            <article className="pipeline-step" key={s.step}>
              <span className="pipeline-num">{s.step}</span>
              <h3>{s.title}</h3>
              <p>{s.detail}</p>
            </article>
          ))}
        </div>
      </Panel>

      <div className="grid-2">
        <Panel>
          <PanelHeader
            eyebrow="MODEL A · FROM SCRATCH"
            title={MODEL_SPECS.cnn.name}
            action={<Badge tone="sage">{fmtNum(MODEL_SPECS.cnn.params)} params</Badge>}
          />
          <ul className="spec-list">
            <li><b>Backbone:</b> {MODEL_SPECS.cnn.backbone}</li>
            <li><b>Kanal:</b> {MODEL_SPECS.cnn.channels}</li>
            <li><b>Pooling:</b> {MODEL_SPECS.cnn.pooling}</li>
            <li><b>Head:</b> {MODEL_SPECS.cnn.head}</li>
            <li><b>Layer Grad-CAM:</b> <code>{MODEL_SPECS.cnn.gradcamLayer}</code></li>
            <li><b>Konfigurasi:</b> Batch {MODEL_SPECS.cnn.batchSize}, LR {MODEL_SPECS.cnn.lr}, {MODEL_SPECS.cnn.epochs}</li>
          </ul>
        </Panel>
        <Panel>
          <PanelHeader
            eyebrow="MODEL B · TRANSFER LEARNING"
            title={MODEL_SPECS.mobilenet_v2.name}
            action={<Badge tone="green">{fmtNum(MODEL_SPECS.mobilenet_v2.params)} params</Badge>}
          />
          <ul className="spec-list">
            <li><b>Backbone:</b> {MODEL_SPECS.mobilenet_v2.backbone}</li>
            <li><b>Bobot:</b> {MODEL_SPECS.mobilenet_v2.pretrained}</li>
            <li><b>Pooling:</b> {MODEL_SPECS.mobilenet_v2.pooling}</li>
            <li><b>Head:</b> {MODEL_SPECS.mobilenet_v2.head}</li>
            <li><b>Layer Grad-CAM:</b> <code>{MODEL_SPECS.mobilenet_v2.gradcamLayer}</code></li>
            <li><b>Konfigurasi:</b> Batch {MODEL_SPECS.mobilenet_v2.batchSize}, LR {MODEL_SPECS.mobilenet_v2.lr}, {MODEL_SPECS.mobilenet_v2.epochs}</li>
          </ul>
        </Panel>
      </div>

      <Notice title="Keterbatasan Data & Metodologi">
        Pembagian random stratified tidak memakai group split berbasis kedekatan visual (perceptual
        hash); audit SHA-256 hanya memastikan tidak ada file byte-identik yang terduplikasi. Selain
        itu, dataset berasal dari kompetisi Kaggle dan performa lapangan dengan pencahayaan atau
        kamera berbeda dapat menurun.
      </Notice>
    </div>
  )
}
