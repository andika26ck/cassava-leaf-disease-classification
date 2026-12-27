import type { ReactNode } from 'react'
import { AlertTriangle, Info, TrendingUp, TrendingDown } from 'lucide-react'

export function Panel({
  children,
  className = '',
  id,
}: {
  children: ReactNode
  className?: string
  id?: string
}) {
  return (
    <section id={id} className={`panel ${className}`}>
      {children}
    </section>
  )
}

export function PanelHeader({
  eyebrow,
  title,
  subtitle,
  action,
}: {
  eyebrow?: string
  title: string
  subtitle?: string
  action?: ReactNode
}) {
  return (
    <div className="panel-head">
      <div>
        {eyebrow && <p className="eyebrow">{eyebrow}</p>}
        <h2>{title}</h2>
        {subtitle && <p className="subcopy">{subtitle}</p>}
      </div>
      {action && <div className="panel-action">{action}</div>}
    </div>
  )
}

export function StatCard({
  label,
  value,
  meta,
  delta,
  deltaPositive,
  icon,
  accent,
}: {
  label: string
  value: string
  meta?: string
  delta?: string
  deltaPositive?: boolean
  icon?: ReactNode
  accent?: 'green' | 'amber' | 'neutral'
}) {
  return (
    <article className={`stat-card ${accent ? `stat-accent-${accent}` : ''}`}>
      <div className="stat-top">
        <span className="stat-label">{label}</span>
        {icon && <span className="stat-icon">{icon}</span>}
      </div>
      <div className="stat-value-row">
        <strong className="stat-value">{value}</strong>
        {delta && (
          <span className={`delta-pill ${deltaPositive ? 'pos' : 'neg'}`}>
            {deltaPositive ? <TrendingUp size={12} /> : <TrendingDown size={12} />}
            {delta}
          </span>
        )}
      </div>
      {meta && (
        <div className="stat-foot">
          <small>{meta}</small>
        </div>
      )}
    </article>
  )
}

export function Notice({
  title,
  children,
  tone = 'amber',
}: {
  title: string
  children: ReactNode
  tone?: 'amber' | 'green' | 'neutral'
}) {
  const Icon = tone === 'green' ? Info : AlertTriangle
  return (
    <div className={`notice notice-${tone}`} role="note">
      <Icon size={16} className="notice-icon" aria-hidden="true" />
      <div>
        <b>{title}</b>
        <p>{children}</p>
      </div>
    </div>
  )
}

export function Badge({
  children,
  tone = 'neutral',
}: {
  children: ReactNode
  tone?: 'green' | 'amber' | 'red' | 'neutral' | 'sage'
}) {
  return <span className={`badge badge-${tone}`}>{children}</span>
}

export function EmptyState({
  icon,
  title,
  description,
  action,
}: {
  icon?: ReactNode
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <div className="empty-state">
      {icon && <div className="empty-icon">{icon}</div>}
      <h3>{title}</h3>
      <p>{description}</p>
      {action && <div className="empty-action">{action}</div>}
    </div>
  )
}

export function CustomChartTooltip({
  active,
  payload,
  label,
  formatter,
}: {
  active?: boolean
  payload?: Array<{ name?: string; value?: number; color?: string; dataKey?: string }>
  label?: string | number
  formatter?: (val: number, name: string) => string
}) {
  if (!active || !payload?.length) return null
  return (
    <div className="chart-tooltip">
      {label !== undefined && label !== '' && <div className="tooltip-title">{label}</div>}
      <div className="tooltip-rows">
        {payload.map((entry, idx) => {
          const val = Number(entry.value ?? 0)
          const name = String(entry.name || entry.dataKey || '')
          return (
            <div className="tooltip-row" key={`${name}-${idx}`}>
              <span className="tooltip-dot" style={{ background: entry.color || 'var(--green)' }} />
              <span className="tooltip-name">{name}</span>
              <b className="tooltip-val">{formatter ? formatter(val, name) : val.toFixed(3)}</b>
            </div>
          )
        })}
      </div>
    </div>
  )
}
