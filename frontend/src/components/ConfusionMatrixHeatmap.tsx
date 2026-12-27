import { useState } from 'react'
import { shortClass, fmtPct } from '../utils/format'

type Props = {
  matrix: number[][]
  classNames: string[]
  title?: string
}

export function ConfusionMatrixHeatmap({ matrix, classNames, title }: Props) {
  const [mode, setMode] = useState<'count' | 'percent'>('count')
  const [hovered, setHovered] = useState<{ i: number; j: number } | null>(null)

  const rowTotals = matrix.map((row) => row.reduce((sum, v) => sum + v, 0))
  const totalSamples = rowTotals.reduce((a, b) => a + b, 0)
  const correctTotal = matrix.reduce((sum, row, i) => sum + (row[i] ?? 0), 0)

  const activeCell = hovered
    ? {
        actual: classNames[hovered.i],
        predicted: classNames[hovered.j],
        count: matrix[hovered.i][hovered.j],
        rowTotal: rowTotals[hovered.i],
        isDiag: hovered.i === hovered.j,
      }
    : null

  return (
    <div className="cm-wrapper">
      <div className="cm-toolbar">
        <div>
          {title && <h4 className="cm-title">{title}</h4>}
          <p className="cm-sub">
            Baris = aktual · Kolom = prediksi · Benar: <b>{correctTotal.toLocaleString('id-ID')}</b> /{' '}
            {totalSamples.toLocaleString('id-ID')} ({fmtPct(totalSamples ? correctTotal / totalSamples : 0)})
          </p>
        </div>
        <div className="segmented-control" role="tablist" aria-label="Mode tampilan confusion matrix">
          <button
            type="button"
            className={mode === 'count' ? 'active' : ''}
            onClick={() => setMode('count')}
          >
            Jumlah
          </button>
          <button
            type="button"
            className={mode === 'percent' ? 'active' : ''}
            onClick={() => setMode('percent')}
          >
            % Baris
          </button>
        </div>
      </div>

      <div className="cm-grid-scroll">
        <table className="cm-table">
          <thead>
            <tr>
              <th className="cm-corner">Aktual ↓ / Pred →</th>
              {classNames.map((name) => (
                <th key={name} title={name}>
                  {shortClass(name)}
                </th>
              ))}
              <th className="cm-total-col">Total</th>
            </tr>
          </thead>
          <tbody>
            {matrix.map((row, i) => {
              const rowTotal = rowTotals[i] || 1
              return (
                <tr key={classNames[i]}>
                  <th title={classNames[i]}>
                    <span className="cm-row-code">{shortClass(classNames[i])}</span>
                  </th>
                  {row.map((val, j) => {
                    const ratio = val / rowTotal
                    const isDiag = i === j
                    const isSelected = hovered?.i === i && hovered?.j === j
                    const alpha = isDiag
                      ? 0.16 + ratio * 0.68
                      : val > 0
                        ? 0.08 + ratio * 0.56
                        : 0
                    const bg = isDiag
                      ? `rgba(43, 110, 68, ${alpha.toFixed(3)})`
                      : val > 0
                        ? `rgba(184, 116, 60, ${alpha.toFixed(3)})`
                        : 'transparent'
                    const highContrast = isDiag ? ratio > 0.55 : ratio > 0.35
                    return (
                      <td
                        key={`${i}-${j}`}
                        className={`cm-cell ${isDiag ? 'diag' : 'off'} ${isSelected ? 'selected' : ''}`}
                        style={{
                          background: bg,
                          color: highContrast ? '#ffffff' : 'var(--ink)',
                        }}
                        onMouseEnter={() => setHovered({ i, j })}
                        onMouseLeave={() => setHovered(null)}
                        onFocus={() => setHovered({ i, j })}
                        tabIndex={0}
                        aria-label={`Aktual ${shortClass(classNames[i])}, Prediksi ${shortClass(classNames[j])}: ${val} citra (${fmtPct(ratio)})`}
                      >
                        <span className="cm-val">
                          {mode === 'count' ? val.toLocaleString('id-ID') : `${(ratio * 100).toFixed(1)}%`}
                        </span>
                        <span className="cm-mini">
                          {mode === 'count' ? `${(ratio * 100).toFixed(0)}%` : `n=${val}`}
                        </span>
                      </td>
                    )
                  })}
                  <td className="cm-total-col">{rowTotal.toLocaleString('id-ID')}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>

      <div className="cm-footer">
        <div className="cm-legend-items">
          <span>
            <i className="swatch diag" /> Prediksi benar (diagonal)
          </span>
          <span>
            <i className="swatch off" /> Salah klasifikasi
          </span>
        </div>
        <div className="cm-readout" aria-live="polite">
          {activeCell ? (
            <>
              <b>{shortClass(activeCell.actual)}</b> → <b>{shortClass(activeCell.predicted)}</b>:{' '}
              {activeCell.count.toLocaleString('id-ID')} dari {activeCell.rowTotal.toLocaleString('id-ID')} (
              {fmtPct(activeCell.count / activeCell.rowTotal)}) ·{' '}
              <span className={activeCell.isDiag ? 'txt-green' : 'txt-amber'}>
                {activeCell.isDiag ? 'Benar' : 'Tertukar'}
              </span>
            </>
          ) : (
            <span>Arahkan kursor ke sel untuk melihat detail klasifikasi.</span>
          )}
        </div>
      </div>
    </div>
  )
}
