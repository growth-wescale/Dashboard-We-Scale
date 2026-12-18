/**
 * Relatório Clara × bot: junta classificação e conta no que a página desenha.
 * Desenho: docs/superpowers/specs/2026-12-17-relatorio-clara-vs-bot-design.md (5.6 a 5.11)
 */

import {
  CORTES_CLARA, CORTE_TERMOMETRO, DATA_DECISAO, JANELA_DECISAO, MIN_LEADS_MARCA, MIN_SEMANAS,
  VERSOES_CLARA, Z_UNILATERAL_90,
} from '@/constants/claraCortes'
import { classificarLeads, type ClaraLeadRow, type LeadClara } from './leads'
import type { CorteMarca } from '@/constants/claraCortes'
import { diferencaAjustada, sobredispersao, type Diferenca, type Estrato } from './estatistica'
import { somarDias } from '@/lib/relatorioMarca'
import { toLocalDate } from '@/lib/dateUtils'
import type { FunnelRow } from '@/lib/funnelTypes'
import type { FunnelEventRow } from '@/lib/metrics'

export type Palavra = 'melhor' | 'pior' | 'atencao' | 'nao_da_para_dizer'

/** Taxas de 0 a 1 (ou dias, na mediana). null = sem lead para medir. */
export interface Regua { bot: number | null; clara: number | null }

export interface LinhaMarca {
  marca: string
  fimBot: string
  nBot: number
  nClara: number
  taxaBot: number | null
  taxaClara: number | null
  diferenca: number | null
  poucoDado: boolean
}

export interface LinhaSemana {
  /** Segunda-feira da semana (AAAA-MM-DD). */
  semana: string
  /** Todos os leads da semana já tiveram os 7 dias. */
  amadurecida: boolean
  /** `maduros`: leads da semana que já completaram os 7 dias (a taxa é sobre eles). */
  bot: { n: number; maduros: number; taxa: number | null }
  clara: { n: number; maduros: number; taxa: number | null }
  /** MQL entre o fim do bot e o início da Clara (transição), com a conversa aberta pela Clara. */
  transicao: { n: number; maduros: number; taxa: number | null }
}

export interface RelatorioClaraDados {
  /** Data de corte de cada marca (dia em Brasília): antes é o bot, a partir dela é a Clara. */
  cortes: { marca: string; dia: string }[]
  /** A data, quando é a mesma em todas as marcas. */
  corteUnico: string | null
  fase: 'parcial' | 'oficial'
  hoje: string
  diasParaDecisao: number
  semanasAmadurecidas: number
  dataQuatroSemanas: string
  sql: Diferenca | null
  reuniao: Diferenca | null
  /** Só na fase oficial: SQL em 7 dias com todos os leads da Clara até hoje (acompanhamento). */
  acompanhamento: Diferenca | null
  /** null = não mostrar (parcial com menos de 4 semanas amadurecidas). */
  palavra: Palavra | null
  projecao: 'conclui' | 'nao_conclui' | 'nao_esta_a_frente' | null
  reguas: { sql7: Regua; reuniao21: Regua; noShow: Regua; medianaDiasSql: Regua }
  amadurecendo: { clara: number; bot: number }
  porMarca: LinhaMarca[]
  semanal: LinhaSemana[]
  versoes: readonly { dia: string; rotulo: string }[]
  caminho: { abertos: number; handoff: number; handoffPorMotivo: { motivo: string; n: number }[]; ligacaoIa: number; sql: number }
  /** Fora do veredito. Bot, sem abertura e lead que já existia: só MQL a partir do corte. */
  fora: { botDepoisDoCorte: number; semAbertura: number; aberturaTardia: number; transicao: number; naoNovo: number }
  termometro: { antes: number | null; depois: number | null; nAntes: number; nDepois: number }
  /** Eletrovias, só formulário da Meta (canal que não mudou com a LP nova). */
  conferenciaFormulario: Diferenca | null
  /** `clara`: leads do veredito; `claraTodos`: todos desde o corte (caminho da Clara). */
  leads: { bot: LeadClara[]; clara: LeadClara[]; claraTodos: LeadClara[]; foraDepois: LeadClara[] }
}

