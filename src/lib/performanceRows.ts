import type { FunnelRow } from '@/lib/funnelTypes'
import type { EventCountOptions, FunnelEventRow, PeriodWindow, SalesMode, StageKey, ViewModes } from '@/lib/metrics'
import { dealKey, eventsInStage, isInWindow, matchesStage, saleUnits } from '@/lib/metrics'
import type { MembroRoster } from '@/hooks/useRosterVendas'
import type { MetaAgregada } from '@/hooks/useMetasPerformance'
import { findMeta } from '@/hooks/useMetasPerformance'
import { EX_INTEGRANTES, SEM_RESPONSAVEL } from '@/lib/equipe'
import { eventoCreditaSdr, sdrCreditado } from '@/lib/creditoSdr'

export type GrupoLinha = 'ex-integrantes' | 'sem-responsavel'

export interface SdrRow {
  nome: string
  mql: number; sql: number; rr: number; sal: number
  /** Passagens/deals pela etapa "No Show" creditados ao SDR do ciclo — mesma
   *  contagem do card "SQL → No-show" (`countStageEvents('No Show')`). */
  noShow: number
  metaSql: number
  /** Reuniões (sessões): R1 individual conta 1, LIVE conta 1 por SDR que teve
   *  negócio nela. Só existe quando a tela passa `reunioesPorPessoa`. */
  reunioes?: number
  /** Meta de Diagnóstico (`meta_reuniao_realizada`) e de SAL (`meta_volume_sal`). */
  metaRr: number
  metaSal: number
  pctAting: number
  mqlToSql: number
  /** Linha de soma, sem posição no ranking: quem saiu do time (`EX_INTEGRANTES`)
   *  ou negócio sem responsável (`SEM_RESPONSAVEL`). */
  grupo?: GrupoLinha
}

export interface CloserRow {
  nome: string
  rr: number; sal: number; cof: number
  /** Reuniões (sessões) conduzidas: a LIVE conta 1 para quem conduziu. Só
   *  existe quando a tela passa `reunioesPorPessoa`. */
  reunioes?: number
  /** Vendas na janela — negócios, ou unidades quando `salesMode = 'units'`
   *  (mesma regra de `countSales`: `saleUnits`, piso 1 por deal). */
  ganhos: number; faturamento: number
  metaFinanceira: number
  pctAting: number
  winRate: number
  /** Linha de soma, sem posição no ranking: quem saiu do time (`EX_INTEGRANTES`)
   *  ou negócio sem responsável (`SEM_RESPONSAVEL`). */
  grupo?: GrupoLinha
}

const key = (s: string | null | undefined) => (s ?? '').trim().toLowerCase()

/**
 * Contagem por evento — a MESMA dos cards (`countStageEvents`, com o mesmo
 * `opts` de escopo/safra). Cada evento é creditado ao SDR/Closer do CICLO dele.
 * Assim a soma da tabela é o card: valem a trava de funil da "Reunião Agendada
 * SQL", o toggle Passagens e a reentrada na etapa em outro mês.
 *
 * Sem ela, a tabela cai na data da etapa gravada na linha do deal — uma data
 * só por ciclo e sem a trava de funil (set/26: card SQL do Thiago 23 × tabela
 * 22, da Vanessa 19 × 20).
 */
export interface ContagemPorEvento {
  eventos: FunnelEventRow[]
  modes: ViewModes
  opts?: EventCountOptions
}

function eventosPorCiclo(
  c: ContagemPorEvento, stage: StageKey, win: PeriodWindow,
): Map<string, number> {
  const out = new Map<string, number>()
  for (const e of eventsInStage(c.eventos, stage, win, c.modes, c.opts)) {
    const k = dealKey({ id_lead: e.id_deal, ciclo: e.ciclo })
    out.set(k, (out.get(k) ?? 0) + 1)
  }
  return out
}

/**
 * Mesma contagem, separada pelo crédito do SDR (autoagendamento, 07/12/2026):
 * `com` = eventos que creditam o SDR do ciclo; `sem` = depois do corte, vão
 * para "Sem SDR".
 */
