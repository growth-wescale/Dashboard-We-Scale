/**
 * ==========================================================================
 *  metrics.ts — camada única de contagem do funil de Vendas
 * ==========================================================================
 *
 * Antes desta camada cada aba reimplementava "contar SQL/SAL/Reunião/Venda"
 * do seu jeito, e os mesmos rótulos davam números diferentes. Aqui toda
 * contagem passa por um lugar só, parametrizada por três toggles:
 *
 *   salesMode    'deals'     nº de negócios ganhos
 *                'units'     soma de quantidade_unidades
 *
 *   funnelView   'stageDate' o deal conta se a data DA ETAPA cai no período
 *                'cohort'    o deal conta se o MQL dele cai no período
 *                            (safra), independente de quando atingiu a etapa
 *
 *   eventSource  'unique'    1x por deal/etapa/mês
 *                'passages'  todas as passagens, incluindo revisitas
 *
 * Contagens sobre a tabela flat (vw_funil_vendas) usam countStage/countSales.
 * Contagens de passagem usam countStageEvents sobre vw_funil_etapas_v2.
 *
 * Portado do dashboard Lovable. Ver
 * docs/superpowers/specs/2026-08-14-funil-vendas-supabase-design.md
 */

import { normalizeMarcaRaw } from '@/constants/brands'
import { toLocalDate, toLocalYearMonth } from '@/lib/dateUtils'
import { normalizeFonteMacro, normalizeSubFonte } from '@/lib/fonteMapping'
import type { FunnelRow, OrigemComercial, TipoR1Filtro } from '@/lib/funnelTypes'

/* ── Toggles ─────────────────────────────────────────────────────────────── */

export type { OrigemComercial } from '@/lib/funnelTypes'

export type SalesMode = 'deals' | 'units'
export type FunnelView = 'stageDate' | 'cohort'
export type EventSource = 'unique' | 'passages'

export interface ViewModes {
  salesMode: SalesMode
  funnelView: FunnelView
  eventSource: EventSource
}

export const DEFAULT_VIEW_MODES: ViewModes = {
  salesMode: 'deals',
  funnelView: 'stageDate',
  eventSource: 'unique',
}

/* ── Janela de período ───────────────────────────────────────────────────── */

export interface PeriodWindow {
  /** Conjunto de 'YYYY-MM'. Vazio = qualquer mês. */
  activePeriods: Set<string>
  dateRange: { from: string; to: string } | null
  /**
   * União de ranges (multi-seleção de período: vários meses/trimestres/anos
   * não necessariamente contíguos). Cada range já vem truncado em "hoje"
   * individualmente quando é o período em curso — ver `rangeForPeriod`.
   * Prioridade sobre `dateRange` quando presente.
   */
  ranges: { from: string; to: string }[] | null
}

export function toWindow(
  activePeriods?: Set<string> | null,
  dateRange?: { from: string; to: string } | null,
  ranges?: { from: string; to: string }[] | null,
): PeriodWindow {
  return {
    activePeriods: activePeriods ?? new Set<string>(),
    dateRange: dateRange ?? null,
    ranges: ranges ?? null,
  }
}

/** A data cai na janela? Sempre avaliada em horário de Brasília. */
export function isInWindow(dateStr: string | null | undefined, win: PeriodWindow): boolean {
  if (win.ranges && win.ranges.length > 0) {
    const d = toLocalDate(dateStr)
    return !!d && win.ranges.some(r => d >= r.from && d <= r.to)
  }
  if (win.dateRange) {
    const d = toLocalDate(dateStr)
    return !!d && d >= win.dateRange.from && d <= win.dateRange.to
  }
  const ym = toLocalYearMonth(dateStr)
  return !!ym && (win.activePeriods.size === 0 || win.activePeriods.has(ym))
}

/* ── Catálogo de etapas ──────────────────────────────────────────────────── */

/** Etapa canônica -> coluna de data em vw_funil_vendas. */
export const STAGE_DATE_FIELD = {
  'MQL': 'data_novo_mql',
  'Tentando Contato': 'data_tentando_contato',
  'Contato Efetivo': 'data_contato_efetivo',
  'Interesse Reunião': 'data_interesse_reuniao',
  'Conexão': 'data_conexao',
  'Reunião Agendada SQL': 'data_agendamento_reuniao_sql',
  'Diagnóstico': 'data_reuniao_realizada',
  'SAL': 'data_sal',
  'Oportunidade COF': 'data_oportunidade',
  'Comitê': 'data_comite',
  'Pré-Contrato': 'data_pre_contrato',
  'Fechamento': 'data_venda',
  // Fora da sequência do funil: o deal volta dela para o fluxo normal.
  'No Show': 'data_no_show',
} as const

export type StageKey = keyof typeof STAGE_DATE_FIELD