const DIA_MS = 86_400_000

function diasEntre(de: string, ate: string): number {
  return Math.round((Date.parse(`${ate}T00:00:00Z`) - Date.parse(`${de}T00:00:00Z`)) / DIA_MS)
}

/** Segunda-feira da semana do dia. */
export function semanaDe(dia: string): string {
  const wd = new Date(`${dia}T00:00:00Z`).getUTCDay()
  return somarDias(dia, -((wd + 6) % 7))
}

type ReguaChave = 'sql7' | 'diag21'

function taxa(leads: LeadClara[], r: ReguaChave): number | null {
  const maduros = leads.filter(l => l[r] !== null)
  return maduros.length ? maduros.filter(l => l[r]).length / maduros.length : null
}

function mediana(xs: number[]): number | null {
  if (!xs.length) return null
  const s = [...xs].sort((a, b) => a - b)
  const m = Math.floor(s.length / 2)
  return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2
}

/** Oscilação semanal do bot, por marca, na régua. */
function fiPorMarca(bot: LeadClara[], r: ReguaChave): Map<string, number> {
  const porMarca = new Map<string, Map<string, { n: number; x: number }>>()
  for (const l of bot) {
    if (l[r] === null) continue
    const semanas = porMarca.get(l.marca) ?? new Map()
    porMarca.set(l.marca, semanas)
    const s = semanas.get(semanaDe(l.mqlDia)) ?? { n: 0, x: 0 }
    s.n += 1
    if (l[r]) s.x += 1
    semanas.set(semanaDe(l.mqlDia), s)
  }
  return new Map([...porMarca].map(([m, s]) => [m, sobredispersao([...s.values()])]))
}

function estratos(bot: LeadClara[], clara: LeadClara[], r: ReguaChave, fi: Map<string, number>): Estrato[] {
  const mapa = new Map<string, Estrato>()
  const pegar = (l: LeadClara) => {
    const chave = `${l.marca}|${l.canal}`
    let e = mapa.get(chave)
    if (!e) {
      e = { chave, marca: l.marca, nBot: 0, xBot: 0, nClara: 0, xClara: 0, fi: fi.get(l.marca) ?? 1 }
      mapa.set(chave, e)
    }
    return e
  }
  for (const l of bot) if (l[r] !== null) { const e = pegar(l); e.nBot += 1; if (l[r]) e.xBot += 1 }
  for (const l of clara) if (l[r] !== null) { const e = pegar(l); e.nClara += 1; if (l[r]) e.xClara += 1 }
  return [...mapa.values()]
}

function palavraDe(sql: Diferenca | null, reuniao: Diferenca | null): Palavra {
  if (!sql) return 'nao_da_para_dizer'
  if (sql.inferior > 0 && reuniao && reuniao.superior < 0) return 'atencao'
  if (sql.inferior > 0) return 'melhor'
  if (sql.superior < 0) return 'pior'
  return 'nao_da_para_dizer'
}

