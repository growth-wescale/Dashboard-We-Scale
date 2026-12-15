import type { ReactNode } from 'react'
import { labelStyle } from '@/components/ui/MultiSelect'
import { fmtInt } from './repasseFormato'
import { SCard } from '@/components/ui/v2'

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

/** Nome do filtro em cima do controle (o MultiSelect só mostra "Todas"). */
export function CampoFiltro({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <span style={labelStyle}>{label}</span>
      {children}
    </div>
  )
}
