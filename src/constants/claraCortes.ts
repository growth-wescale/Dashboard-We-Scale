/**
 * Datas do relatório Clara × bot (Vendas › Relatórios › Clara × bot).
 * Desenho: docs/superpowers/specs/2026-12-17-relatorio-clara-vs-bot-design.md
 *
 * - Data de corte: **dia em que a Clara entrou em produção na marca** (datas do TI, enviadas
 *   pelo Junior em 18/12). MQL antes do corte é o lado do bot; a partir dele, o lado da Clara.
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


/** Lado do bot: quantos dias antes de `fimBot`. */
export const DIAS_ANTES = 90

const DIA_MS = 86_400_000

/** ISO em Brasília (-03:00, sem horário de verão desde 2019). */
function isoBrasilia(ms: number): string {
  const d = new Date(ms - 3 * 3_600_000)
  const p = (n: number) => String(n).padStart(2, '0')
  return `${d.getUTCFullYear()}-${p(d.getUTCMonth() + 1)}-${p(d.getUTCDate())}T${p(d.getUTCHours())}:${p(d.getUTCMinutes())}:00-03:00`
}

/** Corte no dia (00h de Brasília): bot até a véspera, Clara a partir do dia. */
function corte(marca: string, dia: string, inicioAntes?: string): CorteMarca {
  const fimBot = `${dia}T00:00:00-03:00`
  return {
    marca,
    inicioAntes: inicioAntes ?? isoBrasilia(Date.parse(fimBot) - DIAS_ANTES * DIA_MS),
    fimBot,
    inicioClara: fimBot,
  }
}

export const CORTES_CLARA: readonly CorteMarca[] = [
  // LP nova junto com a Clara (02/12); leads de 02 a 08/12 ficaram sem cadência (bug do Ingresso).
  corte('Eletrovias', '2026-12-02', '2026-11-04T00:00:00-03:00'),
  corte('Inpot', '2026-12-04'),
  corte('Lisô Laser', '2026-12-04'),
  corte('B2Case', '2026-12-05'),
  corte('Viva', '2026-12-15'),
  corte('Oral Unic', '2026-12-15'),
]

/** Odonto Legacy não tem Clara: termômetro de dezembro, fora do veredito. Corte em 04/12, o dia da maioria das marcas. */
export const CORTE_TERMOMETRO: CorteMarca = corte('Odonto Scale', '2026-12-04')

/** Decisão em data marcada (Junior, 17/12): MQL da Clara do corte de cada marca a 08/02, veredito em 16/02. `de` = 1º corte. */
export const JANELA_DECISAO = { de: '2026-12-02', ate: '2027-02-08' } as const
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
