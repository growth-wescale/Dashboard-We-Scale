/**
 * Relatório Clara × bot: quem entra na conta e em que grupo.
 * Desenho: docs/superpowers/specs/2026-12-17-relatorio-clara-vs-bot-design.md (5.1 a 5.5)
 *
 * Módulo puro. Recebe as linhas de `vw_funil_vendas` e os eventos de
 * `vw_funil_etapas_v2` (bases ao vivo) e a `vw_clara_lead` (quem abriu a conversa)
 * e devolve um lead por negócio, já no grupo bot / Clara / fora.
 */

import { DIAS_REUNIAO, DIAS_SQL, HORAS_ABERTURA, type CorteMarca } from '@/constants/claraCortes'
import { DEFAULT_VIEW_MODES, eventsInStage, toWindow, type FunnelEventRow } from '@/lib/metrics'
import { ehDuplicado, somarDias } from '@/lib/relatorioMarca'
import { toLocalDate } from '@/lib/dateUtils'
import type { FunnelRow } from '@/lib/funnelTypes'

/** Linha de `vw_clara_lead` (lida pela RPC `clara_leads_json`). */
export interface ClaraLeadRow {
  id_deal: string
  criado_em: string | null
  aberto_por: 'clara' | 'bot' | 'nenhum'
  aberto_em: string | null
  motivo_sem_abertura: string | null
  tinha_negocio_antes: boolean
  handoff_em: string | null
  handoff_motivo: string | null
  ligacao_ia_em: string | null
}

export type Canal = 'Meta · formulário' | 'Meta · anúncio' | 'Google' | 'Outros'

export type Grupo = 'bot' | 'clara' | 'fora'
export type MotivoFora =
  | 'nao_novo' | 'transicao' | 'bot_depois_do_corte' | 'sem_abertura' | 'clara_no_antes' | 'abertura_tardia'

export interface LeadClara {
  row: FunnelRow
  marca: string
  canal: Canal
  /** Dia do MQL em Brasília (AAAA-MM-DD). */
  mqlDia: string
  grupo: Grupo
  motivoFora: MotivoFora | null
  /** Quem abriu a conversa, como na view (antes das regras de grupo). */
  abertoPor: ClaraLeadRow['aberto_por']
  /** 1º SQL (funil do Closer) do ciclo 1, com dia >= mqlDia. */
  sqlDia: string | null
  /** 1º Diagnóstico do ciclo 1, com dia >= mqlDia. */
  diagDia: string | null
  /** null = ainda não passaram 7 dias desde o MQL. */
  sql7: boolean | null
  /** null = ainda não passaram 21 dias desde o MQL. */
  diag21: boolean | null
  noShow: boolean
  handoffMotivo: string | null
  ligacaoIa: boolean
}

const META = new Set(['meta', 'ig', 'fb', 'instagram', 'facebook', 'an', 'audience_network', 'messenger', 'msg', 'threads'])

/** Canal de entrada pelo utm: separa formulário nativo da Meta de anúncio que leva ao site. */
export function canalEntrada(utmSource: string | null | undefined, utmMedium: string | null | undefined): Canal {
  const src = (utmSource ?? '').trim().toLowerCase()
  const med = (utmMedium ?? '').trim().toLowerCase()
  if ((src === 'instagram' || src === 'facebook') && med === 'paid_social') return 'Meta · formulário'
  if (META.has(src)) return 'Meta · anúncio'
  if (src === 'google' || src === 'adwords') return 'Google'
  return 'Outros'
}

const semAcento = (s: string) => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim()

function ehTeste(r: FunnelRow): boolean {
  if (r.status_atual === 'Encerrado (teste)') return true
  const m = semAcento((r.motivo_perda ?? '').replace(/^\[NOVO\]\s*/i, ''))
  return m === 'registro de teste'
}