/** As 12 etapas do funil, na ordem. 'No Show' fica de fora de propósito. */
export const STAGE_ORDER: StageKey[] = [
  'MQL',
  'Tentando Contato',
  'Contato Efetivo',
  'Interesse Reunião',
  'Conexão',
  'Reunião Agendada SQL',
  'Diagnóstico',
  'SAL',
  'Oportunidade COF',
  'Comitê',
  'Pré-Contrato',
  'Fechamento',
]

/** Rótulo curto para a UI (a barra do funil não comporta o nome canônico). */
export const STAGE_LABEL: Record<StageKey, string> = {
  'MQL': 'MQL',
  'Tentando Contato': 'Tentando contato',
  'Contato Efetivo': 'Contato efetivo',
  'Interesse Reunião': 'Interesse reunião',
  'Conexão': 'Conexão',
  'Reunião Agendada SQL': 'SQL',
  'Diagnóstico': 'Diagnóstico',
  'SAL': 'SAL',
  'Oportunidade COF': 'Oportunidade · COF',
  'Comitê': 'Comitê',
  'Pré-Contrato': 'Pré-Contrato',
  'Fechamento': 'Fechamento',
  'No Show': 'No-show',
}

/**
 * "MQL" só faz sentido pra lead qualificado que chega do Marketing (Inbound).
 * Na visão Prospecção Ativa / Outbound o topo do funil é só "Lead". Decisão do
 * Junior em 08/09 — vale pra todo rótulo visível das abas de Vendas.
 */
export function mqlWord(origem: OrigemComercial, plural = false): string {
  const base = origem === 'Prospecção Ativa' ? 'Lead' : 'MQL'
  return plural ? `${base}s` : base
}

/** STAGE_LABEL com a troca MQL→Lead aplicada conforme a origem comercial. */
export function stageLabel(stage: StageKey, origem: OrigemComercial): string {
  return stage === 'MQL' ? mqlWord(origem) : STAGE_LABEL[stage]
}

const COHORT_ROOT_FIELD = STAGE_DATE_FIELD['MQL']

/**
 * Quem é o "dono" do deal na etapa, pro popup de detalhe.
 *
 * nome_closer é preenchido assim que o deal troca de mãos e fica assim daí
 * pra frente — inclusive olhando pra uma etapa antiga, de quando ainda era
 * só do SDR. Sem essa distinção, o popup de "Contato Efetivo" (etapa do SDR)
 * mostra Closers como responsáveis, o que não faz sentido pra quem lê.
 */
export function stageOwnerRole(stage: StageKey): 'sdr' | 'closer' {
  const idx = STAGE_ORDER.indexOf(stage)
  const idxDiagnostico = STAGE_ORDER.indexOf('Diagnóstico')
  return idx >= 0 && idx >= idxDiagnostico ? 'closer' : 'sdr'
}

/**
 * Rótulos crus que aparecem em `etapa_funil` e em `etapa_canonica`.
 * O RD guarda o SLA no nome da etapa ("Diagnóstico (1 dia)"), então sem este
 * mapa o modo "Funil Atual" não casaria nenhuma etapa.
 */
const STAGE_ALIASES: Record<string, StageKey> = {
  'Novo MQL': 'MQL',
  'Novos Leads': 'MQL',
  'Leads': 'MQL',
  'Tentando Contato (Cadência)': 'Tentando Contato',
  'SQL': 'Reunião Agendada SQL',
  'Reunião Agendada': 'Reunião Agendada SQL',
  'Reuniões Agendadas (SQL)': 'Reunião Agendada SQL',
  'No Show / Reagendamento': 'No Show',
  'Reunião Realizada': 'Diagnóstico',
  'Reuniões Realizadas': 'Diagnóstico',
  'Diagnóstico (1 dia)': 'Diagnóstico',
  'Negociação SAL': 'SAL',
  'Negociação SAL (7 dias)': 'SAL',
  'Oportunidade': 'Oportunidade COF',
  'Oportunidade COF (7 dias)': 'Oportunidade COF',
  'Comite': 'Comitê',
  'Comitê (5 dias)': 'Comitê',
  'Pré Contrato': 'Pré-Contrato',
  'Pre-Contrato': 'Pré-Contrato',
  'Pré Contrato (5 dias)': 'Pré-Contrato',
  'Documentação': 'Pré-Contrato',
  'Ganho': 'Fechamento',
  'Vendida': 'Fechamento',
  'Venda': 'Fechamento',
}

/**
 * Etapas que não existem no funil de uma marca no RD. Com SÓ essa marca
 * selecionada, a etapa some do funil em vez de aparecer zerada (pedido do
 * Junior, 21/09). Com 2+ marcas continua aparecendo — as outras têm a etapa.
 * Chave = marca canônica (`BRAND_LIST[].marca`).
 */
