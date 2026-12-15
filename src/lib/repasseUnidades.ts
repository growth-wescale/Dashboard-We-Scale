/**
 * Aba Repasse (unidades franqueadas vendidas/transferidas) — cálculos puros.
 * Não confundir com o repasse da TAXA de franquia (`src/lib/repasse.ts`).
 *
 * As linhas vêm de `vw_repasse_unidades` e `vw_repasse_negocios` (Supabase de
 * Expansão), lidas pela Edge Function `ler-repasse-unidades`.
 */
import { toLocalDate } from './dateUtils'

export interface UnidadeRepasse {
  id_empresa: string
  nome: string
  prefixo: string | null
  marca: string | null
  unidade: string | null
  uf: string | null
  status: string | null
  status_exibicao: string
  data_entrada: string | null
  data_entrada_efetiva: string | null
  entrada_estimada: boolean
  data_inauguracao: string | null
  tipologia: string | null
  valuation: number | null
  capex: number | null
  passivo: number | null
  recebiveis: number | null
  custo_fixo: number | null
  custo_variavel: number | null
  lucro_mensal: number | null
  pct_repasse: string | null
  trafego_pago: string | null
  nome_pasta: string | null
  link_sistema: string | null
  responsavel: string | null
  criado_em_rd: string | null
  atualizado_em_rd: string | null
  status_desde: string | null
  status_desde_exato: boolean
  negocios_abertos: number
  negocios_total: number
  link_rd: string
  sincronizado_em: string | null
}

export type SituacaoNegocio = 'Em andamento' | 'Ganho' | 'Perdido'

export interface NegocioRepasse {
  id_deal: string
  nome: string | null
  id_empresa: string | null
  unidade: string
  uf: string | null
  id_etapa: string | null
  etapa: string | null
  ordem_etapa: number | null
  situacao: SituacaoNegocio
  responsavel: string | null
  criado_em: string | null
  fechado_em: string | null
  cidade: string | null
  estado: string | null
  capital_disponivel: string | null
  sub_fonte: string | null
  motivo_perda: string | null
  etapa_desde: string | null
  link_rd: string
}

export const STATUS_ORDEM = ['Sem status', 'Análise Squad', 'Em Prospecção', 'Em Repasse', 'Concluído'] as const
export const SEM_UNIDADE = 'sem-unidade'

const hojeLocal = (hoje: Date) => toLocalDate(hoje.toISOString()) ?? ''

