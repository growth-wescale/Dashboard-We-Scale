import { daysInMonth, toLocalDate } from './dateUtils'
import { saleUnits } from './metrics'
import { marketingMqlRows } from './leadUtils'
import type { Lead } from './types'
import { normalizeMarcaRaw } from '@/constants/brands'

// Parcela anual aprovada em 15/12/2026. Revisões mensais da S&OP não alteram o alvo anual.
const META_ANUAL_LEGACY = 211_364
export const MISSAO = { anual: 4_932_000 + META_ANUAL_LEGACY, trimestre: 2_068_360, inicio: '2026-10-01', fim: '2026-12-31' } as const
export const MESES_MISSAO = ['2026-10-01', '2026-11-01', '2026-12-01'] as const
export function pacingTrimestre(hoje: string) {
  const dia = 86_400_000
  const inicio = Date.parse(MISSAO.inicio + 'T00:00:00Z')
  const fim = Date.parse(MISSAO.fim + 'T00:00:00Z')
  return Math.max(0, Math.min(1, (Date.parse(hoje + 'T00:00:00Z') - inicio + dia) / (fim - inicio + dia)))
}
// Verbas por mês: outubro/novembro preservados; dezembro revisado por Gabriel em 08/12/2026.
// Não transportar orçamento para meses sem plano aprovado.
const ORCAMENTOS_MISSAO: Readonly<Record<string, Readonly<Record<string, number>>>> = {
  Inpot: { '2026-10-01': 36_000, '2026-11-01': 36_000, '2026-12-01': 19_567 },
  Eletrovias: { '2026-10-01': 28_000, '2026-11-01': 28_000, '2026-12-01': 6_215 },
  'Lisô Laser': { '2026-10-01': 28_800, '2026-11-01': 28_800, '2026-12-01': 1_800 },
}
export const FRENTES_MISSAO = ['Inpot', 'Eletrovias', 'Lisô Laser'].map(marca => ({
  marca, investimento: Object.values(ORCAMENTOS_MISSAO[marca]).reduce((s, valor) => s + valor, 0),
}))
// Mesmo recorte de marcas do quadro de Vendas enviado para a Missão.
export const MARCAS_META_PERIODO_MISSAO = [
  'Oral Unic', 'Inpot', 'Eletrovias', 'Lisô Laser', 'B2Case', 'Viva', 'Instituto do Autismo',
] as const

export interface MetaMissaoRow {
  mes_referencia: string; marca: string; funcao: string; nome_colaborador?: string | null
  meta_financeira: number | null; meta_qtd_vendas: number | null
  meta_sql: number | null; meta_volume_sal: string | null
}
export interface VendaMissaoRow {
  id_lead: string; ciclo: number; marca: string; status_atual: string
  valor_contrato: number | null; quantidade_unidades: number | null; data_venda: string | null
}
export interface EtapaMissaoRow {
  id_lead: string; ciclo: number; marca: string; status_atual: string
  data_agendamento_reuniao_sql: string | null; data_sal: string | null
}
export interface MidiaMissaoRow { id: string; dia: string; marca: string; canal: string; spend_brl: number | null }
export interface DadosMissao {
  inbound?: Record<string, import('./mqlInbound').CoberturaInbound>
  hoje: string; atualizadoEm: string; metas: MetaMissaoRow[]; vendas: VendaMissaoRow[]
  etapas: EtapaMissaoRow[]; midia: MidiaMissaoRow[]
  leads?: Lead[]; metasMql?: Array<{ marca: string; valor_meta: number }>
}

export const CP_MQL_MISSAO: Record<string, number> = { Inpot: 220, Eletrovias: 37, 'Lisô Laser': 300 }
// Taxas entre etapas do print aprovado em 20/10, exclusivas desta página.
// Não são as taxas observadas no CRM nem a âncora direta MQL → Venda.
export const TAXAS_FUNIL_MISSAO: Readonly<Record<string, { mqlSql: number; sqlSal: number; salVenda: number }>> = {
  Inpot: { mqlSql: 23, sqlSal: 39, salVenda: 20 },
  Eletrovias: { mqlSql: 10, sqlSal: 36, salVenda: 28 },
  'Lisô Laser': { mqlSql: 15, sqlSal: 30, salVenda: 28 },
}