function eventosPorCicloSdr(
  c: ContagemPorEvento, stage: StageKey, win: PeriodWindow,
): { com: Map<string, number>; sem: Map<string, number> } {
  const com = new Map<string, number>()
  const sem = new Map<string, number>()
  for (const e of eventsInStage(c.eventos, stage, win, c.modes, c.opts)) {
    const k = dealKey({ id_lead: e.id_deal, ciclo: e.ciclo })
    const alvo = eventoCreditaSdr(e) ? com : sem
    alvo.set(k, (alvo.get(k) ?? 0) + 1)
  }
  return { com, sem }
}

/**
 * Em que linha da tabela cada negócio entra, pra soma fechar com o card:
 * - pessoa ativa no cadastro: linha com o nome, mesmo fora do cargo da tabela
 *   (ex.: a SDR que fecha como Closer no Instituto do Autismo);
 * - inativa ou fora do cadastro: soma em `EX_INTEGRANTES`, sem nome;
 * - sem responsável: soma em `SEM_RESPONSAVEL` ("Sem SDR"/"Sem Closer").
 * Quem é do cargo da tabela aparece mesmo zerado (acompanha a meta); o resto,
 * só com número no período.
 */
const EX_KEY = '#ex-integrantes'
const SEM_KEY = '#sem-responsavel'

function classificador(roster: MembroRoster[], cargos: string[]) {
  const ativos = new Set(roster.filter(r => r.ativo).map(r => key(r.nome)))
  const doCargo = new Set(roster.filter(r => r.ativo && r.cargo && cargos.includes(r.cargo)).map(r => key(r.nome)))
  return {
    chave(nome: string | undefined): string {
      if (!nome) return SEM_KEY
      const k = key(nome)
      // Sem cadastro carregado ninguém vira Ex-integrantes (o mesmo de `saiuDoTime`).
      return ativos.size && !ativos.has(k) ? EX_KEY : k
    },
    sempreVisivel: (chave: string) => doCargo.has(chave),
    nomesEx: roster.filter(r => !r.ativo).map(r => r.nome),
  }
}

function grupoDaChave(chave: string): GrupoLinha | undefined {
  return chave === EX_KEY ? 'ex-integrantes' : chave === SEM_KEY ? 'sem-responsavel' : undefined
}

/** Pessoas no ranking primeiro; depois Ex-integrantes e Sem responsável, sem posição. */
const ORDEM_GRUPO: Record<string, number> = { 'ex-integrantes': 1, 'sem-responsavel': 2 }
function ordenarComGrupos<T extends { grupo?: GrupoLinha }>(linhas: T[], cmp: (a: T, b: T) => number): T[] {
  return linhas.sort((a, b) => (ORDEM_GRUPO[a.grupo ?? ''] ?? 0) - (ORDEM_GRUPO[b.grupo ?? ''] ?? 0) || cmp(a, b))
}

function nomeDaLinha(chave: string, nome: string | undefined, sem: string): string {
  return chave === EX_KEY ? EX_INTEGRANTES : chave === SEM_KEY ? sem : nome!
}

/**
 * Soma as reuniões (`resumirReunioes().porSdr/porCloser`, chave = nome cru,
 * '' = sem responsável) na linha de cada pessoa, com a mesma classificação das
 * outras colunas. Cria a linha de quem só tem reunião (Closer que conduziu a
 * LIVE e cujos negócios estão no nome de outra pessoa).
 */
function somarReunioes<T extends { reunioes?: number }>(
  reunioesPorPessoa: Map<string, number> | undefined,
  bucket: Map<string, T>, nomeOriginal: Map<string, string>,
  chave: (nome: string | undefined) => string, vazio: () => Omit<T, 'reunioes'>, sem: string,
): void {
  if (!reunioesPorPessoa) return
  for (const cur of bucket.values()) cur.reunioes = 0
  for (const [nomeCru, n] of reunioesPorPessoa) {
    const nome = nomeCru.trim() || undefined
    const normalized = chave(nome)
    const cur = bucket.get(normalized) ?? ({ ...vazio(), reunioes: 0 } as T)
    cur.reunioes = (cur.reunioes ?? 0) + n
    bucket.set(normalized, cur)
    if (!nomeOriginal.has(normalized)) nomeOriginal.set(normalized, nomeDaLinha(normalized, nome, sem))
  }
}