const ETAPAS_AUSENTES_POR_MARCA: Record<string, readonly StageKey[]> = {
  // Funil Odonto Legacy: Novos Leads → Tentando Contato → Contato Efetivo →
  // Interesse Reunião → Conexão → Reunião Agendada → Diagnóstico →
  // Negociação SAL → Documentação. Interesse Reunião e Conexão existem desde
  // 30/09/2026 (antes disso ficam zeradas no histórico da marca).
  // Desde a migração dos funis (24/10/2026) o deal Legacy segue pelo Closer e
  // passa pelo Comitê como as outras marcas: nenhuma etapa escondida.
  'Odonto Scale': [],
}

/** `stages` sem as etapas que não existem no funil, quando há 1 marca só selecionada. */
export function etapasDaMarca(stages: readonly StageKey[], marcas: readonly (string | null | undefined)[]): StageKey[] {
  if (marcas.length !== 1) return [...stages]
  const ausentes = ETAPAS_AUSENTES_POR_MARCA[normalizeMarcaRaw(marcas[0]) ?? '']
  return ausentes ? stages.filter(s => !ausentes.includes(s)) : [...stages]
}

/** Resolve rótulo qualquer para etapa canônica, ou null se desconhecido. */
export function resolveStage(label: string | null | undefined): StageKey | null {
  if (!label) return null
  if (label in STAGE_DATE_FIELD) return label as StageKey
  return STAGE_ALIASES[label] ?? null
}

/* ── Vendas ──────────────────────────────────────────────────────────────── */

/**
 * Trava de venda: só é venda se o estado atual é 'Ganho'.
 * `data_venda` sozinha não basta — deals perdidos depois de um ganho
 * revertido mantêm a data preenchida.
 */
export function isSale(row: Pick<FunnelRow, 'status_atual'>): boolean {
  return row.status_atual === 'Ganho'
}

/** Unidades de um deal ganho. Nulo, zero ou negativo contam como 1. */
export function saleUnits(row: Pick<FunnelRow, 'quantidade_unidades'>): number {
  const q = Number(row.quantidade_unidades)
  return Number.isFinite(q) && q > 0 ? q : 1
}

function saleInWindow(r: FunnelRow, win: PeriodWindow, modes: ViewModes): boolean {
  if (modes.funnelView === 'cohort') {
    // Safra: MQL no período E venda concretizada (em qualquer data).
    return isInWindow(r[COHORT_ROOT_FIELD], win) && !!r.data_venda
  }
  return isInWindow(r.data_venda, win)
}

export function countSales(
  rows: FunnelRow[],
  win: PeriodWindow,
  modes: ViewModes,
  extra?: (r: FunnelRow) => boolean,
): number {
  let acc = 0
  for (const r of rows) {
    if (!isSale(r)) continue
    if (!saleInWindow(r, win, modes)) continue
    if (extra && !extra(r)) continue
    acc += modes.salesMode === 'units' ? saleUnits(r) : 1
  }
  return acc
}

/** Faturamento das vendas na janela. Não depende de salesMode. */
export function sumRevenue(
  rows: FunnelRow[],
  win: PeriodWindow,
  modes: ViewModes = DEFAULT_VIEW_MODES,
  extra?: (r: FunnelRow) => boolean,
): number {
  let acc = 0
  for (const r of rows) {
    if (!isSale(r)) continue
    if (!saleInWindow(r, win, modes)) continue
    if (extra && !extra(r)) continue
    acc += Number(r.valor_contrato ?? 0) || 0
  }
  return acc
}

/* ── Perdas ──────────────────────────────────────────────────────────────── */

/** Só é perda se o estado atual é 'Perdido'. Cada ciclo carrega seu próprio desfecho. */
export function isLoss(row: Pick<FunnelRow, 'status_atual'>): boolean {
  return row.status_atual === 'Perdido'
}

/**
 * Deals perdidos na janela — mesmo toggle stageDate/cohort de countSales.
 *
 * Safra (cohort): MQL no período E perdido em qualquer data. Ciclo reaberto
 * (ciclo 2+) que não passou de novo por Novo MQL não tem MQL próprio: herda o
 * MQL mais antigo do mesmo negócio entre as linhas recebidas (mesma regra do
 * `mqlEfetivo` dos cards de leadtime). Sem isso, a perda depois da reabertura
 * sumia da safra e só a perda antiga aparecia.
 */