export function montarRelatorioClara(input: {
  rows: FunnelRow[]
  eventos: FunnelEventRow[]
  clara: ClaraLeadRow[]
  hoje: string
  /** Só para teste: troca as datas de corte. */
  cortes?: readonly CorteMarca[]
}): RelatorioClaraDados {
  const { rows, eventos, clara, hoje } = input
  const cortesUsados = input.cortes ?? CORTES_CLARA
  const leads = classificarLeads({ rows, eventos, clara, cortes: cortesUsados, hoje })
  const fase: 'parcial' | 'oficial' = hoje >= DATA_DECISAO ? 'oficial' : 'parcial'
  // Depois de 16/02 o veredito fica congelado: as réguas amadurecem como se hoje fosse 16/02.
  const hojeVeredito = fase === 'oficial' ? DATA_DECISAO : hoje
  const leadsVeredito = fase === 'oficial'
    ? classificarLeads({ rows, eventos, clara, cortes: cortesUsados, hoje: hojeVeredito })
    : leads

  const bot = leadsVeredito.filter(l => l.grupo === 'bot')
  const claraTodos = leads.filter(l => l.grupo === 'clara')
  const claraVeredito = fase === 'oficial'
    ? leadsVeredito.filter(l => l.grupo === 'clara' && l.mqlDia >= JANELA_DECISAO.de && l.mqlDia <= JANELA_DECISAO.ate)
    : claraTodos

  const fiSql = fiPorMarca(bot, 'sql7')
  const fiDiag = fiPorMarca(bot, 'diag21')
  const estSql = estratos(bot, claraVeredito, 'sql7', fiSql)
  const sql = diferencaAjustada(estSql)
  const reuniao = diferencaAjustada(estratos(bot, claraVeredito, 'diag21', fiDiag))

  const semanasAmadurecidas = new Set(
    claraVeredito.map(l => semanaDe(l.mqlDia)).filter(s => somarDias(s, 13) < hojeVeredito),
  ).size
  const palavra = fase === 'parcial' && semanasAmadurecidas < MIN_SEMANAS ? null : palavraDe(sql, reuniao)

  let projecao: RelatorioClaraDados['projecao'] = null
  if (fase === 'parcial' && sql && semanasAmadurecidas >= MIN_SEMANAS) {
    if (sql.diferenca <= 0) projecao = 'nao_esta_a_frente'
    else {
      const totalJanela = diasEntre(JANELA_DECISAO.de, JANELA_DECISAO.ate) + 1
      const decorridos = Math.min(totalJanela, Math.max(1, diasEntre(JANELA_DECISAO.de, hoje)))
      const esperados = claraTodos.length / decorridos * totalJanela
      const fator = Math.max(1, esperados / sql.nClara)
      const futuro = diferencaAjustada(estSql, Z_UNILATERAL_90, fator)
      projecao = futuro && futuro.inferior > 0 ? 'conclui' : 'nao_conclui'
    }
  }

  const comSql = (ls: LeadClara[]) => ls.filter(l => l.sql7 === true)
  // No-show só com os 21 dias completos: a reunião do lead recente ainda não aconteceu.
  const noShowTaxa = (ls: LeadClara[]) => {
    const s = comSql(ls).filter(l => l.diag21 !== null)
    return s.length ? s.filter(l => l.noShow).length / s.length : null
  }
  const diasSql = (ls: LeadClara[]) => mediana(comSql(ls).map(l => diasEntre(l.mqlDia, l.sqlDia!)))

  const porMarca: LinhaMarca[] = cortesUsados.map(c => {
    const b = bot.filter(l => l.marca === c.marca)
    const k = claraVeredito.filter(l => l.marca === c.marca)
    const taxaBot = taxa(b, 'sql7')
    const nClara = k.filter(l => l.sql7 !== null).length
    const poucoDado = nClara < MIN_LEADS_MARCA
    // Com pouco dado, a taxa da Clara na marca é ruído: não mostra.
    const taxaClara = poucoDado ? null : taxa(k, 'sql7')
    return {
      marca: c.marca, fimBot: c.fimBot,
      nBot: b.filter(l => l.sql7 !== null).length, nClara, taxaBot, taxaClara,
      diferenca: taxaBot !== null && taxaClara !== null ? taxaClara - taxaBot : null,
      poucoDado,
    }
  })

  const semanal: LinhaSemana[] = []
  const botLinha = leads.filter(l => l.grupo === 'bot')
  const transicaoClara = leads.filter(l => l.motivoFora === 'transicao' && l.abertoPor === 'clara')
  const todosGrupo = [...botLinha, ...claraTodos, ...transicaoClara]
  if (todosGrupo.length) {
    const primeira = semanaDe(todosGrupo.reduce((m, l) => (l.mqlDia < m ? l.mqlDia : m), todosGrupo[0].mqlDia))
    for (let s = primeira; s <= semanaDe(hoje); s = somarDias(s, 7)) {
      const daSemana = (ls: LeadClara[]) => ls.filter(l => semanaDe(l.mqlDia) === s)
      const b = daSemana(botLinha), k = daSemana(claraTodos), t = daSemana(transicaoClara)
      semanal.push({
        semana: s, amadurecida: somarDias(s, 13) < hoje,
        bot: { n: b.length, maduros: b.filter(l => l.sql7 !== null).length, taxa: taxa(b, 'sql7') },
        clara: { n: k.length, maduros: k.filter(l => l.sql7 !== null).length, taxa: taxa(k, 'sql7') },
        transicao: { n: t.length, maduros: t.filter(l => l.sql7 !== null).length, taxa: taxa(t, 'sql7') },
      })
    }
  }

  const motivos = new Map<string, { motivo: string; n: number }>()
  for (const l of claraTodos) {
    if (!l.handoffMotivo) continue
    const chave = l.handoffMotivo.trim().toLowerCase()
    const m = motivos.get(chave) ?? { motivo: l.handoffMotivo.trim(), n: 0 }
    m.n += 1
    motivos.set(chave, m)
  }

  // "Depois do corte" é o corte da marca do lead (00h de Brasília, então comparar o dia basta).
  const inicioClaraDia = new Map(cortesUsados.map(c => [c.marca, toLocalDate(c.inicioClara)!]))
  const foraDepois = leads.filter(l => l.grupo === 'fora' && l.motivoFora !== 'transicao'
    && l.mqlDia >= (inicioClaraDia.get(l.marca) ?? '9999-12-31'))
  const conta = (ls: LeadClara[], m: LeadClara['motivoFora']) => ls.filter(l => l.motivoFora === m).length

  const termo = classificarLeads({ rows, eventos, clara, cortes: [CORTE_TERMOMETRO], hoje })
  const termoAntes = termo.filter(l => l.grupo === 'bot')
  const termoDepois = termo.filter(l => l.motivoFora === 'bot_depois_do_corte')

  const ehFormEletrovias = (l: LeadClara) => l.marca === 'Eletrovias' && l.canal === 'Meta · formulário'

  const cortesDia = cortesUsados.map(c => ({ marca: c.marca, dia: toLocalDate(c.inicioClara)! }))
  return {
    cortes: cortesDia,
    corteUnico: cortesDia.length && cortesDia.every(c => c.dia === cortesDia[0].dia) ? cortesDia[0].dia : null,
    fase,
    hoje,
    diasParaDecisao: Math.max(0, diasEntre(hoje, DATA_DECISAO)),
    semanasAmadurecidas,
    dataQuatroSemanas: somarDias(semanaDe(JANELA_DECISAO.de), 35),
    sql,
    reuniao,
    acompanhamento: fase === 'oficial'
      ? diferencaAjustada(estratos(leads.filter(l => l.grupo === 'bot'), claraTodos, 'sql7', fiPorMarca(leads.filter(l => l.grupo === 'bot'), 'sql7')))
      : null,
    palavra,
    projecao,
    reguas: {
      sql7: { bot: sql?.taxaBot ?? taxa(bot, 'sql7'), clara: sql?.taxaClara ?? taxa(claraVeredito, 'sql7') },
      reuniao21: { bot: reuniao?.taxaBot ?? taxa(bot, 'diag21'), clara: reuniao?.taxaClara ?? taxa(claraVeredito, 'diag21') },
      noShow: { bot: noShowTaxa(bot), clara: noShowTaxa(claraVeredito) },
      medianaDiasSql: { bot: diasSql(bot), clara: diasSql(claraVeredito) },
    },
    amadurecendo: {
      clara: claraVeredito.filter(l => l.sql7 === null).length,
      bot: bot.filter(l => l.sql7 === null).length,
    },
    porMarca,
    semanal,
    versoes: VERSOES_CLARA,
    caminho: {
      abertos: claraTodos.length,
      handoff: claraTodos.filter(l => l.handoffMotivo).length,
      handoffPorMotivo: [...motivos.values()].sort((a, b) => b.n - a.n || a.motivo.localeCompare(b.motivo)),
      ligacaoIa: claraTodos.filter(l => l.ligacaoIa).length,
      sql: claraTodos.filter(l => l.sqlDia !== null).length,
    },
    fora: {
      botDepoisDoCorte: conta(foraDepois, 'bot_depois_do_corte'),
      semAbertura: conta(foraDepois, 'sem_abertura'),
      aberturaTardia: conta(foraDepois, 'abertura_tardia'),
      transicao: conta(leads, 'transicao'),
      naoNovo: conta(foraDepois, 'nao_novo'),
    },
    termometro: {
      antes: taxa(termoAntes, 'sql7'), depois: taxa(termoDepois, 'sql7'),
      nAntes: termoAntes.filter(l => l.sql7 !== null).length, nDepois: termoDepois.filter(l => l.sql7 !== null).length,
    },
    conferenciaFormulario: diferencaAjustada(estratos(bot.filter(ehFormEletrovias), claraVeredito.filter(ehFormEletrovias), 'sql7', fiSql)),
    leads: { bot, clara: claraVeredito, claraTodos, foraDepois },
  }
}

