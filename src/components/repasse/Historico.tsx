import type { ReactNode } from 'react'
import { useRepasseHistorico } from '@/hooks/useRepasseUnidades'
import {
  descreverEventoNegocio, descreverMudancaUnidade, type HistoricoNegocioLinha, type HistoricoUnidadeLinha,
} from '@/lib/repasseHistorico'
import { Gaveta } from './repasseUi'
import { fmtDataHora, linkStyle } from './repasseFormato'

interface Item { id: string; em: string; titulo: string; detalhe: string | null; nota?: ReactNode; destaque?: boolean }

/** Lista vertical, mais novo em cima: um ponto por acontecimento. */
function Linha({ itens }: { itens: Item[] }) {
  return (
    <ol style={{ listStyle: 'none', margin: 0, padding: '16px 20px 24px' }}>
      {itens.map((it, i) => (
        <li key={it.id} style={{ display: 'grid', gridTemplateColumns: '14px 1fr', gap: 12 }}>
          <div style={{ display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
            <span style={{
              width: 10, height: 10, borderRadius: 5, marginTop: 5, flex: '0 0 auto',
              background: it.destaque ? 'var(--brand-accent)' : 'var(--ws-surface)',
              border: '2px solid var(--brand-accent)',
            }} />
            {i < itens.length - 1 && <span style={{ flex: 1, width: 2, background: 'var(--ws-border)' }} />}
          </div>
          <div style={{ paddingBottom: 16, minWidth: 0 }}>
            <div style={{ fontSize: 11, color: 'var(--ws-text-secondary)', fontVariantNumeric: 'tabular-nums' }}>{fmtDataHora(it.em)}</div>
            <div style={{ fontSize: 14, fontWeight: 500, color: 'var(--ws-text-primary)' }}>{it.titulo}</div>
            {it.detalhe && <div style={{ fontSize: 13, color: 'var(--ws-text-primary)', overflowWrap: 'anywhere' }}>{it.detalhe}</div>}
            {it.nota && <div style={{ fontSize: 12, color: 'var(--ws-text-secondary)', marginTop: 2, overflowWrap: 'anywhere' }}>{it.nota}</div>}
          </div>
        </li>
      ))}
    </ol>
  )
}

function Estado({ loading, erro, semAcesso, vazio, textoVazio }: {
  loading: boolean; erro: string | null; semAcesso: boolean; vazio: boolean; textoVazio: string
}) {
  const msg = semAcesso ? 'Seu acesso não libera este histórico.'
    : erro ? `Não foi possível carregar: ${erro}`
    : loading ? 'Carregando…'
    : vazio ? textoVazio : null
  return msg ? <div style={{ padding: 20, fontSize: 14, color: erro ? 'var(--status-critico)' : 'var(--ws-text-secondary)' }}>{msg}</div> : null
}

export function HistoricoUnidadeDrawer({ idEmpresa, titulo, linkRd, onFechar }: {
  idEmpresa: string; titulo: string; linkRd: string; onFechar: () => void
}) {
  const { linhas, loading, erro, semAcesso } = useRepasseHistorico<HistoricoUnidadeLinha>('historico_unidade', idEmpresa)
  const itens: Item[] = linhas.map(l => {
    const d = descreverMudancaUnidade(l)
    return {
      id: l.id, em: l.em, ...d, destaque: l.campo === 'status',
      nota: l.desde && l.campo !== 'inicio' ? `mudou no RD entre ${fmtDataHora(l.desde)} e ${fmtDataHora(l.em)}` : undefined,
    }
  })
  return (
    <Gaveta titulo={`Histórico · ${titulo}`} largura={560} onFechar={onFechar}
      sub={<>Tudo que mudou na empresa do RD desde 15/12/2026, visto a cada 15 minutos. <a href={linkRd} target="_blank" rel="noreferrer" style={linkStyle}>Abrir no RD</a></>}>
      <Estado loading={loading} erro={erro} semAcesso={semAcesso} vazio={itens.length === 0} textoVazio="Nenhuma mudança registrada ainda." />
      {!loading && !erro && !semAcesso && itens.length > 0 && <Linha itens={itens} />}
    </Gaveta>
  )
}

export function LinhaDoTempoNegocioDrawer({ idDeal, titulo, linkRd, onFechar }: {
  idDeal: string; titulo: string; linkRd: string; onFechar: () => void
}) {
  const { linhas, loading, erro, semAcesso } = useRepasseHistorico<HistoricoNegocioLinha>('historico_negocio', idDeal)
  const itens: Item[] = linhas.map(l => {
    const d = descreverEventoNegocio(l)
    const nota = [
      l.tipo === 'perda' ? l.anotacao_perda : null,
      l.responsavel && l.tipo !== 'troca_responsavel' ? `responsável na hora: ${l.responsavel}` : null,
    ].filter(Boolean).join(' · ')
    return { id: l.id, em: l.em, ...d, nota: nota || undefined, destaque: l.tipo === 'mudanca_etapa' || l.tipo === 'ganho' || l.tipo === 'perda' }
  })
  return (
    <Gaveta titulo={`Linha do tempo · ${titulo}`} largura={560} onFechar={onFechar}
      sub={<>Mudanças de etapa, perdas, ganhos, trocas de responsável, funil e unidade. <a href={linkRd} target="_blank" rel="noreferrer" style={linkStyle}>Abrir no RD</a></>}>
      <Estado loading={loading} erro={erro} semAcesso={semAcesso} vazio={itens.length === 0} textoVazio="Nenhum evento registrado para este negócio." />
      {!loading && !erro && !semAcesso && itens.length > 0 && <Linha itens={itens} />}
    </Gaveta>
  )
}