export function rowsInLoss(
  rows: FunnelRow[],
  win: PeriodWindow,
  modes: ViewModes,
): FunnelRow[] {
  if (modes.funnelView !== 'cohort') {
    return rows.filter(r => isLoss(r) && isInWindow(r.data_perdido, win))
  }
  const primeiroMql = new Map<string, string>()
  for (const r of rows) {
    const mql = r[COHORT_ROOT_FIELD]
    if (!mql) continue
    const atual = primeiroMql.get(r.id_lead)
    if (!atual || mql < atual) primeiroMql.set(r.id_lead, mql)
  }
  return rows.filter(r => {
    if (!isLoss(r) || !r.data_perdido) return false
    const mql = r[COHORT_ROOT_FIELD] ?? (r.ciclo > 1 ? primeiroMql.get(r.id_lead) : undefined) ?? null
    return isInWindow(mql, win)
  })
}

/* ── Contagem por etapa (tabela flat) ────────────────────────────────────── */

/** Este deal conta nesta etapa, nesta janela? */
export function matchesStage(
  r: FunnelRow,
  stage: StageKey,
  win: PeriodWindow,
  modes: ViewModes,
): boolean {
  if (stage === 'Fechamento') return isSale(r) && saleInWindow(r, win, modes)

  const field = STAGE_DATE_FIELD[stage]
  if (modes.funnelView === 'cohort') {
    return isInWindow(r[COHORT_ROOT_FIELD], win) && !!r[field]
  }
  return isInWindow(r[field], win)
}

export function countStage(
  rows: FunnelRow[],
  stage: StageKey,
  win: PeriodWindow,
  modes: ViewModes,
  extra?: (r: FunnelRow) => boolean,
): number {
  // Fechamento é venda: delega para respeitar salesMode e a trava de Ganho.
  if (stage === 'Fechamento') return countSales(rows, win, modes, extra)

  let acc = 0
  for (const r of rows) {
    if (extra && !extra(r)) continue
    if (matchesStage(r, stage, win, modes)) acc += 1
  }
  return acc
}

/** Mesma regra de countStage, devolvendo as linhas (para drawers de detalhe). */
export function rowsInStage(
  rows: FunnelRow[],
  stage: StageKey,
  win: PeriodWindow,
  modes: ViewModes,
  extra?: (r: FunnelRow) => boolean,
): FunnelRow[] {
  return rows.filter(r => (!extra || extra(r)) && matchesStage(r, stage, win, modes))
}

/**
 * Identidade de uma linha do funil.
 * `id_lead` não é único: um deal reciclado tem ciclo 1 e ciclo 2.
 */
export function dealKey(r: { id_lead?: unknown; ciclo?: unknown }): string {
  return `${String(r.id_lead ?? '')}::${String(r.ciclo ?? 1)}`
}

/**
 * Filtro de evento pelo recorte da barra: o evento só conta se o CICLO dele
 * (deal + ciclo) estiver entre as linhas filtradas de `vw_funil_vendas`.
 *
 * Por ciclo, não por deal: SDR, Closer e Fonte são atributos do ciclo. Um deal
 * reciclado pode ter o ciclo 1 da Xayane e o ciclo 3 da Sarah — casando só por
 * `id_lead`, os eventos do ciclo da Sarah entravam no card da Xayane (set/26:
 * SQL 27 no card × 25 na tabela e no popup). Sem filtro de pessoa não muda nada:
 * medido em Inbound desde jul/26, todo evento tem o ciclo dele na view.
 */
export function noEscopoDoCiclo(scoped: FunnelRow[]): (e: FunnelEventRow) => boolean {
  const chaves = new Set(scoped.map(r => dealKey(r)))
  // Linhas recortadas para o filtro de SDR (autoagendamento): o evento depois do
  // corte não é da SDR filtrada, então sai — mesmo que o ciclo esteja no escopo.
  const cortados = new Set(scoped.filter(r => r._cortadoParaSdr).map(r => dealKey(r)))
  return e => {
    const k = dealKey({ id_lead: e.id_deal, ciclo: e.ciclo })
    return chaves.has(k) && !(e.credita_sdr === false && cortados.has(k))
  }
}

/** Datas de etapa de uma linha que o recorte de crédito do SDR apaga depois do corte. */
const CAMPOS_DATA_ETAPA = [...new Set<keyof FunnelRow>([
  ...(Object.values(STAGE_DATE_FIELD) as (keyof FunnelRow)[]),
  'data_no_show', 'data_venda', 'data_perdido',
])]

/**
 * Autoagendamento com filtro de SDR (07/12/2026): a linha continua no recorte
 * (o MQL é da SDR), mas tudo que aconteceu a partir de `sdr_sem_credito_desde`
 * não é dela. Devolve cópias dessas linhas com essas datas em `null` e
 * `_cortadoParaSdr`, para cards, funil e popups fecharem com a linha da SDR na
 * tabela. Sem filtro de SDR devolve `rows` como veio (quem não tem SDR não perde nada).
 */