/** Mesmo dedupe/classificação dos KPIs de Marketing, dentro de cada marca. */
export function captacaoMissao(dados: DadosMissao, marca: string) {
  const inicio = dados.hoje.slice(0, 7) + '-01'
  const leads = (dados.leads ?? []).filter(r => r.marca === marca && r.dia >= inicio && r.dia <= dados.hoje)
  const mql = marketingMqlRows(leads).length
  const metaMql = funilInversoMissao(dados.metas, marca, inicio).mql
  const gasto = pacingMissao(dados.midia, marca, dados.hoje).gasto
  return { mql, metaMql, cpmql: mql > 0 ? gasto / mql : null, metaCpMql: CP_MQL_MISSAO[marca] }
}

export function numeroMeta(value: unknown): number | null {
  if (value === null || value === undefined || value === '') return null
  const n = Number(value)
  return Number.isFinite(n) && n >= 0 ? n : null
}

/** Lê o espelho publicado pelo motor de metas, sem recalcular ou gravar metas. */
export function metaCadastrada(rows: MetaMissaoRow[], marca: string, meses: readonly string[], campo: 'meta_financeira' | 'meta_qtd_vendas' | 'meta_sql' | 'meta_volume_sal') {
  const funcao = campo === 'meta_financeira' || campo === 'meta_qtd_vendas' ? 'Closer' : 'SDR'
  const faltantes: string[] = []
  let parcial = 0
  for (const mes of meses) {
    const registros = rows.filter(r => r.marca === marca && r.funcao === funcao && r.mes_referencia.slice(0, 10) === mes)
    if (!registros.length || registros.some(r => numeroMeta(r[campo]) === null)) faltantes.push(mes)
    parcial += registros.reduce((s, r) => s + (numeroMeta(r[campo]) ?? 0), 0)
  }
  parcial = Math.round(parcial * 100) / 100
  return { valor: faltantes.length ? null : parcial, parcial, faltantes }
}

/** Parte das vendas cadastradas, sem escrever metas ou descontar o realizado.
 * Arredonda cada etapa para cima para suportar a quantidade inteira seguinte. */
export function funilInversoMissao(rows: MetaMissaoRow[], marca: string, mes: string) {
  const vendas = metaCadastrada(rows, marca, [mes], 'meta_qtd_vendas')
  const taxas = TAXAS_FUNIL_MISSAO[marca]
  const vigente = MESES_MISSAO.some(m => m === mes)
  if (!vigente || !taxas || vendas.valor === null) {
    return { vendas, taxas, mql: null, sql: null, sal: null }
  }
  // Percentuais inteiros evitam a divisão por frações como 0,28.
  const sal = Math.ceil(vendas.valor * 100 / taxas.salVenda)
  const sql = Math.ceil(sal * 100 / taxas.sqlSal)
  const mql = Math.ceil(sql * 100 / taxas.mqlSql)
  return { vendas, taxas, mql, sql, sal }
}

function noPeriodo(data: string | null, inicio: string, fim: string) {
  const dia = toLocalDate(data)
  return dia !== null && dia >= inicio && dia <= fim
}

export function realizadoMissao(rows: VendaMissaoRow[], inicio: string, fim: string, marca?: string) {
  const vistos = new Set<string>()
  let centavos = 0, unidades = 0, negocios = 0, semValor = 0
  for (const r of rows) {
    if (r.status_atual !== 'Ganho' || (marca && r.marca !== marca) || !noPeriodo(r.data_venda, inicio, fim)) continue
    const key = `${r.id_lead}:${r.ciclo}`
    if (vistos.has(key)) continue
    vistos.add(key)
    negocios++
    unidades += saleUnits(r)
    // Mesma soma de Vendas, inclusive ajustes negativos registrados na origem.
    const valor = Number(r.valor_contrato ?? 0) || 0
    if (!valor) semValor++
    centavos += Math.round(valor * 100)
  }
  return { receita: centavos / 100, unidades, negocios, semValor }
}

// A ouro confirmou o produto Odonto Club neste negócio registrado como Partner.
// O contrato continua vindo da venda ganha, com o mesmo dedupe por negócio e ciclo.
function vendaOdontoClub(row: VendaMissaoRow) {
  return row.id_lead === '6ab2b244d8374800247906c7' && row.ciclo === 1 && toLocalDate(row.data_venda) === '2026-09-25'
}

