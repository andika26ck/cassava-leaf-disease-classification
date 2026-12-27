import { Copy, Check } from 'lucide-react'
import { useState } from 'react'
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import type { PredictionResult } from '../types'
import { MODEL_LABELS, fmtScore, shortClass } from '../utils/format'
import { GradCamViewer } from './GradCamViewer'
import { Badge, CustomChartTooltip } from './UiPrimitives'

type Props = {
  result: PredictionResult
  preview: string
  showPercent: boolean
  defaultCamMode: 'overlay' | 'side-by-side' | 'split'
  onCopy: () => void
}

export function ResultCard({ result, preview, showPercent, defaultCamMode, onCopy }: Props) {
  const [copied, setCopied] = useState(false)
  const sortedProbs = [...result.probabilities].sort((a, b) => b.probability - a.probability)
  const chartData = sortedProbs.map((p) => ({
    code: shortClass(p.name),
    name: p.name,
    value: Number((p.probability * 100).toFixed(2)),
    isTop: p.name === result.predicted_class.name,
  }))
  const isHealthy = result.predicted_class.name === 'Healthy'
  const secondBest = sortedProbs[1]
  const margin = secondBest ? result.confidence - secondBest.probability : result.confidence

  function handleCopy() {
    onCopy()
    setCopied(true)
    setTimeout(() => setCopied(false), 1800)
  }

  return (
    <article className="result-card">
      <div className="result-card-head">
        <div className="result-model-id">
          <span className="model-index">{result.model === 'cnn' ? 'A' : 'B'}</span>
          <div>
            <b>{MODEL_LABELS[result.model] || result.model}</b>
            <small>{result.model === 'cnn' ? 'Trained from scratch' : 'Transfer learning · ImageNet'}</small>
          </div>
        </div>
        <button type="button" className="ghost-btn" onClick={handleCopy}>
          {copied ? <Check size={14} /> : <Copy size={14} />}
          {copied ? 'Disalin' : 'Salin'}
        </button>
      </div>

      <div className="prediction-hero">
        <div>
          <p className="eyebrow">PREDIKSI UTAMA</p>
          <h3>{result.predicted_class.name}</h3>
          <div className="prediction-badges">
            <Badge tone={isHealthy ? 'green' : 'amber'}>
              {isHealthy ? 'Daun Sehat' : 'Indikasi Penyakit'}
            </Badge>
            <Badge tone="sage">
              Margin vs #2: +{fmtScore(margin, showPercent)}
            </Badge>
          </div>
        </div>
        <div className="confidence-ring">
          <span>SKOR</span>
          <strong>{fmtScore(result.confidence, showPercent)}</strong>
        </div>
      </div>

      <div className="prob-chart-wrap">
        <div className="subhead-row">
          <h4>Distribusi Probabilitas 5 Kelas</h4>
          <span>Softmax output</span>
        </div>
        <div className="mini-bar-chart">
          <ResponsiveContainer width="100%" height={188}>
            <BarChart data={chartData} layout="vertical" margin={{ top: 4, right: 20, left: 6, bottom: 4 }}>
              <XAxis
                type="number"
                domain={[0, 100]}
                tickFormatter={(v) => `${v}%`}
                tick={{ fontSize: 11, fill: 'var(--muted)' }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="code"
                width={54}
                tick={{ fontSize: 11, fill: 'var(--ink)', fontWeight: 600 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: 'var(--wash)', opacity: 0.6 }}
                content={
                  <CustomChartTooltip
                    formatter={(val) => `${val.toFixed(1)}%`}
                  />
                }
              />
              <Bar dataKey="value" name="Probabilitas" radius={[0, 6, 6, 0]} barSize={20}>
                {chartData.map((entry) => (
                  <Cell
                    key={entry.code}
                    fill={entry.isTop ? 'var(--green)' : 'var(--chart-muted)'}
                  />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>

        <div className="prob-list-compact">
          {sortedProbs.map((p) => {
            const top = p.name === result.predicted_class.name
            return (
              <div className={`prob-chip ${top ? 'top' : ''}`} key={p.name}>
                <span>{p.name}</span>
                <b>{fmtScore(p.probability, showPercent)}</b>
              </div>
            )
          })}
        </div>
      </div>

      {result.gradcam.available && result.gradcam.overlay_data_url && (
        <div className="cam-block">
          <div className="subhead-row">
            <h4>Visualisasi Aktivasi Grad-CAM</h4>
            <span>{result.model === 'cnn' ? 'features[-3]' : 'features[-1]'}</span>
          </div>
          <GradCamViewer
            origSrc={preview}
            overlaySrc={result.gradcam.overlay_data_url}
            altOrig="Gambar daun yang dianalisis"
            defaultMode={defaultCamMode}
          />
        </div>
      )}
    </article>
  )
}