export function recortarCreditoSdr(rows: FunnelRow[], sdrs: readonly string[]): FunnelRow[] {
  if (!sdrs.length) return rows
  return rows.map(r => {
    const corte = r.sdr_sem_credito_desde ? Date.parse(r.sdr_sem_credito_desde) : NaN
    if (Number.isNaN(corte)) return r
    const copia: FunnelRow = { ...r, _cortadoParaSdr: true }
    const alvo = copia as unknown as Record<string, unknown>
    for (const campo of CAMPOS_DATA_ETAPA) {
      const v = alvo[campo]
      if (typeof v === 'string' && Date.parse(v) >= corte) alvo[campo] = null
    }
    return copia
  })
}

/** Ciclos cuja safra (MQL) cai na janela — base do modo coorte. */
export function cohortKeys(
  rows: FunnelRow[],
  win: PeriodWindow,
  extra?: (r: FunnelRow) => boolean,
): Set<string> {
  const keys = new Set<string>()
  for (const r of rows) {
    if (extra && !extra(r)) continue
    if (!isInWindow(r[COHORT_ROOT_FIELD], win)) continue
    if (r.id_lead != null) keys.add(dealKey(r))
  }
  return keys
}

/**
 * Conversão entre duas etapas.
 *
 * A taxa pode passar de 100%: o funil não é monotônico porque deals pulam
 * etapas (em agosto/26, Pré-Contrato teve 3 e Comitê 2). Quem consome não
 * deve tratar isso como erro.
 */
export function conversion(
  rows: FunnelRow[],
  from: StageKey,
  to: StageKey,
  win: PeriodWindow,
  modes: ViewModes,
  extra?: (r: FunnelRow) => boolean,
): { num: number; den: number; taxa: number | null } {
  const den = countStage(rows, from, win, modes, extra)
  const num = countStage(rows, to, win, modes, extra)
  return { num, den, taxa: den > 0 ? (num / den) * 100 : null }
}

/* ── Contagem por etapa (eventos / passagens) ────────────────────────────── */

/** Linha mínima de vw_funil_etapas_v2. */
export interface FunnelEventRow {
  id_deal: string | number | null
  dia: string | null
  etapa_canonica: string | null
  /** Etapa crua do RD. Necessária para as etapas com regra por funil. */
  id_etapa?: string | null
  nome_funil?: string | null
  ciclo?: number | null
  /**
   * Marca do DEAL (deal_snapshot, com fallback do funil Odonto Legacy) — não a
   * marca do evento, que não é confiável. Só serve para a regra de funil
   * obrigatório de "Reunião Agendada SQL"; o recorte por marca continua vindo
   * de `vw_funil_vendas` (noEscopoDoCiclo).
   */
  marca_deal?: string | null
  /**
   * Primeira passagem do deal pela etapa no mês, segundo o banco.
   *
   * NÃO usar para deduplicar: a partição é (deal, etapa_canonica, mês), sem
   * separar funil. Nas etapas com regra por funil o rn=1 pode ser justamente o
   * evento que a regra descarta, e o deal sumiria. A unicidade é calculada
   * aqui, depois de aplicar a regra — ver eventsInStage.
   */
  rn_deal_etapa_mes?: number | null
  /**
   * false = evento do ciclo depois do corte do autoagendamento: não credita o SDR
   * (ler por `eventoCreditaSdr`). true/nulo = credita como sempre.
   */
  credita_sdr?: boolean | null
  /**
   * Regra do SQL no autoagendamento (só em ciclo com corte): true = entrada na
   * "Reunião Agendada SQL" do SDR, que conta como o agendamento; false = entrada
   * na do Closer que só confirma essa (não conta de novo); nulo = regra de sempre.
   */
  sql_conta?: boolean | null
}

/**
 * Etapas que só contam num funil específico.
 *
 * "Reunião Agendada SQL" existe no funil do SDR e no do Closer. Quando o SDR
 * agenda, o negócio migra para o Closer e a MESMA reunião gera dois eventos —
 * o que inflava o SQL de 71 para 144. Regra do negócio: vale a etapa do Closer;
 * duas reuniões só quando o deal reentra nela.
 *
 * Exceção (Junior, 21/09/2026): **Odonto Legacy** agenda no próprio funil
 * (68b84341646c55001ed64e4f, que já se chamou "Odonto Scale"). Para deal
 * dessa marca, conta a "Reunião Agendada" de lá — e a do Closer NÃO conta
 * (no histórico, as passagens de deal Legacy pelo Closer são ida-e-volta
 * de minutos, não uma segunda reunião).
 */
