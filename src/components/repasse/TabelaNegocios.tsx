import { X } from 'lucide-react'
import type { NegocioRepasse } from '@/lib/repasseUnidades'
import { diasDesde } from '@/lib/repasseUnidades'
import { fmtData, fmtInt, linkStyle, tdStyle, thStyle } from './repasseFormato'

const COLUNAS = ['Negócio', 'Unidade', 'Etapa', 'Situação', 'Responsável', 'Criado em', 'Dias na etapa', 'Cidade/UF', 'Capital', '']

export function TabelaNegocios({ negocios, hoje, maxHeight }: { negocios: NegocioRepasse[]; hoje: Date; maxHeight?: number }) {
  return (
    <div className="rs-scroll-x" style={{ maxHeight, overflowY: maxHeight ? 'auto' : undefined }}>
      <table style={{ width: '100%', minWidth: 1100, borderCollapse: 'collapse' }}>
        <thead><tr>{COLUNAS.map(c => <th key={c} style={thStyle}>{c}</th>)}</tr></thead>
        <tbody>
          {negocios.map(n => {
            const dias = n.situacao === 'Em andamento' ? diasDesde(n.etapa_desde, hoje) : null
            const local = [n.cidade, n.estado].filter(x => x && x !== 'Não identificado').join(' / ')
            return (
              <tr key={n.id_deal}>
                <td style={{ ...tdStyle, fontWeight: 500, maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis' }} title={n.nome ?? undefined}>{n.nome ?? '—'}</td>
                <td style={tdStyle}>{n.unidade}</td>
                <td style={tdStyle}>{n.etapa ?? '—'}</td>
                <td style={tdStyle} title={n.motivo_perda ?? undefined}>{n.situacao}{n.motivo_perda ? <span style={{ color: 'var(--ws-text-secondary)', fontSize: 11 }}> · {n.motivo_perda}</span> : null}</td>
                <td style={tdStyle}>{n.responsavel ?? '—'}</td>
                <td style={tdStyle}>{fmtData(n.criado_em)}</td>
                <td style={tdStyle}>{dias === null ? '—' : `${fmtInt(dias)} dias`}</td>
                <td style={tdStyle}>{local || '—'}</td>
                <td style={tdStyle}>{n.capital_disponivel ?? '—'}</td>
                <td style={tdStyle}><a href={n.link_rd} target="_blank" rel="noreferrer" style={linkStyle}>RD</a></td>
              </tr>
            )
          })}
          {negocios.length === 0 && (
            <tr><td colSpan={COLUNAS.length} style={{ ...tdStyle, color: 'var(--ws-text-secondary)' }}>Nenhum negócio com esses filtros.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  )
}

export function NegociosDrawer({ titulo, negocios, hoje, onFechar }: {
  titulo: string; negocios: NegocioRepasse[]; hoje: Date; onFechar: () => void
}) {
  return (
    <div role="dialog" aria-modal="true" aria-label={titulo} onClick={onFechar}
      style={{ position: 'fixed', inset: 0, zIndex: 1000, background: 'rgba(0,0,0,.35)', display: 'flex', justifyContent: 'flex-end' }}>
      <div onClick={e => e.stopPropagation()}
        style={{ width: 'min(1100px, 100vw)', height: '100%', background: 'var(--ws-surface)', boxShadow: 'var(--shadow-lg)', display: 'flex', flexDirection: 'column' }}>
        <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', padding: '16px 20px', borderBottom: '1px solid var(--ws-border)' }}>
          <div>
            <div style={{ fontSize: 18, fontWeight: 500, color: 'var(--ws-text-primary)' }}>{titulo}</div>
            <div style={{ fontSize: 12, color: 'var(--ws-text-secondary)' }}>{fmtInt(negocios.length)} negócios</div>
          </div>
          <button type="button" onClick={onFechar} aria-label="Fechar" style={{ background: 'none', border: 0, cursor: 'pointer', color: 'var(--ws-text-secondary)' }}><X size={20} /></button>
        </div>
        <div style={{ flex: 1, overflow: 'auto' }}><TabelaNegocios negocios={negocios} hoje={hoje} /></div>
      </div>
    </div>
  )
}
