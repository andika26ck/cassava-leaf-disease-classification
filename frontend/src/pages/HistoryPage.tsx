import { useMemo, useState } from 'react'
import { Download, History, ScanLine, Search, Trash2 } from 'lucide-react'
import { Bar, BarChart, Cell, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { CLASS_INFO } from '../data/projectData'
import type { HistoryItem, PageId } from '../types'
import { MODEL_LABELS, fmtDateID, fmtPct, fmtScore, shortClass } from '../utils/format'
import { Badge, CustomChartTooltip, EmptyState, Panel, PanelHeader, StatCard } from '../components/UiPrimitives'

type Props = {
  history: HistoryItem[]
  showPercent: boolean
  onDelete: (id: string) => void
  onClearAll: () => void
  onExportCsv: () => void
  onNavigate: (page: PageId) => void
}

export function HistoryPage({
  history,
  showPercent,
  onDelete,
  onClearAll,
  onExportCsv,
  onNavigate,
}: Props) {
  const [query, setQuery] = useState('')
  const [filterMode, setFilterMode] = useState<'all' | 'single' | 'compare'>('all')
  const [filterClass, setFilterClass] = useState<string>('all')

  const filtered = useMemo(() => {
    return history.filter((item) => {
      if (filterMode !== 'all' && item.mode !== filterMode) return false
      if (
        filterClass !== 'all' &&
        !item.results.some((r) => shortClass(r.predicted_class.name) === filterClass)
      ) {
        return false
      }
      if (query.trim()) {
        const hay = `${item.filename} ${item.results.map((r) => r.predicted_class.name).join(' ')}`.toLowerCase()
        if (!hay.includes(query.toLowerCase())) return false
      }
      return true
    })
  }, [history, query, filterMode, filterClass])

  const stats = useMemo(() => {
    const compareItems = history.filter((h) => h.mode === 'compare' && h.results.length === 2)
    const agreed = compareItems.filter(
      (h) => h.results[0].predicted_class.name === h.results[1].predicted_class.name,
    ).length
    const classCounts: Record<string, number> = {}
    history.forEach((h) => {
      const primary = h.results.find((r) => r.model === 'mobilenet_v2') || h.results[0]
      if (primary) {
        const code = shortClass(primary.predicted_class.name)
        classCounts[code] = (classCounts[code] || 0) + 1
      }
    })
    const chartData = CLASS_INFO.map((c) => ({
      code: c.code,
      count: classCounts[c.code] || 0,
      color: c.color,
    }))
    return {
      total: history.length,
      compareCount: compareItems.length,
      agreementRate: compareItems.length ? agreed / compareItems.length : null,
      chartData,
    }
  }, [history])

  return (
    <div className="page-stack">
      <section className="stat-grid">
        <StatCard label="TOTAL ANALISIS LOKAL" value={String(stats.total)} meta="Kapasitas maks. 50 entri" />
        <StatCard
          label="SESI PERBANDINGAN"
          value={String(stats.compareCount)}
          meta="CNN vs MobileNetV2"
        />
        <StatCard
          label="TINGKAT KESEPAKATAN"
          value={stats.agreementRate !== null ? fmtPct(stats.agreementRate) : '—'}
          meta="Pada mode bandingkan"
          accent={stats.agreementRate !== null ? 'green' : 'neutral'}
        />
        <StatCard
          label="HASIL FILTER"
          value={String(filtered.length)}
          meta={`dari ${stats.total} entri tersimpan`}
        />
      </section>

      {history.length > 0 && (
        <Panel>
          <PanelHeader
            eyebrow="DISTRIBUSI PREDIKSI LOKAL"
            title="Frekuensi Kelas Hasil Analisis Anda"
            subtitle="Menggunakan hasil MobileNetV2 (atau model tunggal jika mode single)."
          />
          <div className="chart-box-xs">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={stats.chartData} margin={{ top: 6, right: 12, left: -18, bottom: 0 }}>
                <XAxis dataKey="code" tick={{ fontSize: 12, fill: 'var(--ink)' }} tickLine={false} />
                <YAxis allowDecimals={false} tick={{ fontSize: 11, fill: 'var(--muted)' }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomChartTooltip formatter={(v) => `${v} analisis`} />} />
                <Bar dataKey="count" name="Jumlah" radius={[5, 5, 0, 0]} barSize={38}>
                  {stats.chartData.map((d) => (
                    <Cell key={d.code} fill={d.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        </Panel>
      )}

      <Panel>
        <PanelHeader
          eyebrow="PENYIMPANAN BROWSER"
          title="Riwayat Prediksi"
          subtitle="Tersimpan di localStorage browser ini saja; file gambar tidak dikirim ke penyimpanan riwayat."
          action={
            <div className="btn-row-inline">
              <button
                type="button"
                className="button secondary btn-sm"
                onClick={onExportCsv}
                disabled={!history.length}
              >
                <Download size={14} /> Ekspor CSV
              </button>
              {history.length > 0 && (
                <button type="button" className="button danger-outline btn-sm" onClick={onClearAll}>
                  <Trash2 size={14} /> Hapus Semua
                </button>
              )}
            </div>
          }
        />

        {history.length > 0 && (
          <div className="history-filters">
            <div className="search-wrap">
              <Search size={15} />
              <input
                type="text"
                className="search-input"
                placeholder="Cari nama file atau kelas prediksi…"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
              />
            </div>
            <select
              className="select-input compact"
              value={filterMode}
              onChange={(e) => setFilterMode(e.target.value as 'all' | 'single' | 'compare')}
              aria-label="Filter mode analisis"
            >
              <option value="all">Semua Mode</option>
              <option value="single">Satu Model</option>
              <option value="compare">Perbandingan</option>
            </select>
            <select
              className="select-input compact"
              value={filterClass}
              onChange={(e) => setFilterClass(e.target.value)}
              aria-label="Filter kelas prediksi"
            >
              <option value="all">Semua Kelas</option>
              {CLASS_INFO.map((c) => (
                <option key={c.code} value={c.code}>
                  {c.code}
                </option>
              ))}
            </select>
          </div>
        )}

        {filtered.length > 0 ? (
          <div className="history-list">
            {filtered.map((item) => (
              <article className="history-item" key={item.id}>
                <div className="history-date">
                  <b>{fmtDateID(item.date)}</b>
                  <Badge tone={item.mode === 'compare' ? 'green' : 'sage'}>
                    {item.mode === 'compare' ? 'Compare' : 'Single'}
                  </Badge>
                </div>
                <div className="history-main">
                  <b title={item.filename}>{item.filename}</b>
                  <small>{item.source === 'sample' ? 'Sampel test split' : 'Unggahan pengguna'}</small>
                </div>
                <div className="history-results">
                  {item.results.map((r) => (
                    <div key={r.model} className="history-res-pill">
                      <span>{MODEL_LABELS[r.model] || r.model}:</span>
                      <b>{shortClass(r.predicted_class.name)}</b>
                      <small>{fmtScore(r.confidence, showPercent)}</small>
                    </div>
                  ))}
                </div>
                <button
                  type="button"
                  className="icon-button danger"
                  title="Hapus entri"
                  aria-label={`Hapus ${item.filename}`}
                  onClick={() => onDelete(item.id)}
                >
                  <Trash2 size={14} />
                </button>
              </article>
            ))}
          </div>
        ) : (
          <EmptyState
            icon={<History size={28} />}
            title={history.length ? 'Tidak ada hasil yang cocok' : 'Belum ada riwayat analisis'}
            description={
              history.length
                ? 'Ubah kata kunci pencarian atau reset filter mode/kelas.'
                : 'Setiap prediksi yang Anda jalankan di halaman Analisis akan otomatis tercatat di sini.'
            }
            action={
              history.length ? (
                <button
                  type="button"
                  className="button secondary"
                  onClick={() => {
                    setQuery('')
                    setFilterMode('all')
                    setFilterClass('all')
                  }}
                >
                  Reset Filter
                </button>
              ) : (
                <button type="button" className="button primary" onClick={() => onNavigate('analysis')}>
                  <ScanLine size={15} /> Mulai Analisis Pertama
                </button>
              )
            }
          />
        )}
      </Panel>
    </div>
  )
}