const ETAPA_SQL_CLOSER = '69b1badfe1def700137f1b89'
// Scale Partner (ex-"Eventos"): o SDR agenda e o deal fica nesse funil, sem
// handoff pro Closer — então não há evento duplicado a descartar.
const ETAPA_SQL_SCALE_PARTNER = '6a99b99218a2bb002df8ec61'
const ETAPA_SQL_ODONTO_LEGACY = '68b84341646c55001ed64e53'
// Funil de teste (testes de marca nova, ex. Kebabs desde 17/11/2026): o SDR agenda no próprio
// funil e o deal não vai pro Closer. Só entra no dashboard deal de marca liberada em
// `dashboard_funil_teste_marca`, então aceitar a etapa aqui não puxa deal de teste.
const ETAPA_SQL_FUNIL_TESTE = '6abf237651c2d6002056f0b2'
/**
 * Ids das etapas de agendamento (Closer, Scale Partner, Odonto Legacy). Servem
 * pra reconhecer a etapa quando o RD a renomeia e o nome sai do catálogo — ex.:
 * a do Scale Partner virou "Negociação" (rd_funis_etapas desatualizada).
 */
export const IDS_ETAPA_SQL: readonly string[] = [ETAPA_SQL_CLOSER, ETAPA_SQL_SCALE_PARTNER, ETAPA_SQL_ODONTO_LEGACY, ETAPA_SQL_FUNIL_TESTE]
/**
 * Migração dos funis de marca (24/10/2026): a partir deste dia o Odonto Legacy
 * agenda no SDR e o deal segue pro Closer, como as outras marcas. Evento
 * anterior ao corte segue a regra de 21/09 (só a etapa do funil Legacy);
 * evento sem data (modo Atual) aceita as duas.
 */
export const CORTE_ODONTO_LEGACY = '2026-10-24'

function isOdontoLegacy(marca: string | null | undefined): boolean {
  return normalizeMarcaRaw(marca) === 'Odonto Scale'
}

/** Ids de etapa aceitos para contar `stage`, dada a marca do deal e o dia do evento. `undefined` = sem trava. */
function idsEtapaObrigatoria(stage: StageKey | null, marca: string | null | undefined, dia?: string | null): readonly string[] | undefined {
  if (stage !== 'Reunião Agendada SQL') return undefined
  if (!isOdontoLegacy(marca)) return [ETAPA_SQL_CLOSER, ETAPA_SQL_SCALE_PARTNER, ETAPA_SQL_FUNIL_TESTE]
  const antesDoCorte = !!dia && (toLocalDate(dia) ?? dia) < CORTE_ODONTO_LEGACY
  return antesDoCorte ? [ETAPA_SQL_ODONTO_LEGACY] : [ETAPA_SQL_ODONTO_LEGACY, ETAPA_SQL_CLOSER, ETAPA_SQL_SCALE_PARTNER, ETAPA_SQL_FUNIL_TESTE]
}

/** "Reunião Agendada SQL" do funil do SDR: só conta no ciclo de autoagendamento (sql_conta / corte). */
const ETAPA_SQL_SDR = '69380917e00ed10014daaa68'

/**
 * A etapa não tem trava de funil, ou o id é um dos permitidos para a marca (e o dia, se houver).
 * `sqlConta` (do banco, só em ciclo de autoagendamento) decide antes da trava:
 * true conta, false não conta, nulo segue a regra de sempre.
 */
function etapaPermitida(stage: StageKey | null, idEtapa: string | null | undefined, marca: string | null | undefined, dia?: string | null, sqlConta?: boolean | null): boolean {
  if (stage === 'Reunião Agendada SQL' && sqlConta != null) return sqlConta
  const ids = idsEtapaObrigatoria(stage, marca, dia)
  return !ids || (!!idEtapa && ids.includes(idEtapa))
}

/**
 * Etapa canônica CORRENTE de um deal, para o modo "Funil Atual".
 *
 * Vai além de `resolveStage(etapa_funil)`: quando a etapa tem regra de funil
 * obrigatório ("Reunião Agendada SQL" — Closer ou Scale Partner; no Odonto
 * Legacy, o próprio funil), o deal só conta nela se `id_etapa_atual` (etapa
 * corrente no RD) for uma das permitidas para a marca dele. Um deal parado na
 * "Reunião Agendada SQL" do SDR resolve para `null` e não entra nessa etapa
 * do funil macro — mesma regra que `eventsInStage` aplica no histórico.
 */
export function currentStage(
  row: Pick<FunnelRow, 'etapa_funil' | 'id_etapa_atual'> & Partial<Pick<FunnelRow, 'marca' | 'sdr_sem_credito_desde'>>,
): StageKey | null {
  const stage = resolveStage(row.etapa_funil)
  if (!stage) return null
  // Autoagendamento: o lead agendou sozinho e o negócio está na SQL do SDR esperando
  // confirmação — já é o agendamento (07/12/2026).
  if (stage === 'Reunião Agendada SQL' && row.sdr_sem_credito_desde && row.id_etapa_atual === ETAPA_SQL_SDR) return stage
  return etapaPermitida(stage, row.id_etapa_atual, row.marca) ? stage : null
}