export function realizadoPlacaresMissao(rows: VendaMissaoRow[], inicio: string, fim: string) {
  const anual = inicio === '2026-01-01'
  const elegiveis = rows.filter(row => {
    const marca = normalizeMarcaRaw(row.marca)
    // O contrato de 13/11 já vem em Odonto Legacy. Não somar novamente nem incluir a marca histórica.
    if (anual && marca === 'Premium Club') return false
    return marca !== 'We Scale' || (anual && vendaOdontoClub(row))
  })
  return realizadoMissao(elegiveis, inicio, fim)
}

/** Mesma agregação Closer do quadro de Vendas para o mês vigente. */
export function metaPeriodoMissao(dados: DadosMissao) {
  const mes = dados.hoje.slice(0, 7) + '-01'
  const linhas = MARCAS_META_PERIODO_MISSAO.map(marca => {
    const realizado = realizadoMissao(dados.vendas, mes, dados.hoje, marca)
    const metas = dados.metas.filter(r => r.marca === marca && r.mes_referencia.slice(0, 10) === mes && r.funcao === 'Closer' && r.nome_colaborador)
    const metaReceita = metas.reduce((s, r) => s + (r.meta_financeira ?? 0), 0)
    const metaFechamentos = metas.reduce((s, r) => s + (r.meta_qtd_vendas ?? 0), 0)
    return { marca, receita: realizado.receita, fechamentos: realizado.negocios, metaReceita, metaFechamentos }
  })
  const total = linhas.reduce((acc, linha) => ({
    receita: acc.receita + linha.receita,
    fechamentos: acc.fechamentos + linha.fechamentos,
    metaReceita: acc.metaReceita + (linha.metaReceita ?? 0),
    metaFechamentos: acc.metaFechamentos + (linha.metaFechamentos ?? 0),
  }), { receita: 0, fechamentos: 0, metaReceita: 0, metaFechamentos: 0 })
  return { mes, linhas, total }
}

/** Datas consolidadas por ciclo, como a campanha; não conta reentradas/passagens. */
export function etapasMissao(rows: EtapaMissaoRow[], marca: string, inicio: string, fim: string) {
  const sql = new Set<string>(), sal = new Set<string>()
  for (const r of rows) {
    if (r.marca !== marca || r.status_atual === 'Excluído') continue
    const key = `${r.id_lead}:${r.ciclo}`
    if (noPeriodo(r.data_agendamento_reuniao_sql, inicio, fim)) sql.add(key)
    if (noPeriodo(r.data_sal, inicio, fim)) sal.add(key)
  }
  return { sql: sql.size, sal: sal.size }
}

export function orcamentoMensalMissao(marca: string, indice: number): number | null {
  const mes = MESES_MISSAO[indice]
  return mes ? ORCAMENTOS_MISSAO[marca]?.[mes] ?? null : null
}

/** Estimativa de MQLs pagos no mês com a verba planejada e o CP-MQL meta. */
export function projecaoMqlMidia(marca: string, mes: string): { orcamento: number; mql: number } | null {
  const indice = MESES_MISSAO.indexOf(mes as typeof MESES_MISSAO[number])
  const custoMeta = CP_MQL_MISSAO[marca]
  if (!Number.isFinite(custoMeta) || custoMeta <= 0) return null
  const orcamento = orcamentoMensalMissao(marca, indice)
  return orcamento === null ? null : { orcamento, mql: Math.round(orcamento / custoMeta) }
}

export function pacingMissao(rows: MidiaMissaoRow[], marca: string, hoje: string) {
  const inicio = hoje.slice(0, 7) + '-01'
  const indice = MESES_MISSAO.indexOf(inicio as typeof MESES_MISSAO[number])
  const orcamento = orcamentoMensalMissao(marca, indice)
  const vistos = new Set<string>()
  let gasto = 0
  for (const r of rows) {
    if (r.marca !== marca || r.dia < inicio || r.dia > hoje || vistos.has(r.id)) continue
    vistos.add(r.id)
    gasto += r.spend_brl ?? 0
  }
  gasto = Math.round(gasto * 100) / 100
  const fracaoMes = Number(hoje.slice(-2)) / daysInMonth(hoje.slice(0, 7))
  const previsto = orcamento === null ? null : orcamento * fracaoMes
  return { gasto, orcamento, previsto, fracaoMes, ritmo: previsto ? gasto / previsto : null }
}

export function proximoDia(iso: string) {
  const date = new Date(iso + 'T12:00:00Z')
  date.setUTCDate(date.getUTCDate() + 1)
  return date.toISOString().slice(0, 10)
}