const FRASE_PARCIAL: Record<Palavra, string> = {
  melhor: 'a Clara aparece melhor que o bot',
  pior: 'a Clara aparece pior que o bot',
  atencao: 'a Clara agenda mais, mas com menos reunião realizada',
  nao_da_para_dizer: 'ainda não dá para separar a Clara do bot',
}

const TITULO_OFICIAL: Record<Palavra, { titulo: string; classe: 'bom' | 'ruim' | 'aviso' | 'neutro' }> = {
  melhor: { titulo: 'A Clara está melhor que o bot', classe: 'bom' },
  pior: { titulo: 'A Clara está pior que o bot', classe: 'ruim' },
  atencao: { titulo: 'Atenção: mais SQL, mas menos reunião realizada', classe: 'aviso' },
  nao_da_para_dizer: { titulo: 'Não deu para dizer que a Clara é melhor', classe: 'neutro' },
}

/**
 * Manchete do cartão do veredito. Antes de 16/02 a leitura é sempre "parcial", sem cor:
 * olhar todo dia e decidir no primeiro "melhor" é o erro que a data marcada evita.
 */
export function textoVeredito(d: RelatorioClaraDados): { titulo: string; linha: string | null; classe: 'bom' | 'ruim' | 'aviso' | 'neutro' } {
  const dia = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`
  if (d.fase === 'oficial') {
    const t = TITULO_OFICIAL[d.palavra ?? 'nao_da_para_dizer']
    return { titulo: t.titulo, linha: null, classe: t.classe }
  }
  if (d.palavra === null) {
    return {
      titulo: 'Ainda não dá para dizer',
      linha: `${d.semanasAmadurecidas} de ${MIN_SEMANAS} semanas da Clara fechadas (a ${MIN_SEMANAS}ª fecha em ${dia(d.dataQuatroSemanas)}).`,
      classe: 'neutro',
    }
  }
  const frase = FRASE_PARCIAL[d.palavra]
  return {
    titulo: 'Leitura parcial',
    linha: `Hoje, ${frase}. A decisão é em ${dia(DATA_DECISAO)}.`,
    classe: 'neutro',
  }
}