export interface EventCountOptions {
  extra?: (e: FunnelEventRow) => boolean
  /** Safra: quando em modo coorte, conta só eventos destes deals. */
  cohortIds?: Set<string> | null
}

export function countStageEvents(
  events: FunnelEventRow[],
  stageLabel: string,
  win: PeriodWindow,
  modes: ViewModes,
  optsOrExtra?: EventCountOptions | ((e: FunnelEventRow) => boolean),
): number {
  return eventsInStage(events, stageLabel, win, modes, optsOrExtra).length
}

/**
 * Eventos que contam numa etapa, na janela.
 *
 * No modo 'unique' a deduplicação é feita aqui, por (deal, ciclo, mês), DEPOIS
 * de aplicar todos os filtros — inclusive a regra de funil. Por construção,
 * 'passages' nunca devolve menos linhas que 'unique'.
 */
export function eventsInStage(
  events: FunnelEventRow[],
  stageLabel: string,
  win: PeriodWindow,
  modes: ViewModes,
  optsOrExtra?: EventCountOptions | ((e: FunnelEventRow) => boolean),
): FunnelEventRow[] {
  const opts: EventCountOptions =
    typeof optsOrExtra === 'function' ? { extra: optsOrExtra } : (optsOrExtra ?? {})
  const cohort = modes.funnelView === 'cohort' ? (opts.cohortIds ?? null) : null
  const alvo = resolveStage(stageLabel)

  const elegiveis = events.filter(e => {
    if (resolveStage(e.etapa_canonica) !== alvo) return false
    if (!etapaPermitida(alvo, e.id_etapa, e.marca_deal, e.dia, e.sql_conta)) return false
    if (cohort) {
      if (!cohort.has(dealKey({ id_lead: e.id_deal, ciclo: e.ciclo }))) return false
    } else if (!isInWindow(e.dia, win)) return false
    if (opts.extra && !opts.extra(e)) return false
    return true
  })

  if (modes.eventSource === 'passages') return elegiveis

  const vistos = new Set<string>()
  return elegiveis.filter(e => {
    const chave = `${dealKey({ id_lead: e.id_deal, ciclo: e.ciclo })}::${toLocalYearMonth(e.dia) ?? '?'}`
    if (vistos.has(chave)) return false
    vistos.add(chave)
    return true
  })
}

/* ── Deals por trás do clique numa etapa (drawer de detalhe) ────────────── */

export interface StageDeal {
  row: FunnelRow
  /** Data em que este deal contou nesta etapa — null quando não há uma (raro). */
  dataEtapa: string | null
}

/**
 * Deals por trás do número mostrado numa etapa do funil. Espelha exatamente
 * a mesma regra usada para contar — Fechamento pela trava de venda, Atual
 * pela etapa corrente do deal, Performance pelo histórico de eventos — para
 * que o popup nunca mostre uma lista diferente do que gerou o número.
 */
export function dealsInStage(
  scoped: FunnelRow[],
  events: FunnelEventRow[],
  stage: StageKey,
  win: PeriodWindow,
  modes: ViewModes,
  modo: 'performance' | 'atual',
): StageDeal[] {
  if (stage === 'Fechamento') {
    return rowsInStage(scoped, 'Fechamento', win, modes).map(row => ({ row, dataEtapa: row.data_venda }))
  }

  if (modo === 'atual') {
    return scoped
      .filter(r => r.eh_ciclo_atual && r.status_atual === 'Em andamento' && currentStage(r) === stage)
      .map(row => ({ row, dataEtapa: row[STAGE_DATE_FIELD[stage]] }))
  }

  const byKey = new Map(scoped.map(r => [dealKey(r), r]))
  const safra = modes.funnelView === 'cohort' ? cohortKeys(scoped, win) : null

  const eventosNaEtapa = eventsInStage(events, stage, win, modes, {
    cohortIds: safra,
    extra: noEscopoDoCiclo(scoped),
  })

  const out: StageDeal[] = []
  for (const e of eventosNaEtapa) {
    const row = byKey.get(dealKey({ id_lead: e.id_deal, ciclo: e.ciclo }))
    if (row) out.push({ row, dataEtapa: e.dia })
  }
  return out
}

/**
 * Passagens "a mais" numa etapa: a partir da 2ª passagem do deal/ciclo no
 * mesmo mês, cada uma conta como 1 repetido. Espelha a mesma chave de
 * deduplicação de `eventsInStage` no modo 'unique' — repetidos = passagens
 * menos únicos, por construção.
 *
 * Sempre avalia em modo Passagens, não importa o `eventSource` do `modes`
 * recebido: repetido é uma pergunta sobre o histórico de eventos, não sobre
 * o toggle de quem chamou. Fechamento não é passagem (é a trava de venda),
 * então nunca tem repetido.
 */
