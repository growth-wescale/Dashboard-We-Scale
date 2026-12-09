import { useMemo, useState } from 'react'
import { ExternalLink, X } from 'lucide-react'
import { stageOwnerRole, type StageDeal, type StageKey } from '@/lib/metrics'
import { rdDealUrl } from '@/lib/rd'
import { BRAND_ACCENT, marcaLabel } from '@/constants/brands'
import { useEquipeAtiva } from '@/hooks/useRosterVendas'
import { nomeNaVisao } from '@/lib/equipe'
import { nf, money } from '@/lib/format'
import { BarList, CelulasDatasDeal, COLS_DATAS_DEAL, LinkLinhaDoTempo, StatusBadge, cell, fmtData, fmtDuracao, diasDesde, breakdownPorCategoria, totaisDeals, LinhaTotal, CelulasLeadtime, COLS_LEADTIME, SeloResgate } from './dealDrawerShared'
import { MultiSelect, labelStyle } from './MultiSelect'
import { useStageDealsFilters, EMPTY_STAGE_DEALS_FILTERS, filtrarStageDeals } from './useStageDealsFilters'
import { sdrCreditado } from '@/lib/creditoSdr'
import type { StageDealsFilters } from './useStageDealsFilters'
import { LinkPontosCorrida } from '@/components/corrida/PontosDoNegocio'
import { useGravacoesDeal } from '@/hooks/useGravacoesDeal'
import { COL_GRAVACOES } from '@/lib/gravacoesDeal'
import { CelulaGravacoes } from './GravacoesDeal'
import { useEtapaAtualPorDeal } from '@/hooks/useEtapaAtual'
import { etapaAtualDoDeal } from '@/lib/etapaAtual'

/** Filtro com o nome em cima, igual à FilterBar — o botão do MultiSelect
 *  sozinho mostra só o resumo ("Todas"), que não diz qual campo é. */
function CampoFiltro({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
      <span style={labelStyle}>{label}</span>
      {children}
    </div>
  )
}

// ─── StageDealsPanel ────────────────────────────────────────────────────────
// Corpo do popup (gráficos + filtros + tabela), sem overlay nem cabeçalho —
// reaproveitado pelo MetaBreakdownDrawer (toggle "Deals" dos cards da Performance).

interface StageDealsPanelProps {
  deals: StageDeal[]
  stage: StageKey | null
  accent: string
  f: StageDealsFilters
  /** Modos Aging/Atual: troca a coluna "Data na etapa" por "Parado na etapa" e
   *  "Em andamento" (dias), e ordena os mais travados no topo. */
  leadtimeCols?: boolean
  /** Força de quem é o gráfico "Por SDR/Closer". Padrão: dono da etapa
   *  (`stageOwnerRole`) — mas o card Diagnóstico da aba SDR quer ver por SDR. */
  ownerRole?: 'sdr' | 'closer'
}

