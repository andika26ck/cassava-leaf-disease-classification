import type { ModelMetrics } from '../types'

export const CLASS_SHORT: Record<string, string> = {
  'Cassava Bacterial Blight (CBB)': 'CBB',
  'Cassava Brown Streak Disease (CBSD)': 'CBSD',
  'Cassava Green Mottle (CGM)': 'CGM',
  'Cassava Mosaic Disease (CMD)': 'CMD',
  Healthy: 'Healthy',
}

export const MODEL_LABELS: Record<string, string> = {
  cnn: 'CNN Baseline',
  mobilenet_v2: 'MobileNetV2',
  baseline: 'Majority Baseline',
}

export function shortClass(name: string): string {
  return CLASS_SHORT[name] || name
}

export function fmtPct(value: number | undefined | null, digits = 1): string {
  if (value === undefined || value === null || Number.isNaN(value)) return '—'
  return `${(value * 100).toFixed(digits)}%`
}

export function fmtScore(value: number | undefined | null, showPercent = true, digits = 1): string {
  if (value === undefined || value === null || Number.isNaN(value)) return '—'
  return showPercent ? `${(value * 100).toFixed(digits)}%` : value.toFixed(Math.max(3, digits + 1))
}

export function fmtNum(value: number | undefined | null): string {
  if (value === undefined || value === null || Number.isNaN(value)) return '—'
  return value.toLocaleString('id-ID')
}

export function fmtDateID(iso?: string | null): string {
  if (!iso) return '—'
  const date = new Date(iso)
  if (Number.isNaN(date.getTime())) return iso
  return date.toLocaleString('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    timeZoneName: 'short',
  })
}

export function fmtDuration(seconds?: number | null): string {
  if (!seconds || Number.isNaN(seconds)) return '—'
  const mins = Math.floor(seconds / 60)
  const secs = Math.round(seconds % 60)
  return `${mins}m ${secs}d`
}

export function downloadFile(filename: string, contents: string, mime = 'text/csv;charset=utf-8') {
  const url = URL.createObjectURL(new Blob([contents], { type: mime }))
  const a = document.createElement('a')
  a.href = url
  a.download = filename
  document.body.appendChild(a)
  a.click()
  a.remove()
  setTimeout(() => URL.revokeObjectURL(url), 1000)
}

export function getRowSupport(metrics?: ModelMetrics): number[] {
  if (!metrics?.confusion_matrix) return []
  return metrics.confusion_matrix.map((row) => row.reduce((sum, v) => sum + v, 0))
}

export type ConfusedPair = {
  actual: string
  actualCode: string
  predicted: string
  predictedCode: string
  count: number
  rowTotal: number
  rate: number
}

export function getTopConfusions(metrics?: ModelMetrics, limit = 6): ConfusedPair[] {
  if (!metrics?.confusion_matrix || !metrics?.class_names) return []
  const names = metrics.class_names
  const pairs: ConfusedPair[] = []
  metrics.confusion_matrix.forEach((row, i) => {
    const rowTotal = row.reduce((a, b) => a + b, 0)
    row.forEach((count, j) => {
      if (i !== j && count > 0) {
        pairs.push({
          actual: names[i],
          actualCode: shortClass(names[i]),
          predicted: names[j],
          predictedCode: shortClass(names[j]),
          count,
          rowTotal,
          rate: rowTotal > 0 ? count / rowTotal : 0,
        })
      }
    })
  })
  return pairs.sort((a, b) => b.count - a.count).slice(0, limit)
}

export function getBestEpoch(metrics?: ModelMetrics) {
  const curves = metrics?.training?.curves
  if (!curves?.length) return null
  return curves.reduce((best, curr) => (curr.val_macro_f1 > best.val_macro_f1 ? curr : best), curves[0])
}