export function repeatedDealsInStage(
  scoped: FunnelRow[],
  events: FunnelEventRow[],
  stage: StageKey,
  win: PeriodWindow,
  modes: ViewModes,
): StageDeal[] {
  if (stage === 'Fechamento') return []

  const byKey = new Map(scoped.map(r => [dealKey(r), r]))
  const safra = modes.funnelView === 'cohort' ? cohortKeys(scoped, win) : null

  const passagens = eventsInStage(events, stage, win, { ...modes, eventSource: 'passages' }, {
    cohortIds: safra,
    extra: noEscopoDoCiclo(scoped),
  })

  const vistos = new Set<string>()
  const out: StageDeal[] = []
  for (const e of passagens) {
    const chave = `${dealKey({ id_lead: e.id_deal, ciclo: e.ciclo })}::${toLocalYearMonth(e.dia) ?? '?'}`
    if (!vistos.has(chave)) {
      vistos.add(chave)
      continue
    }
    const row = byKey.get(dealKey({ id_lead: e.id_deal, ciclo: e.ciclo }))
    if (row) out.push({ row, dataEtapa: e.dia })
  }
  return out
}

export interface RepeatedDealGroup {
  row: FunnelRow
  stage: StageKey
  /** Quantas passagens extras (além da primeira) esse deal teve nesta etapa. */
  vezes: number
  /** Data da passagem repetida mais recente. */
  ultimaData: string | null
}

/**
 * Agrupa a saída de `repeatedDealsInStage` por deal — um deal com 3 passagens
 * gera 2 linhas em `deals` (uma por passagem extra); aqui vira 1 grupo com
 * `vezes: 2`, pra quem vê o popup saber quantas vezes cada deal repetiu sem
 * ter que contar linha.
 */
export function groupRepeatedDeals(deals: StageDeal[], stage: StageKey): RepeatedDealGroup[] {
  const porDeal = new Map<string, RepeatedDealGroup>()
  for (const d of deals) {
    const key = dealKey(d.row)
    const grupo = porDeal.get(key)
    if (!grupo) {
      porDeal.set(key, { row: d.row, stage, vezes: 1, ultimaData: d.dataEtapa })
    } else {
      grupo.vezes += 1
      if (d.dataEtapa && (!grupo.ultimaData || d.dataEtapa > grupo.ultimaData)) grupo.ultimaData = d.dataEtapa
    }
  }
  return [...porDeal.values()]
}

/* ── Escopo (filtros) ────────────────────────────────────────────────────── */

export interface ScopeOptions {
  /** Motor comercial. Omitido = as duas origens passam. */
  origem?: OrigemComercial
  marcas?: string[]
  /** Valores de fonte_macro. */
  fontes?: string[]
  /** Sub-fontes normalizadas (grupo de utm_source ou valor cru do "Sub-Fonte" do RD) — ver fonteMapping. */
  subFontes?: string[]
  sdrs?: string[]
  closers?: string[]
  /** Tipo de R1. Omitido ou 'todos' = sem restrição; linha sem valor conta como 'Individual'. */
  tipoR1?: TipoR1Filtro
  /** Origem do agendamento (`origemAgendamentoDe`). Vazio = sem restrição. */
  origensAgendamento?: string[]
}

/** Valor do campo "Origem do Agendamento" do negócio; vazio conta como "SDR manual" (Junior, 07/12/2026). */
export function origemAgendamentoDe(r: Pick<FunnelRow, 'origem_agendamento'>): string {
  return r.origem_agendamento?.trim() || 'SDR manual'
}

/** Predicado de escopo reutilizável. Lista vazia = sem restrição. */
export function buildScopeFilter(opts: ScopeOptions): (r: FunnelRow) => boolean {
  const { origem, marcas = [], fontes = [], subFontes = [], sdrs = [], closers = [], tipoR1 = 'todos', origensAgendamento = [] } = opts
  return (r: FunnelRow) => {
    // A view já entrega COALESCE(..., 'Inbound'); o fallback aqui é para a
    // linha nunca sumir dos dois lados do toggle se algum dia vier nula.
    if (origem && (r.origem_comercial ?? 'Inbound') !== origem) return false
    if (marcas.length && !marcas.includes(r.marca ?? '')) return false
    if (fontes.length && !fontes.includes(normalizeFonteMacro(r.fonte_macro))) return false
    if (subFontes.length && !subFontes.includes(normalizeSubFonte(r.utm_source, r.sub_fonte_crm))) return false
    if (sdrs.length && !sdrs.includes(r.nome_sdr ?? '')) return false
    if (closers.length && !closers.includes(r.nome_closer ?? '')) return false
    if (tipoR1 !== 'todos' && (r.tipo_r1 ?? 'Individual') !== tipoR1) return false
    if (origensAgendamento.length && !origensAgendamento.includes(origemAgendamentoDe(r))) return false
    return true
  }
}
