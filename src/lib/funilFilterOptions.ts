import type { FunnelRow, TipoR1Filtro } from '@/lib/funnelTypes'
import type { PeriodWindow } from '@/lib/metrics'
import { STAGE_DATE_FIELD, STAGE_ORDER, isInWindow, origemAgendamentoDe } from '@/lib/metrics'
import { normalizeFonteMacro, normalizeSubFonte } from '@/lib/fonteMapping'
import { saiuDoTime } from '@/lib/equipe'

export interface FunilFilterOptionsInput {
  rows: FunnelRow[]
  win: PeriodWindow
  marcasParaEscopo: string[]
  fontes: string[]
  subFontes: string[]
  sdrs: string[]
  closers: string[]
  /** Tipo de R1 da barra. Omitido = 'todos'. Não tem lista de opções: só restringe as dos outros filtros. */
  tipoR1?: TipoR1Filtro
  /** Origem do agendamento da barra (`origemAgendamentoDe`). Omitido = sem restrição. */
  origensAgendamento?: string[]
  /** true no modo "Deals criados no período" (safra) — só o MQL conta como "na janela". */
  cohort: boolean
  /** Quem é do time (`equipeAtiva`): os outros nomes não aparecem nas opções de SDR e Closer. */
  equipe?: ReadonlySet<string>
}

export interface FunilFilterOptions {
  marcas: string[]
  fontes: string[]
  subFontes: string[]
  sdrs: string[]
  closers: string[]
  /** Origens do agendamento com negócio no recorte (vazio aparece como "SDR manual"). */
  origensAgendamento: string[]
}

/**
 * "Deal na janela" = alguma etapa dele (as 12 de STAGE_ORDER) aconteceu dentro
 * de `win`; no modo safra (`cohort`) só o MQL conta. É a regra que cruza as
 * opções dos filtros E a lista da Linha do Tempo — uma função só.
 */
export function dealNaJanela(row: FunnelRow, win: PeriodWindow, cohort: boolean): boolean {
  const campos = cohort ? (['data_novo_mql'] as const) : STAGE_ORDER.map(s => STAGE_DATE_FIELD[s])
  return campos.some(c => isInWindow(row[c] as string | null, win))
}

/**
 * Opções "estilo Excel" dos filtros de Marca, Fonte, Sub-fonte, SDR e Closer:
 * cada lista reflete os DEMAIS filtros já ativos + a janela de período, menos
 * o próprio filtro. "Deal na janela" = tem alguma data de etapa dentro de
 * `win` (ou só o MQL, no modo safra) — a mesma regra que popula o funil.
 * Compartilhado entre Visão Macro e Performance.
 */
export function funilFilterOptions(input: FunilFilterOptionsInput): FunilFilterOptions {
  const { rows, win, marcasParaEscopo, fontes, subFontes, sdrs, closers, cohort, equipe, tipoR1 = 'todos', origensAgendamento = [] } = input

  const subFonteDe = (r: FunnelRow) => normalizeSubFonte(r.utm_source, r.sub_fonte_crm)
  const fonteDe = (r: FunnelRow) => normalizeFonteMacro(r.fonte_macro)
  const naJanela = rows.filter(r =>
    (tipoR1 === 'todos' || (r.tipo_r1 ?? 'Individual') === tipoR1) && dealNaJanela(r, win, cohort))
  const okMarca = (r: FunnelRow) => !marcasParaEscopo.length || marcasParaEscopo.includes(r.marca ?? '')
  const okFonte = (r: FunnelRow) => !fontes.length || fontes.includes(fonteDe(r))
  const okSub = (r: FunnelRow) => !subFontes.length || subFontes.includes(subFonteDe(r))
  const okSdr = (r: FunnelRow) => !sdrs.length || sdrs.includes(r.nome_sdr ?? '')
  const okCloser = (r: FunnelRow) => !closers.length || closers.includes(r.nome_closer ?? '')
  const okOrigem = (r: FunnelRow) => !origensAgendamento.length || origensAgendamento.includes(origemAgendamentoDe(r))
  const uniq = (xs: string[]) => [...new Set(xs.filter(Boolean))]
  const doTime = (xs: string[]) => uniq(xs).filter(n => !saiuDoTime(n, equipe))

  const base = naJanela.filter(okOrigem)
  return {
    marcas: uniq(base.filter(r => okFonte(r) && okSub(r) && okSdr(r) && okCloser(r)).map(r => r.marca ?? '')),
    fontes: uniq(base.filter(r => okMarca(r) && okSub(r) && okSdr(r) && okCloser(r)).map(fonteDe)),
    subFontes: uniq(base.filter(r => okMarca(r) && okFonte(r) && okSdr(r) && okCloser(r)).map(subFonteDe)),
    sdrs: doTime(base.filter(r => okMarca(r) && okFonte(r) && okSub(r) && okCloser(r)).map(r => r.nome_sdr ?? '')),
    closers: doTime(base.filter(r => okMarca(r) && okFonte(r) && okSub(r) && okSdr(r)).map(r => r.nome_closer ?? '')),
    origensAgendamento: uniq(naJanela.filter(r => okMarca(r) && okFonte(r) && okSub(r) && okSdr(r) && okCloser(r)).map(origemAgendamentoDe)),
  }
}
