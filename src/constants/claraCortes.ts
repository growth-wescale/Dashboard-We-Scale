/**
 * Datas do relatório Clara × bot (Vendas › Relatórios › Clara × bot).
 * Desenho: docs/superpowers/specs/2026-12-17-relatorio-clara-vs-bot-design.md
 *
 * - Data de corte: **14/12/2026 em todas as marcas** (Junior, 18/12). MQL antes do corte é
 *   o lado do bot; a partir dele, o lado da Clara. Quando o Maicon (TI) mandar as datas
 *   oficiais por marca, só `fimBot`/`inicioClara` de cada marca mudam.
 * - `fimBot` e `inicioClara` podem ser diferentes: o que fica entre os dois é transição e
 *   não entra na conta. Hoje são iguais (sem transição).
 * - `inicioAntes`: começo do lado do bot: 90 dias antes do corte; na Eletrovias, a 1ª
 *   sessão de R1 em LIVE (04/11/2026), que mudou o jeito de agendar.
 *
 * Marca como chega nas bases ao vivo (já com o apelido: Odonto Legacy = 'Odonto Scale').
 */

export const MARCAS_CLARA = ['Eletrovias', 'Inpot', 'Lisô Laser', 'B2Case', 'Viva', 'Oral Unic'] as const
export type MarcaClara = typeof MARCAS_CLARA[number]

export interface CorteMarca {
  marca: string
  /** ISO com fuso de Brasília. */
  inicioAntes: string
  fimBot: string
  inicioClara: string
}

/** Data de corte (Junior, 18/12/2026): a Clara conta a partir daqui, em todas as marcas. */
export const INICIO_CLARA = '2026-12-14T00:00:00-03:00'

/** Lado do bot: quantos dias antes de `fimBot`. */
export const DIAS_ANTES = 90

const DIA_MS = 86_400_000

/** ISO em Brasília (-03:00, sem horário de verão desde 2019). */
function isoBrasilia(ms: number): string {
  const d = new Date(ms - 3 * 3_600_000)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}T${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:00-03:00`
}

function corte(marca: string, fimBot: string, inicioAntes?: string): CorteMarca {
  return {
    marca,
    inicioAntes: inicioAntes ?? isoBrasilia(Date.parse(fimBot) - DIAS_ANTES * DIA_MS),
    fimBot,
    inicioClara: INICIO_CLARA,
  }
}

export const CORTES_CLARA: readonly CorteMarca[] = [
  // LP nova junto com a Clara (02/12); leads de 02 a 08/12 ficaram sem cadência (bug do Ingresso).
  corte('Eletrovias', INICIO_CLARA, '2026-11-04T00:00:00-03:00'),
  corte('Inpot', INICIO_CLARA),
  corte('Lisô Laser', INICIO_CLARA),
  corte('B2Case', INICIO_CLARA),
  corte('Viva', INICIO_CLARA),
  corte('Oral Unic', INICIO_CLARA),
]

/** Odonto Legacy não tem Clara: termômetro de dezembro, fora do veredito. */
export const CORTE_TERMOMETRO: CorteMarca = corte('Odonto Scale', INICIO_CLARA)

/** Decisão em data marcada (Junior, 17/12): MQL da Clara do corte (14/12) a 08/02, veredito em 16/02. */
export const JANELA_DECISAO = { de: '2026-12-14', ate: '2027-02-08' } as const
export const DATA_DECISAO = '2027-02-16'

/** Versões do texto da Clara, marcadas no gráfico semana a semana. */
export const VERSOES_CLARA: readonly { dia: string; rotulo: string }[] = [
  { dia: '2026-12-08', rotulo: 'Prompt comum + fichas' },
  { dia: '2026-12-10', rotulo: 'Abertura corrigida, texto v4' },
  { dia: '2026-12-15', rotulo: 'v5 + Oral Unic e Viva' },
]

/**
 * Bot ou Clara só contam se abriram a conversa em até 24 h da criação do negócio. Em set/2026
 * metade das aberturas do bot saiu dias depois (cadência entrando no ar); de out em diante,
 * 98% em até 24 h, mediana de 2 min.
 */
export const HORAS_ABERTURA = 24
/** Régua principal: MQL que vira SQL em até 7 dias. */
export const DIAS_SQL = 7
/** Trava: reunião realizada (Diagnóstico) em até 21 dias. */
export const DIAS_REUNIAO = 21
/** Nenhuma palavra provisória antes de 4 semanas de MQL da Clara amadurecidas. */
export const MIN_SEMANAS = 4
/** Abaixo disso, a marca aparece como "pouco dado". */
export const MIN_LEADS_MARCA = 30
/** 90% unilateral: chance de ser acaso menor que 1 em 10. */
export const Z_UNILATERAL_90 = 1.2816