export function buildSdrRows(
  rows: FunnelRow[], win: PeriodWindow, metas: MetaAgregada[], roster: MembroRoster[],
  contagem?: ContagemPorEvento,
  reunioesPorPessoa?: Map<string, number>,
): SdrRow[] {
  const linhaDe = classificador(roster, ['SDR', 'SDR/Closer'])
  const ev = contagem && {
    sql: eventosPorCicloSdr(contagem, 'Reunião Agendada SQL', win),
    rr: eventosPorCicloSdr(contagem, 'Diagnóstico', win),
    sal: eventosPorCicloSdr(contagem, 'SAL', win),
    noShow: eventosPorCicloSdr(contagem, 'No Show', win),
  }
  type Contas = { mql: number; sql: number; rr: number; sal: number; noShow: number; reunioes?: number }
  const bucket = new Map<string, Contas>()
  const nomeOriginal = new Map<string, string>()
  const linha = (nomeCru: string | null | undefined): Contas => {
    const nome = nomeCru?.trim() || undefined
    const normalized = linhaDe.chave(nome)
    const cur = bucket.get(normalized) ?? { mql: 0, sql: 0, rr: 0, sal: 0, noShow: 0 }
    bucket.set(normalized, cur)
    if (!nomeOriginal.has(normalized)) nomeOriginal.set(normalized, nomeDaLinha(normalized, nome, SEM_RESPONSAVEL.sdr))
    return cur
  }

  for (const r of rows) {
    if (r.status_atual === 'Excluído') continue
    // A linha do SDR do ciclo existe mesmo zerada (acompanha a meta). Cada etapa vai
    // para quem leva o crédito NAQUELE instante: depois do corte do autoagendamento,
    // "Sem SDR" (sdrCreditado / credita_sdr).
    linha(r.nome_sdr)
    const naData = (data: string | null, campo: 'mql' | 'sql' | 'rr' | 'sal' | 'noShow') => {
      if (isInWindow(data, win)) linha(sdrCreditado(r, data))[campo]++
    }
    naData(r.data_novo_mql, 'mql')
    if (ev) {
      const k = dealKey(r)
      for (const campo of ['sql', 'rr', 'sal', 'noShow'] as const) {
        const com = ev[campo].com.get(k) ?? 0
        const sem = ev[campo].sem.get(k) ?? 0
        if (com) linha(r.nome_sdr)[campo] += com
        if (sem) linha(null)[campo] += sem
      }
    } else {
      naData(r.data_agendamento_reuniao_sql, 'sql')
      naData(r.data_reuniao_realizada, 'rr')
      naData(r.data_sal, 'sal')
      naData(r.data_no_show, 'noShow')
    }
  }
  somarReunioes(reunioesPorPessoa, bucket, nomeOriginal, linhaDe.chave,
    () => ({ mql: 0, sql: 0, rr: 0, sal: 0, noShow: 0 }), SEM_RESPONSAVEL.sdr)

  const linhas = Array.from(bucket.entries()).map(([normalized, v]): SdrRow & { _chave: string } => {
    const grupo = grupoDaChave(normalized)
    const nome = nomeOriginal.get(normalized)!
    // Ex-integrantes: soma das metas de quem saiu; Sem SDR: sem meta.
    const metaDe = (campo: 'metaSql' | 'metaReuniao' | 'metaSal') => grupo === 'ex-integrantes'
      ? linhaDe.nomesEx.reduce((s, n) => s + (findMeta(metas, n, 'SDR')?.[campo] ?? 0), 0)
      : grupo ? 0 : findMeta(metas, nome, 'SDR')?.[campo] ?? 0
    const metaSql = metaDe('metaSql')
    return {
      nome, ...v,
      metaSql,
      metaRr: metaDe('metaReuniao'),
      metaSal: metaDe('metaSal'),
      pctAting: metaSql > 0 ? (v.sql / metaSql) * 100 : 0,
      mqlToSql: v.mql > 0 ? (v.sql / v.mql) * 100 : 0,
      ...(grupo ? { grupo } : {}),
      _chave: normalized,
    }
  }).filter(l => linhaDe.sempreVisivel(l._chave) || l.mql + l.sql + l.rr + l.sal + l.noShow + l.metaSql + (l.reunioes ?? 0) > 0)
    .map(({ _chave, ...l }) => l)
  return ordenarComGrupos(linhas, (a, b) => b.pctAting - a.pctAting || b.sql - a.sql)
}