export function StageDealsPanel({ deals, stage, accent, f, leadtimeCols = false, ownerRole: ownerRoleProp }: StageDealsPanelProps) {
  const { filters, setFilters, options, filtered } = f
  // Congela o "agora" no primeiro render — as colunas de tempo e a ordenação
  // não precisam mudar a cada re-render enquanto o drawer está na tela.
  const [agora] = useState(() => Date.now())
  const { porDeal: gravacoes, pronto: gravacoesProntas } = useGravacoesDeal()
  // Etapa em que o negócio está hoje no RD (a linha pode ser de um ciclo antigo).
  const etapaAtual = useEtapaAtualPorDeal()

  const hasFilters = Object.values(filters).some(v => v.length > 0)

  // Aging/Atual: os mais parados na etapa primeiro — é a leitura que importa
  // nesses modos. Performance mantém a ordem dos eventos.
  const ordered = useMemo(() => {
    if (!leadtimeCols) return filtered
    return [...filtered].sort((a, b) => (diasDesde(b.dataEtapa, agora) ?? -1) - (diasDesde(a.dataEtapa, agora) ?? -1))
  }, [filtered, leadtimeCols, agora])

  // Unidades e Taxa de Franquia (valor do produto no RD) vêm do deal e existem
  // em qualquer etapa — não só em Fechamento. "Leadtime geral" (desde o MQL do
  // 1º ciclo) e "Leadtime pós-reativação" (desde a reabertura, só em resgate)
  // medem até a data que marca o deal nesta lista: no modo Performance é a
  // entrada na etapa; nos modos Aging/Atual é hoje, ao lado do tempo parado só
  // nesta etapa.
  const headers = leadtimeCols
    ? ['Negociação', COL_GRAVACOES, 'Funil', 'Etapa atual', 'Marca', 'Status', 'SDR', 'Closer', 'Fonte', 'Unidades', 'Taxa de Franquia', ...COLS_DATAS_DEAL, 'Parado na etapa', ...COLS_LEADTIME]
    : ['Negociação', COL_GRAVACOES, 'Funil', 'Etapa atual', 'Marca', 'Status', 'SDR', 'Closer', 'Fonte', 'Unidades', 'Taxa de Franquia', ...COLS_DATAS_DEAL, ...COLS_LEADTIME, 'Data na etapa']
  const alignRight = new Set<string>(['Unidades', 'Taxa de Franquia', ...COLS_LEADTIME, 'Parado na etapa'])

  // Sem corte por "Outros" (decisão do Junior, 22/09) — toda marca real do
  // recorte aparece no gráfico, mesmo com 1 deal só. Agrupa pelo RÓTULO (via
  // labelOf=marcaLabel) pra fundir alias como 'Odonto Scale'/'Odonto Legacy'
  // numa barra só, sem perder o valor cru usado pelo filtro de Marca abaixo.
  //
  // Os gráficos SEGUEM os filtros do pop-up, menos o do próprio campo (estilo
  // Excel): com SDR = Xayane, "Por Marca" mostra quantos deals de cada marca são
  // dela; marcar uma marca não some com as outras barras do "Por Marca" — elas
  // ficam esmaecidas, pra dar pra trocar sem limpar.
  const dealsSemFiltroMarca = useMemo(() => filtrarStageDeals(deals, filters, 'marca'), [deals, filters])
  const porMarca = useMemo(
    () => breakdownPorCategoria(dealsSemFiltroMarca, d => d.row.marca, m => BRAND_ACCENT[m] ?? 'var(--ws-border-strong)', marcaLabel),
    [dealsSemFiltroMarca],
  )
  // Diagnóstico em diante é do Closer; antes disso, do SDR — nome_closer já vem
  // preenchido bem antes da etapa dele, e mostrar Closer numa etapa de SDR confunde.
  const ownerRole = ownerRoleProp ?? (stage ? stageOwnerRole(stage) : 'sdr')
  const ownerLabel = ownerRole === 'closer' ? 'Closer' : 'SDR'
  const responsavelFilterKey = ownerRole === 'closer' ? 'closer' : 'sdr'
  // Mesma regra: sem corte por "Outros" — todo SDR/Closer real aparece. Quem
  // saiu do time vira uma barra "Ex-integrantes" (o nome fica só na tabela).
  const equipe = useEquipeAtiva()
  const dealsSemFiltroResp = useMemo(
    () => filtrarStageDeals(deals, filters, responsavelFilterKey),
    [deals, filters, responsavelFilterKey],
  )
  const porResponsavel = useMemo(
    () => breakdownPorCategoria(
      dealsSemFiltroResp, d => (ownerRole === 'closer' ? d.row.nome_closer : sdrCreditado(d.row, d.dataEtapa)), () => accent,
      nome => nomeNaVisao(nome, equipe),
    ),
    [dealsSemFiltroResp, accent, ownerRole, equipe],
  )
  const totais = useMemo(() => totaisDeals(filtered.map(d => d.row)), [filtered])

  // Clicar numa barra filtra por ela; clicar de novo na barra já marcada limpa.
  const alternar = (campo: 'marca' | 'sdr' | 'closer', v: string[]) =>
    setFilters(s => ({ ...s, [campo]: s[campo].length === v.length && v.every(x => s[campo].includes(x)) ? [] : v }))

  return (
    // gráficos + filtros + tabela: no celular rolam juntos (ver .rs-drawer-body)
    <div className="rs-drawer-body" style={{ flex: 1, minHeight: 0, display: 'flex', flexDirection: 'column' }}>
      {/* mini gráficos */}
      <div className="rs-drawer-sec" style={{
        padding: '18px 24px', borderBottom: '1px solid var(--ws-border)',
        display: 'flex', gap: 32, flexShrink: 0, flexWrap: 'wrap',
      }}>
        <BarList title="Por Marca" rows={porMarca} total={dealsSemFiltroMarca.length}
          selecionados={filters.marca} onSelect={v => alternar('marca', v)} />
        <BarList title={`Por ${ownerLabel}`} rows={porResponsavel} total={dealsSemFiltroResp.length}
          selecionados={filters[responsavelFilterKey]} onSelect={v => alternar(responsavelFilterKey, v)} />
        {hasFilters && (
          <div style={{ flexBasis: '100%', fontSize: 11.5, color: 'var(--ws-text-secondary)', marginTop: -16 }}>
            Os gráficos seguem os filtros abaixo. Clique numa barra pra filtrar; clique de novo pra tirar.
          </div>
        )}
      </div>

      {/* filtros — cada um com o nome em cima (mesmo padrão da FilterBar do
          dashboard): sem isso todos mostram só "Todas" e só dá pra saber do
          que se trata abrindo um por um. */}
      <div className="rs-drawer-sec" style={{
        padding: '12px 24px', borderBottom: '1px solid var(--ws-border)',
        display: 'flex', gap: 10, alignItems: 'flex-end', flexShrink: 0, flexWrap: 'wrap',
      }}>
        <CampoFiltro label="Marca">
          <MultiSelect label="Marca" options={options.marca.map(v => ({ value: v, label: marcaLabel(v) }))}
            selected={filters.marca} onChange={v => setFilters(s => ({ ...s, marca: v }))} />
        </CampoFiltro>
        <CampoFiltro label="Funil">
          <MultiSelect label="Funil" options={options.funil.map(v => ({ value: v, label: v }))}
            selected={filters.funil} onChange={v => setFilters(s => ({ ...s, funil: v }))} />
        </CampoFiltro>
        <CampoFiltro label="Fonte">
          <MultiSelect label="Fonte" options={options.fonte.map(v => ({ value: v, label: v }))}
            selected={filters.fonte} onChange={v => setFilters(s => ({ ...s, fonte: v }))} />
        </CampoFiltro>
        <CampoFiltro label="SDR">
          <MultiSelect label="SDR" options={options.sdr.map(v => ({ value: v, label: v }))}
            selected={filters.sdr} onChange={v => setFilters(s => ({ ...s, sdr: v }))} />
        </CampoFiltro>
        <CampoFiltro label="Closer">
          <MultiSelect label="Closer" options={options.closer.map(v => ({ value: v, label: v }))}
            selected={filters.closer} onChange={v => setFilters(s => ({ ...s, closer: v }))} />
        </CampoFiltro>
        <CampoFiltro label="Novo × Resgate">
          <MultiSelect label="Novo × Resgate" options={options.tipo.map(v => ({ value: v, label: v }))}
            selected={filters.tipo} onChange={v => setFilters(s => ({ ...s, tipo: v }))} />
        </CampoFiltro>
        {hasFilters && (
          <button
            onClick={() => setFilters(EMPTY_STAGE_DEALS_FILTERS)}
            style={{
              border: '1px solid var(--ws-border)', borderRadius: 6, background: 'transparent',
              cursor: 'pointer', fontSize: 11, fontWeight: 600, color: 'var(--ws-text-secondary)',
              padding: '6px 10px', whiteSpace: 'nowrap',
            }}
          >
            Limpar
          </button>
        )}
      </div>

      {/* tabela */}
      <div className="rs-drawer-table" style={{ overflow: 'auto', flex: 1 }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, fontFamily: 'var(--font-body)' }}>
          <thead>
            <tr style={{ background: 'var(--ws-bg)', position: 'sticky', top: 0, zIndex: 1 }}>
              {headers.map(h => (
                <th key={h} style={{
                  padding: '10px 16px', textAlign: alignRight.has(h) ? 'right' : 'left', fontWeight: 600, fontSize: 11,
                  color: 'var(--ws-text-secondary)', letterSpacing: '0.06em', textTransform: 'uppercase',
                  borderBottom: '1px solid var(--ws-border)', whiteSpace: 'nowrap',
                }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {ordered.length === 0 ? (
              <tr>
                <td colSpan={headers.length} style={{ padding: '40px 16px', textAlign: 'center', color: 'var(--ws-text-secondary)' }}>
                  Nenhum deal encontrado para os filtros selecionados.
                </td>
              </tr>
            ) : ordered.map(({ row: r, dataEtapa }, i) => (
              <tr key={`${r.id_lead}::${r.ciclo}::${i}`} style={{
                background: i % 2 === 0 ? 'transparent' : 'color-mix(in srgb, var(--ws-border) 20%, transparent)',
                borderBottom: '1px solid var(--ws-border)',
              }}>
                <td style={{ padding: '10px 16px', fontWeight: 500, whiteSpace: 'nowrap' }}>
                  <a href={rdDealUrl(r.id_lead)} target="_blank" rel="noreferrer" style={{
                    color: accent, textDecoration: 'underline', display: 'inline-flex', alignItems: 'center', gap: 5,
                  }}>
                    {cell(r.nome_negociacao)}
                    <ExternalLink size={11} />
                  </a>
                  <SeloResgate row={r} />
                  <LinkLinhaDoTempo idDeal={r.id_lead} cor={accent} />
                  <LinkPontosCorrida row={r} cor={accent} />
                </td>
                <CelulaGravacoes gravacoes={gravacoes.get(r.id_lead)} pronto={gravacoesProntas} accent={accent} />
                <td style={{ padding: '10px 16px', color: 'var(--ws-text-secondary)', whiteSpace: 'nowrap' }}>{cell(r.nome_funil)}</td>
                <td style={{ padding: '10px 16px', color: 'var(--ws-text-secondary)', whiteSpace: 'nowrap' }}>{cell(etapaAtualDoDeal(r, etapaAtual))}</td>
                <td style={{ padding: '10px 16px', whiteSpace: 'nowrap' }}>{cell(marcaLabel(r.marca))}</td>
                <td style={{ padding: '10px 16px', whiteSpace: 'nowrap' }}><StatusBadge status={r.status_atual} /></td>
                <td style={{ padding: '10px 16px', color: 'var(--ws-text-secondary)', whiteSpace: 'nowrap' }}>{cell(r.nome_sdr)}</td>
                <td style={{ padding: '10px 16px', color: 'var(--ws-text-secondary)', whiteSpace: 'nowrap' }}>{cell(r.nome_closer)}</td>
                <td style={{ padding: '10px 16px', color: 'var(--ws-text-secondary)', whiteSpace: 'nowrap' }}>{cell(r.fonte_macro)}</td>
                <td style={{ padding: '10px 16px', whiteSpace: 'nowrap', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                  {nf(r.quantidade_unidades ?? 0)}
                </td>
                <td style={{ padding: '10px 16px', color: 'var(--ws-text-secondary)', whiteSpace: 'nowrap', textAlign: 'right', fontVariantNumeric: 'tabular-nums' }}>
                  {r.valor_produto != null ? money(r.valor_produto) : '—'}
                </td>
                <CelulasDatasDeal row={r} />
                {leadtimeCols ? (
                  <>
                    <td style={{ padding: '10px 16px', color: 'var(--ws-text-primary)', whiteSpace: 'nowrap', textAlign: 'right', fontVariantNumeric: 'tabular-nums', fontWeight: 600 }}>{fmtDuracao(diasDesde(dataEtapa, agora))}</td>
                    <CelulasLeadtime row={r} ate={null} agora={agora} />
                  </>
                ) : (
                  <>
                    <CelulasLeadtime row={r} ate={dataEtapa} agora={agora} />
                    <td style={{ padding: '10px 16px', color: 'var(--ws-text-secondary)', whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums' }}>{fmtData(dataEtapa)}</td>
                  </>
                )}
              </tr>
            ))}
          </tbody>
          {ordered.length > 0 && (
            <LinhaTotal deals={totais.deals} colSpanRotulo={9} celulas={[
              { valor: nf(totais.unidades), direita: true },
              { valor: money(totais.taxa), direita: true },
              ...headers.slice(11).map(() => ({ valor: null })),
            ]} />
          )}
        </table>
      </div>
    </div>
  )
}

// ─── StageDealsDrawer ───────────────────────────────────────────────────────

interface StageDealsDrawerProps {
  open: boolean
  onClose: () => void
  stage: StageKey | null
  stageLabel: string
  subtitle: string
  deals: StageDeal[]
  accent: string
  /** Modos Aging/Atual: troca a coluna "Data na etapa" por "Parado na etapa" e
   *  "Em andamento" (dias), e ordena os mais travados no topo. */
  leadtimeCols?: boolean
}

export function StageDealsDrawer({ open, onClose, stage, stageLabel, subtitle, deals, accent, leadtimeCols = false }: StageDealsDrawerProps) {
  const f = useStageDealsFilters(deals)

  if (!open) return null

  return (
    <>
      <div onClick={onClose} style={{
        position: 'fixed', inset: 0, background: 'rgba(0,0,0,.35)',
        zIndex: 1000, backdropFilter: 'blur(2px)',
      }} />

      <div className="rs-drawer" style={{
        position: 'fixed', top: 0, right: 0, bottom: 0, width: 'min(980px, 96vw)',
        background: 'var(--ws-surface)', borderLeft: '1px solid var(--ws-border)',
        boxShadow: '-8px 0 40px rgba(0,0,0,.18)', zIndex: 1001,
        display: 'flex', flexDirection: 'column', overflow: 'hidden',
      }}>
        {/* header */}
        <div className="rs-drawer-head" style={{
          padding: '20px 24px', borderBottom: '1px solid var(--ws-border)',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16, flexShrink: 0,
        }}>
          <div>
            <h2 style={{ margin: 0, fontFamily: 'var(--font-display)', fontWeight: 500, fontSize: 20 }}>
              {stageLabel}
            </h2>
            <div style={{ fontSize: 12, color: 'var(--ws-text-secondary)', marginTop: 3 }}>
              {f.filtered.length} de {deals.length} deal{deals.length !== 1 ? 's' : ''} · {subtitle}
            </div>
          </div>
          <button onClick={onClose} style={{
            border: 'none', background: 'transparent', cursor: 'pointer',
            color: 'var(--ws-text-secondary)', padding: 6, borderRadius: 6,
            display: 'flex', alignItems: 'center',
          }}>
            <X size={20} />
          </button>
        </div>

        <StageDealsPanel deals={deals} stage={stage} accent={accent} f={f} leadtimeCols={leadtimeCols} />
      </div>
    </>
  )
}
