import { Gaveta } from './repasseUi'
import type { NegocioRepasse } from '@/lib/repasseUnidades'
import { diasDesde } from '@/lib/repasseUnidades'
import { fmtData, fmtInt, linkStyle, tdStyle, thStyle } from './repasseFormato'

const COLUNAS = ['Negócio', 'Unidade', 'Etapa', 'Situação', 'Responsável', 'Criado em', 'Dias na etapa', 'Cidade/UF', 'Capital', '']

export function TabelaNegocios({ negocios, hoje, maxHeight, onAbrirNegocio }: {
  negocios: NegocioRepasse[]; hoje: Date; maxHeight?: number; onAbrirNegocio?: (n: NegocioRepasse) => void
}) {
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
                <td style={{ ...tdStyle, fontWeight: 500, maxWidth: 260, overflow: 'hidden', textOverflow: 'ellipsis' }} title={n.nome ?? undefined}>
                  {onAbrirNegocio
                    ? <button type="button" onClick={() => onAbrirNegocio(n)} title="Ver a linha do tempo"
                        style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', font: 'inherit', fontWeight: 500, color: 'var(--brand-accent)', textAlign: 'left' }}>{n.nome ?? 'Negócio sem nome'}</button>
                    : (n.nome ?? '—')}
                </td>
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

export function NegociosDrawer({ titulo, negocios, hoje, onFechar, onAbrirNegocio }: {
  titulo: string; negocios: NegocioRepasse[]; hoje: Date; onFechar: () => void; onAbrirNegocio?: (n: NegocioRepasse) => void
}) {
  return (
    <Gaveta titulo={titulo} sub={`${fmtInt(negocios.length)} negócios`} onFechar={onFechar}>
      <TabelaNegocios negocios={negocios} hoje={hoje} onAbrirNegocio={onAbrirNegocio} />
    </Gaveta>
  )
}
