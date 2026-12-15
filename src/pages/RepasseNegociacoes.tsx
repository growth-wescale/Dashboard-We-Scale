import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { PageTop } from '@/components/ui/PageTop'
import { MultiSelect, ordenarOpcoes } from '@/components/ui/MultiSelect'
import { CardTitle, KTile, SCard } from '@/components/ui/v2'
import { BarrasHorizontais, CampoFiltro, EstadoTela } from '@/components/repasse/repasseUi'
import { corOrdinal, fmtHora, fmtInt, inputStyle, tdStyle, thStyle } from '@/components/repasse/repasseFormato'
import { NegociosDrawer, TabelaNegocios } from '@/components/repasse/TabelaNegocios'
import { useRepasseNegocios } from '@/hooks/useRepasseUnidades'
import { LinhaDoTempoNegocioDrawer } from '@/components/repasse/Historico'
import {
  chaveUnidade, filtrarNegocios, funilNegocios, kpisNegocios, matrizUnidadeEtapa,
  type FiltroNegocios, type NegocioRepasse,
} from '@/lib/repasseUnidades'

const SITUACOES = ['Em andamento', 'Ganho', 'Perdido']

export function RepasseNegociacoes() {
  const { linhas, sincronizadoEm, loading, erro, semAcesso } = useRepasseNegocios()
  const [params, setParams] = useSearchParams()
  const [unidades, setUnidades] = useState<string[]>(() => (params.get('unidade') ? [params.get('unidade') as string] : []))
  const [etapas, setEtapas] = useState<string[]>([])
  const [situacoes, setSituacoes] = useState<string[]>([])
  const [responsaveis, setResponsaveis] = useState<string[]>([])
  const [criadoDe, setCriadoDe] = useState('')
  const [criadoAte, setCriadoAte] = useState('')
  const [drawer, setDrawer] = useState<{ titulo: string; negocios: NegocioRepasse[] } | null>(null)
  const [linhaDoTempo, setLinhaDoTempo] = useState<NegocioRepasse | null>(null)
  const hoje = useMemo(() => new Date(), [])

  // O filtro de unidade vindo do link (sub-aba Unidades) vale uma vez; depois some da URL.
  useEffect(() => {
    if (params.has('unidade')) { params.delete('unidade'); setParams(params, { replace: true }) }
  }, [params, setParams])

  const visiveis = useMemo(() => {
    const filtro: FiltroNegocios = { unidades, etapas, situacoes, responsaveis, criadoDe: criadoDe || null, criadoAte: criadoAte || null }
    return filtrarNegocios(linhas, filtro)
  }, [linhas, unidades, etapas, situacoes, responsaveis, criadoDe, criadoAte])
  const kpis = useMemo(() => kpisNegocios(visiveis, hoje), [visiveis, hoje])
  const funil = useMemo(() => funilNegocios(visiveis), [visiveis])
  const matriz = useMemo(() => matrizUnidadeEtapa(visiveis), [visiveis])

  const opcoesUnidade = useMemo(() => {
    const m = new Map<string, string>()
    for (const n of linhas) m.set(chaveUnidade(n), n.unidade + (n.uf ? `/${n.uf}` : ''))
    return [...m.entries()].map(([value, label]) => ({ value, label })).sort((a, b) => a.label.localeCompare(b.label, 'pt-BR'))
  }, [linhas])
  const opcoesEtapa = useMemo(() => funilNegocios(linhas.map(n => ({ ...n, situacao: 'Em andamento' as const })))
    .map(e => ({ value: e.id_etapa, label: e.etapa })), [linhas])
  const opcoesResp = ordenarOpcoes([...new Set(linhas.map(n => n.responsavel).filter((x): x is string => !!x))]).map(v => ({ value: v, label: v }))
  const atualizado = fmtHora(sincronizadoEm)

  const abrirCelula = (idEmpresa: string | null, unidade: string, idEtapa: string, etapa: string) => {
    const negocios = visiveis.filter(n => n.situacao === 'Em andamento' && n.id_empresa === idEmpresa && (n.id_etapa ?? n.etapa ?? '?') === idEtapa)
    setDrawer({ titulo: `${unidade} · ${etapa}`, negocios })
  }

  return (
    <div style={{ padding: '24px var(--page-pad-x, 24px)', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <PageTop
        title="Repasse · Negociações"
        subtitle={`Interessados nas unidades em repasse: negócios do funil Repasse do RD, ligados à empresa da unidade.${atualizado ? ` Atualizado em ${atualizado}.` : ''}`}
      />

      <EstadoTela loading={loading} erro={erro} semAcesso={semAcesso} vazio={linhas.length === 0}>
        <SCard pad={16}>
          <div style={{ display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <CampoFiltro label="Unidade"><MultiSelect label="Unidade" options={opcoesUnidade} selected={unidades} onChange={setUnidades} /></CampoFiltro>
            <CampoFiltro label="Etapa"><MultiSelect label="Etapa" options={opcoesEtapa} selected={etapas} onChange={setEtapas} /></CampoFiltro>
            <CampoFiltro label="Situação"><MultiSelect label="Situação" options={SITUACOES.map(s => ({ value: s, label: s }))} selected={situacoes} onChange={setSituacoes} /></CampoFiltro>
            <CampoFiltro label="Responsável"><MultiSelect label="Responsável" options={opcoesResp} selected={responsaveis} onChange={setResponsaveis} /></CampoFiltro>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, color: 'var(--ws-text-secondary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em' }}>
              Criado de
              <input type="date" value={criadoDe} max={criadoAte || undefined} onChange={e => setCriadoDe(e.target.value)} style={inputStyle} />
            </label>
            <label style={{ display: 'flex', flexDirection: 'column', gap: 4, fontSize: 11, color: 'var(--ws-text-secondary)', fontWeight: 600, textTransform: 'uppercase', letterSpacing: '.04em' }}>
              até
              <input type="date" value={criadoAte} min={criadoDe || undefined} onChange={e => setCriadoAte(e.target.value)} style={inputStyle} />
            </label>
          </div>
        </SCard>

        <div className="rs-grid rs-cols-4">
          <KTile label="Abertos" value={fmtInt(kpis.abertos)} />
          <KTile label="Novos no mês" value={fmtInt(kpis.novosNoMes)} />
          <KTile label="Ganhos" value={fmtInt(kpis.ganhos)} />
          <KTile label="Perdidos" value={fmtInt(kpis.perdidos)} />
        </div>

        <div className="rs-split" style={{ display: 'grid', gap: 20 }}>
          <SCard>
            <CardTitle title="Abertos por etapa" sub="Etapas do funil Repasse, na ordem do RD. Clique para filtrar." />
            {funil.length === 0
              ? <div style={{ fontSize: 13, color: 'var(--ws-text-secondary)' }}>Nenhum negócio aberto.</div>
              : <BarrasHorizontais
                  itens={funil.map(e => ({ chave: e.id_etapa, rotulo: e.etapa, total: e.abertos }))}
                  ativos={etapas}
                  onAlternar={id => setEtapas(prev => (prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]))}
                  cor={i => corOrdinal(i, funil.length)}
                />}
          </SCard>

          <SCard pad={0}>
            <div style={{ padding: '16px 20px 8px' }}>
              <CardTitle title="Abertos por unidade e etapa" sub="Clique num número para ver os negócios." />
            </div>
            <div className="rs-scroll-x">
              <table style={{ width: '100%', minWidth: 160 + funil.length * 110, borderCollapse: 'collapse' }}>
                <thead>
                  <tr>
                    <th style={thStyle}>Unidade</th>
                    {funil.map(e => <th key={e.id_etapa} style={{ ...thStyle, textAlign: 'right' }}>{e.etapa}</th>)}
                    <th style={{ ...thStyle, textAlign: 'right' }}>Total</th>
                  </tr>
                </thead>
                <tbody>
                  {matriz.map(l => (
                    <tr key={l.id_empresa ?? 'sem'}>
                      <td style={{ ...tdStyle, fontWeight: 500 }}>{l.unidade}</td>
                      {funil.map(e => {
                        const v = l.porEtapa[e.id_etapa] ?? 0
                        return (
                          <td key={e.id_etapa} style={{ ...tdStyle, textAlign: 'right' }}>
                            {v > 0
                              ? <button type="button" onClick={() => abrirCelula(l.id_empresa, l.unidade, e.id_etapa, e.etapa)}
                                  style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', color: 'var(--brand-accent)', fontWeight: 600, font: 'inherit' }}>{fmtInt(v)}</button>
                              : <span style={{ color: 'var(--ws-text-tertiary, #9ca3af)' }}>—</span>}
                          </td>
                        )
                      })}
                      <td style={{ ...tdStyle, textAlign: 'right', fontWeight: 600 }}>{fmtInt(l.total)}</td>
                    </tr>
                  ))}
                  {matriz.length === 0 && <tr><td colSpan={funil.length + 2} style={{ ...tdStyle, color: 'var(--ws-text-secondary)' }}>Nenhum negócio aberto.</td></tr>}
                </tbody>
              </table>
            </div>
          </SCard>
        </div>

        <SCard pad={0}>
          <div style={{ padding: '16px 20px 8px' }}><CardTitle title={`Negócios (${fmtInt(visiveis.length)})`} sub="Clique no nome para ver a linha do tempo do negócio." /></div>
          <TabelaNegocios negocios={visiveis} hoje={hoje} maxHeight={560} onAbrirNegocio={setLinhaDoTempo} />
        </SCard>
      </EstadoTela>

      {drawer && <NegociosDrawer titulo={drawer.titulo} negocios={drawer.negocios} hoje={hoje} onFechar={() => setDrawer(null)} onAbrirNegocio={setLinhaDoTempo} />}
      {linhaDoTempo && (
        <LinhaDoTempoNegocioDrawer idDeal={linhaDoTempo.id_deal} titulo={linhaDoTempo.nome ?? 'Negócio sem nome'}
          linkRd={linhaDoTempo.link_rd} onFechar={() => setLinhaDoTempo(null)} />
      )}
    </div>
  )
}