/** 1º dia (>= desde) de cada deal no ciclo 1, para uma etapa, com as travas de `eventsInStage`. */
function primeiroDiaPorDeal(eventos: FunnelEventRow[], etapa: string): Map<string, string[]> {
  const todos = eventsInStage(eventos, etapa, toWindow(), { ...DEFAULT_VIEW_MODES, eventSource: 'passages' })
  const porDeal = new Map<string, string[]>()
  for (const e of todos) {
    if (Number(e.ciclo ?? 1) !== 1) continue
    const dia = toLocalDate(e.dia)
    if (!dia || e.id_deal == null) continue
    const k = String(e.id_deal)
    const lista = porDeal.get(k)
    if (lista) lista.push(dia)
    else porDeal.set(k, [dia])
  }
  return porDeal
}

function primeiroDesde(dias: string[] | undefined, desde: string): string | null {
  if (!dias) return null
  let menor: string | null = null
  for (const d of dias) if (d >= desde && (menor === null || d < menor)) menor = d
  return menor
}

function regua(dia: string | null, mqlDia: string, n: number, hoje: string): boolean | null {
  const limite = somarDias(mqlDia, n)
  if (!(limite < hoje)) return null
  return dia !== null && dia <= limite
}

export function classificarLeads(input: {
  rows: FunnelRow[]
  eventos: FunnelEventRow[]
  clara: ClaraLeadRow[]
  cortes: readonly CorteMarca[]
  hoje: string
}): LeadClara[] {
  const { rows, eventos, clara, cortes, hoje } = input
  const cortePorMarca = new Map(cortes.map(c => [c.marca, {
    inicioAntes: Date.parse(c.inicioAntes), fimBot: Date.parse(c.fimBot), inicioClara: Date.parse(c.inicioClara),
  }]))
  const vista = new Map(clara.map(c => [String(c.id_deal), c]))
  const sqlPorDeal = primeiroDiaPorDeal(eventos, 'Reunião Agendada SQL')
  const diagPorDeal = primeiroDiaPorDeal(eventos, 'Diagnóstico')

  const out: LeadClara[] = []
  for (const r of rows) {
    const corte = r.marca ? cortePorMarca.get(r.marca) : undefined
    if (!corte) continue
    if (r.origem_comercial !== 'Inbound' || Number(r.ciclo) !== 1 || !r.data_novo_mql) continue
    if (ehDuplicado(r) || ehTeste(r)) continue
    const mql = Date.parse(r.data_novo_mql)
    const mqlDia = toLocalDate(r.data_novo_mql)
    if (Number.isNaN(mql) || !mqlDia || mql < corte.inicioAntes) continue

    const id = String(r.id_lead)
    const v = vista.get(id)
    const aberto = v?.aberto_por ?? 'nenhum'
    const tarde = !!v?.aberto_em && !!v.criado_em
      && Date.parse(v.aberto_em) - Date.parse(v.criado_em) > HORAS_ABERTURA * 3_600_000

    let grupo: Grupo = 'fora'
    let motivoFora: MotivoFora | null = null
    if (v?.tinha_negocio_antes) motivoFora = 'nao_novo'
    else if (mql < corte.fimBot) {
      if (aberto === 'bot') { if (tarde) motivoFora = 'abertura_tardia'; else grupo = 'bot' }
      else motivoFora = aberto === 'clara' ? 'clara_no_antes' : 'sem_abertura'
    } else if (mql < corte.inicioClara) motivoFora = 'transicao'
    else if (aberto === 'clara') { if (tarde) motivoFora = 'abertura_tardia'; else grupo = 'clara' }
    else motivoFora = aberto === 'bot' ? 'bot_depois_do_corte' : 'sem_abertura'

    const sqlDia = primeiroDesde(sqlPorDeal.get(id), mqlDia)
    const diagDia = primeiroDesde(diagPorDeal.get(id), mqlDia)
    out.push({
      row: r,
      marca: r.marca!,
      canal: canalEntrada(r.utm_source, r.utm_medium),
      mqlDia,
      grupo,
      motivoFora,
      abertoPor: aberto,
      sqlDia,
      diagDia,
      sql7: regua(sqlDia, mqlDia, DIAS_SQL, hoje),
      diag21: regua(diagDia, mqlDia, DIAS_REUNIAO, hoje),
      noShow: r.data_no_show != null,
      handoffMotivo: v?.handoff_motivo ?? null,
      ligacaoIa: v?.ligacao_ia_em != null,
    })
  }
  return out
}