export function normalizarTexto(s: string | null | undefined): string {
  return (s ?? '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/\s+/g, ' ').trim()
}

export function chaveUnidade(n: Pick<NegocioRepasse, 'id_empresa'>): string {
  return n.id_empresa ?? SEM_UNIDADE
}

export function diasDesde(data: string | null | undefined, hoje: Date): number | null {
  const d = toLocalDate(data ?? null)
  if (!d) return null
  const [a1, m1, d1] = d.split('-').map(Number)
  const [a2, m2, d2] = hojeLocal(hoje).split('-').map(Number)
  return Math.round((Date.UTC(a2, m2 - 1, d2) - Date.UTC(a1, m1 - 1, d1)) / 86_400_000)
}

export function kpisUnidades(us: UnidadeRepasse[], hoje: Date) {
  const h = hojeLocal(hoje)
  const mes = h.slice(0, 7)
  const ano = h.slice(0, 4)
  let emRepasse = 0, entraramNoMes = 0, concluidasNoAno = 0, concluidasSemData = 0, semStatus = 0
  for (const u of us) {
    const concluido = u.status_exibicao === 'Concluído'
    if (!concluido) emRepasse++
    if (u.data_entrada_efetiva?.slice(0, 7) === mes) entraramNoMes++
    if (!u.status) semStatus++
    if (concluido) {
      if (u.status_desde_exato && u.status_desde?.slice(0, 4) === ano) concluidasNoAno++
      else if (!u.status_desde_exato) concluidasSemData++
    }
  }
  return { emRepasse, entraramNoMes, concluidasNoAno, concluidasSemData, semStatus }
}

export function esteiraPorStatus(us: UnidadeRepasse[]): { status: string; total: number }[] {
  const conta = new Map<string, number>(STATUS_ORDEM.map(s => [s, 0]))
  for (const u of us) conta.set(u.status_exibicao, (conta.get(u.status_exibicao) ?? 0) + 1)
  return [...conta.entries()].map(([status, total]) => ({ status, total }))
}

export interface FiltroUnidades { status: string[]; uf: string[]; busca: string }

export function filtrarUnidades(us: UnidadeRepasse[], f: FiltroUnidades): UnidadeRepasse[] {
  const busca = normalizarTexto(f.busca)
  return us.filter(u =>
    (f.status.length === 0 || f.status.includes(u.status_exibicao)) &&
    (f.uf.length === 0 || f.uf.includes(u.uf ?? '')) &&
    (!busca || normalizarTexto(`${u.unidade ?? ''} ${u.nome}`).includes(busca)))
}

function distancia(a: string, b: string): number {
  const linha = Array.from({ length: b.length + 1 }, (_, i) => i)
  for (let i = 1; i <= a.length; i++) {
    let diag = linha[0]
    linha[0] = i
    for (let j = 1; j <= b.length; j++) {
      const acima = linha[j]
      linha[j] = Math.min(linha[j] + 1, linha[j - 1] + 1, diag + (a[i - 1] === b[j - 1] ? 0 : 1))
      diag = acima
    }
  }
  return linha[b.length]
}

/** Mesma marca e nome da unidade igual ou quase (erro de digitação: "Santa"/"Santana", "Riberão"). */
function repetidas(us: UnidadeRepasse[]): Set<string> {
  const ids = new Set<string>()
  const nomes = us.map(u => ({ id: u.id_empresa, marca: u.marca, n: normalizarTexto(u.unidade) }))
  for (let i = 0; i < nomes.length; i++) {
    for (let j = i + 1; j < nomes.length; j++) {
      const a = nomes[i], b = nomes[j]
      if (!a.n || !b.n || a.marca !== b.marca) continue
      const limite = Math.max(2, Math.floor(Math.max(a.n.length, b.n.length) * 0.2))
      if (distancia(a.n, b.n) <= limite) { ids.add(a.id); ids.add(b.id) }
    }
  }
  return ids
}

export type MotivoCadastro = 'Nome fora do padrão' | 'Sem status' | 'Sem data de entrada' | 'Sem UF no nome' | 'Repetida'

export function cadastroAConferir(us: UnidadeRepasse[]): { id_empresa: string; unidade: string; link_rd: string; motivos: MotivoCadastro[] }[] {
  const rep = repetidas(us)
  return us
    .map(u => {
      const motivos: MotivoCadastro[] = []
      if (!u.prefixo || !u.marca) motivos.push('Nome fora do padrão')
      if (!u.status) motivos.push('Sem status')
      if (u.entrada_estimada) motivos.push('Sem data de entrada')
      if (!u.uf) motivos.push('Sem UF no nome')
      if (rep.has(u.id_empresa)) motivos.push('Repetida')
      return { id_empresa: u.id_empresa, unidade: u.unidade ?? u.nome, link_rd: u.link_rd, motivos }
    })
    .filter(x => x.motivos.length > 0)
    .sort((a, b) => a.unidade.localeCompare(b.unidade, 'pt-BR'))
}

export function kpisNegocios(ns: NegocioRepasse[], hoje: Date) {
  const mes = hojeLocal(hoje).slice(0, 7)
  let abertos = 0, novosNoMes = 0, ganhos = 0, perdidos = 0
  for (const n of ns) {
    if (n.situacao === 'Em andamento') abertos++
    else if (n.situacao === 'Ganho') ganhos++
    else if (n.situacao === 'Perdido') perdidos++
    if (toLocalDate(n.criado_em)?.slice(0, 7) === mes) novosNoMes++
  }
  return { abertos, novosNoMes, ganhos, perdidos }
}

export interface EtapaFunil { id_etapa: string; etapa: string; ordem: number | null; abertos: number }

function ordenarEtapas(a: { ordem: number | null; etapa: string }, b: { ordem: number | null; etapa: string }) {
  if (a.ordem === null && b.ordem === null) return a.etapa.localeCompare(b.etapa, 'pt-BR')
  if (a.ordem === null) return 1
  if (b.ordem === null) return -1
  return a.ordem - b.ordem
}

export function funilNegocios(ns: NegocioRepasse[]): EtapaFunil[] {
  const porEtapa = new Map<string, EtapaFunil>()
  for (const n of ns) {
    if (n.situacao !== 'Em andamento') continue
    const id = n.id_etapa ?? n.etapa ?? '?'
    const e = porEtapa.get(id) ?? { id_etapa: id, etapa: n.etapa ?? 'Etapa sem nome', ordem: n.ordem_etapa, abertos: 0 }
    e.abertos++
    porEtapa.set(id, e)
  }
  return [...porEtapa.values()].sort(ordenarEtapas)
}

export function matrizUnidadeEtapa(ns: NegocioRepasse[]): { unidade: string; id_empresa: string | null; porEtapa: Record<string, number>; total: number }[] {
  const porUnidade = new Map<string, { unidade: string; id_empresa: string | null; porEtapa: Record<string, number>; total: number }>()
  for (const n of ns) {
    if (n.situacao !== 'Em andamento') continue
    const k = chaveUnidade(n)
    const l = porUnidade.get(k) ?? { unidade: n.unidade, id_empresa: n.id_empresa, porEtapa: {}, total: 0 }
    const e = n.id_etapa ?? n.etapa ?? '?'
    l.porEtapa[e] = (l.porEtapa[e] ?? 0) + 1
    l.total++
    porUnidade.set(k, l)
  }
  return [...porUnidade.values()].sort((a, b) => {
    if (a.id_empresa === null) return 1
    if (b.id_empresa === null) return -1
    return b.total - a.total || a.unidade.localeCompare(b.unidade, 'pt-BR')
  })
}

export interface FiltroNegocios {
  unidades: string[]      // chaveUnidade (id_empresa ou SEM_UNIDADE)
  etapas: string[]        // id_etapa
  situacoes: string[]
  responsaveis: string[]
  criadoDe: string | null // YYYY-MM-DD, inclusivo
  criadoAte: string | null
}

export function filtrarNegocios(ns: NegocioRepasse[], f: FiltroNegocios): NegocioRepasse[] {
  return ns.filter(n => {
    if (f.unidades.length && !f.unidades.includes(chaveUnidade(n))) return false
    if (f.etapas.length && !f.etapas.includes(n.id_etapa ?? '')) return false
    if (f.situacoes.length && !f.situacoes.includes(n.situacao)) return false
    if (f.responsaveis.length && !f.responsaveis.includes(n.responsavel ?? '')) return false
    const criado = toLocalDate(n.criado_em)
    if (f.criadoDe && (!criado || criado < f.criadoDe)) return false
    if (f.criadoAte && (!criado || criado > f.criadoAte)) return false
    return true
  })
}
