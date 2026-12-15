import type { CSSProperties } from 'react'
import { toLocalDate } from '@/lib/dateUtils'

export const thStyle: CSSProperties = {
  textAlign: 'left', fontSize: 11, fontWeight: 600, letterSpacing: '.04em', textTransform: 'uppercase',
  color: 'var(--ws-text-secondary)', padding: '8px 10px', whiteSpace: 'nowrap',
  borderBottom: '1px solid var(--ws-border)', position: 'sticky', top: 0, background: 'var(--ws-surface)',
}
export const tdStyle: CSSProperties = {
  fontSize: 13, color: 'var(--ws-text-primary)', padding: '8px 10px', whiteSpace: 'nowrap',
  borderTop: '1px solid var(--ws-border)', fontVariantNumeric: 'tabular-nums',
}
export const linkStyle: CSSProperties = { color: 'var(--brand-accent)', textDecoration: 'none', fontWeight: 500 }
export const inputStyle: CSSProperties = {
  height: 34, padding: '0 10px', borderRadius: 10, border: '1px solid var(--ws-border)',
  background: 'var(--ws-surface)', color: 'var(--ws-text-primary)', fontSize: 13,
}

const reais = new Intl.NumberFormat('pt-BR', { style: 'currency', currency: 'BRL', maximumFractionDigits: 0 })
const inteiro = new Intl.NumberFormat('pt-BR')

export const fmtReais = (v: number | null | undefined) => (v === null || v === undefined ? '—' : reais.format(v))
export const fmtInt = (v: number) => inteiro.format(v)
export function fmtData(v: string | null | undefined): string {
  const d = toLocalDate(v ?? null)
  return d ? `${d.slice(8, 10)}/${d.slice(5, 7)}/${d.slice(0, 4)}` : '—'
}
export function fmtHora(v: string | null | undefined): string | null {
  if (!v) return null
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? null
    : d.toLocaleString('pt-BR', { timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', hour: '2-digit', minute: '2-digit' })
}

/** Um tom só (cor da marca), do claro ao escuro, para etapas em ordem. */
export function corOrdinal(indice: number, total: number): string {
  const pct = total <= 1 ? 85 : Math.round(35 + (indice / (total - 1)) * 60)
  return `color-mix(in srgb, var(--brand-accent) ${pct}%, var(--ws-surface))`
}


const dataHora = new Intl.DateTimeFormat('pt-BR', {
  timeZone: 'America/Sao_Paulo', day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit',
})
/** "16/12/2026 10:15" em Brasília. */
export function fmtDataHora(v: string | null | undefined): string {
  if (!v) return '—'
  const d = new Date(v)
  return Number.isNaN(d.getTime()) ? '—' : dataHora.format(d).replace(',', '')
}
