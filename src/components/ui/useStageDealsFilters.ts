import { useMemo, useState } from 'react'
import type { StageDeal } from '@/lib/metrics'
import { ordenarOpcoes } from './MultiSelect'
import { ehResgate } from '@/lib/resgate'
import { sdrCreditado } from '@/lib/creditoSdr'

// Filtros da lista de deals dos popups. Mesma lógica da barra de filtros da
// Visão Macro (MultiSelect): opções vêm sempre dos deals do próprio recorte
// (nunca lista fixa), cada campo aceita vários valores, e as opções de um
// campo são CRUZADAS com os demais — só aparece o valor que ainda produz
// alguma linha na tabela, igual ao "estilo Excel" da FilterBar.

export interface StageDealsFilterState {
  marca: string[]
  funil: string[]
  fonte: string[]
  sdr: string[]
  closer: string[]
  /** 'Novo' ou 'Resgate' (`ehResgate`). */
  tipo: string[]
}

export type StageDealsCampo = keyof StageDealsFilterState

export const STAGE_DEALS_CAMPOS: StageDealsCampo[] = ['marca', 'funil', 'fonte', 'sdr', 'closer', 'tipo']

export const EMPTY_STAGE_DEALS_FILTERS: StageDealsFilterState = { marca: [], funil: [], fonte: [], sdr: [], closer: [], tipo: [] }

/** De onde sai o valor de cada campo do deal. */
const VALOR_DO_CAMPO: Record<StageDealsCampo, (d: StageDeal) => string | null | undefined> = {
  marca: d => d.row.marca,
  funil: d => d.row.nome_funil,
  fonte: d => d.row.fonte_macro,
  // SDR que leva o crédito na data em que o deal contou nesta etapa: depois do
  // corte do autoagendamento, nenhum (07/12/2026).
  sdr: d => sdrCreditado(d.row, d.dataEtapa),
  closer: d => d.row.nome_closer,
  tipo: d => (ehResgate(d.row) ? 'Resgate' : 'Novo'),
}

/** Valor do campo no deal, como os filtros e os mini-gráficos o leem. */
const valorDoCampo = (d: StageDeal, campo: StageDealsCampo) => VALOR_DO_CAMPO[campo](d)?.trim() ?? ''

/** Deal passa nos campos pedidos (todos, ou todos menos `exceto`). */
function passa(d: StageDeal, filters: StageDealsFilterState, exceto?: StageDealsCampo): boolean {
  for (const campo of STAGE_DEALS_CAMPOS) {
    if (campo === exceto) continue
    const sel = filters[campo]
    if (sel.length && !sel.includes(valorDoCampo(d, campo))) return false
  }
  return true
}

/** Linhas que a tabela mostra: todos os filtros aplicados. Com `exceto`,
 *  aplica todos menos aquele campo — é o que os mini-gráficos usam: o gráfico
 *  "Por Marca" segue SDR/Closer/Funil/Fonte mas não colapsa na marca marcada. */
export function filtrarStageDeals(deals: StageDeal[], filters: StageDealsFilterState, exceto?: StageDealsCampo): StageDeal[] {
  return deals.filter(d => passa(d, filters, exceto))
}

/**
 * Opções de cada filtro, cruzadas com os OUTROS filtros ativos: a lista de
 * SDR só mostra quem aparece nas linhas que sobram depois de Marca/Funil/
 * Fonte/Closer, e assim por diante. O valor já marcado continua na lista
 * mesmo que não sobre linha (escape hatch pra conseguir desmarcar) — mesma
 * regra de `funilFilterOptions` na barra do dashboard.
 */
export function opcoesCruzadas(
  deals: StageDeal[], filters: StageDealsFilterState,
): Record<StageDealsCampo, string[]> {
  const out = {} as Record<StageDealsCampo, string[]>
  for (const campo of STAGE_DEALS_CAMPOS) {
    const vistos = new Set<string>(filters[campo])
    for (const d of deals) {
      if (!passa(d, filters, campo)) continue
      const v = valorDoCampo(d, campo)
      if (v) vistos.add(v)
    }
    out[campo] = ordenarOpcoes([...vistos])
  }
  return out
}

/**
 * Estado de filtro da lista de deals. Fica fora do painel pra quem monta o
 * drawer poder mostrar "X de Y deals" no próprio cabeçalho.
 */
export function useStageDealsFilters(deals: StageDeal[]) {
  const [filters, setFilters] = useState<StageDealsFilterState>(EMPTY_STAGE_DEALS_FILTERS)
  const options = useMemo(() => opcoesCruzadas(deals, filters), [deals, filters])
  const filtered = useMemo(() => filtrarStageDeals(deals, filters), [deals, filters])
  return { filters, setFilters, options, filtered }
}

export type StageDealsFilters = ReturnType<typeof useStageDealsFilters>