export function buildCloserRows(
  rows: FunnelRow[], win: PeriodWindow, metas: MetaAgregada[], roster: MembroRoster[],
  salesMode: SalesMode = 'deals',
  contagem?: ContagemPorEvento,
  reunioesPorPessoa?: Map<string, number>,
): CloserRow[] {
  const linhaDe = classificador(roster, ['Closer', 'SDR/Closer'])
  const ev = contagem && {
    rr: eventosPorCiclo(contagem, 'Diagnóstico', win),
    sal: eventosPorCiclo(contagem, 'SAL', win),
    cof: eventosPorCiclo(contagem, 'Oportunidade COF', win),
  }
  const bucket = new Map<string, { rr: number; sal: number; cof: number; ganhos: number; faturamento: number; reunioes?: number }>()
  const nomeOriginal = new Map<string, string>()

  for (const r of rows) {
    if (r.status_atual === 'Excluído') continue
    const nome = r.nome_closer?.trim()
    const normalized = linhaDe.chave(nome)
    const cur = bucket.get(normalized) ?? { rr: 0, sal: 0, cof: 0, ganhos: 0, faturamento: 0 }
    if (ev) {
      const k = dealKey(r)
      cur.rr += ev.rr.get(k) ?? 0
      cur.sal += ev.sal.get(k) ?? 0
      cur.cof += ev.cof.get(k) ?? 0
    } else {
      if (isInWindow(r.data_reuniao_realizada, win)) cur.rr++
      if (isInWindow(r.data_sal, win)) cur.sal++
      if (isInWindow(r.data_oportunidade, win)) cur.cof++
    }
    // Mesma trava do card (`countSales`): com "Deals criados no período" vale a
    // safra do MQL, não a data da venda.
    const venda = contagem ? matchesStage(r, 'Fechamento', win, contagem.modes) : r.status_atual === 'Ganho' && isInWindow(r.data_venda, win)
    if (venda) {
      // Toggle Negócios×Unidades da FilterBar — sem isso a coluna GANHOS da
      // tabela divergia do card Fechamentos, que já usava countSales.
      cur.ganhos += salesMode === 'units' ? saleUnits(r) : 1
      cur.faturamento += r.valor_contrato ?? 0
    }
    bucket.set(normalized, cur)
    if (!nomeOriginal.has(normalized)) nomeOriginal.set(normalized, nomeDaLinha(normalized, nome, SEM_RESPONSAVEL.closer))
  }
  somarReunioes(reunioesPorPessoa, bucket, nomeOriginal, linhaDe.chave,
    () => ({ rr: 0, sal: 0, cof: 0, ganhos: 0, faturamento: 0 }), SEM_RESPONSAVEL.closer)

  const linhas = Array.from(bucket.entries()).map(([normalized, v]): CloserRow & { _chave: string } => {
    const grupo = grupoDaChave(normalized)
    const nome = nomeOriginal.get(normalized)!
    const metaFinanceira = grupo === 'ex-integrantes'
      ? linhaDe.nomesEx.reduce((s, n) => s + (findMeta(metas, n, 'Closer')?.metaFinanceira ?? 0), 0)
      : grupo ? 0 : findMeta(metas, nome, 'Closer')?.metaFinanceira ?? 0
    return {
      nome, ...v,
      metaFinanceira,
      pctAting: metaFinanceira > 0 ? (v.faturamento / metaFinanceira) * 100 : 0,
      winRate: v.rr > 0 ? (v.ganhos / v.rr) * 100 : 0,
      ...(grupo ? { grupo } : {}),
      _chave: normalized,
    }
  }).filter(l => linhaDe.sempreVisivel(l._chave) || l.rr + l.sal + l.cof + l.ganhos + l.faturamento + l.metaFinanceira + (l.reunioes ?? 0) > 0)
    .map(({ _chave, ...l }) => l)
  return ordenarComGrupos(linhas, (a, b) => b.pctAting - a.pctAting || b.faturamento - a.faturamento)
}
