import type { CSSProperties, ReactNode } from 'react'
import { toLocalDate } from '@/lib/dateUtils'
import { SCard } from '@/components/ui/v2'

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

/** Barras horizontais em SVG puro. Clique liga/desliga o item (filtro). */
export function BarrasHorizontais({ itens, ativos, onAlternar, cor }: {
  itens: { chave: string; rotulo: string; total: number }[]
  ativos: string[]
  onAlternar?: (chave: string) => void
  cor: (indice: number, chave: string) => string
}) {
  const max = Math.max(1, ...itens.map(i => i.total))
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      {itens.map((it, i) => {
        const ativo = ativos.length === 0 || ativos.includes(it.chave)
        return (
          <button
            key={it.chave}
            type="button"
            onClick={onAlternar ? () => onAlternar(it.chave) : undefined}
            disabled={!onAlternar}
            aria-pressed={ativos.includes(it.chave)}
            style={{
              display: 'grid', gridTemplateColumns: 'minmax(110px, 180px) 1fr 44px', alignItems: 'center', gap: 10,
              background: 'none', border: 0, padding: 0, cursor: onAlternar ? 'pointer' : 'default',
              opacity: ativo ? 1 : 0.4, textAlign: 'left', color: 'var(--ws-text-primary)', font: 'inherit',
            }}
          >
            <span style={{ fontSize: 13, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{it.rotulo}</span>
            <svg width="100%" height="14" role="presentation" style={{ display: 'block' }}>
              <rect x="0" y="2" width="100%" height="10" rx="5" fill="var(--ws-border)" opacity=".5" />
              {it.total > 0 && <rect x="0" y="2" width={`${(it.total / max) * 100}%`} height="10" rx="5" fill={cor(i, it.chave)} />}
            </svg>
            <span style={{ fontSize: 13, fontWeight: 600, textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>{fmtInt(it.total)}</span>
          </button>
        )
      })}
    </div>
  )
}

/** Um tom só (cor da marca), do claro ao escuro, para etapas em ordem. */
export function corOrdinal(indice: number, total: number): string {
  const pct = total <= 1 ? 85 : Math.round(35 + (indice / (total - 1)) * 60)
  return `color-mix(in srgb, var(--brand-accent) ${pct}%, var(--ws-surface))`
}

export function EstadoTela({ loading, erro, semAcesso, vazio, children }: {
  loading: boolean; erro: string | null; semAcesso: boolean; vazio: boolean; children: ReactNode
}) {
  const msg = semAcesso ? 'Seu acesso não libera esta tela. Peça a um administrador em Usuários & Acessos.'
    : erro ? `Não foi possível carregar: ${erro}`
    : loading ? 'Carregando…'
    : vazio ? 'Nenhum registro ainda.' : null
  if (!msg) return <>{children}</>
  return (
    <SCard>
      <div style={{ fontSize: 14, color: erro ? 'var(--status-critico)' : 'var(--ws-text-secondary)' }}>{msg}</div>
    </SCard>
  )
}
