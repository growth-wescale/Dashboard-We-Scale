// supabase/functions/distribuir-lead/index.ts
// Recebe o webhook de conversão do RD Marketing e cria o deal no RD CRM com o SDR escolhido
// pelo peso da meta. Spec: docs/superpowers/specs/2026-10-16-distribuicao-leads-sdr-design.md
//
// Fluxo por conversão:
//   1. autentica (?chave= = Vault distribuicao_webhook_chave) e normaliza o payload
//   2. rpc distribuicao_processar(payload): roteia, dedup, barreira, escolhe, grava o registro
//   3. se 'atribuido'/'fallback': POST /deals no RD CRM (rd.ts) → rpc distribuicao_fechar. Se o
//      e-mail já tem contato no RD, o deal nasce sem contato e é ligado a ele (contato.ts); senão,
//      nasce com contato novo como antes
//   3a. deal criado: nota e tarefa da regra (o que a automação do RD fazia dentro do deal) e, se o
//       lead já tinha deal aberto, a anotação da reconversão (deal_pronto.reconversao)
//   3b. deal criado e a regra tem conversao_cof: registra a conversão no RD Marketing (rdmkt.ts),
//       que dispara a automação da COF → rpc distribuicao_marcar_cof
//   3c. regra de agendamento direto (deal_pronto.agendamento, página da VSL do Odonto Legacy):
//       criar = POST como acima + mover para a Reunião Agendada SQL do SDR; mover/anotar = negócio
//       que já existe (lido no RD, dono não muda; revisarAcao confere etapa e status no RD antes). Etapa, dados da R1, anotação e tarefas de
//       confirmação em agendaDireta.ts. 'duplicado' com nota_em = lead que já agendou pela página
//       converteu de novo: anota no negócio existente
//   4. erro ou fallback → alerta no Teams; 1 linha em sync_execucao (job distribuir_lead,
//      status 'success' ou 'failure' — a tabela tem CHECK e descarta qualquer outro valor)
// Responde 200 sempre que o registro foi gravado. 500 só se nem gravar deu. O RD Marketing NÃO
// reenvia webhook que falhou (visto na queda da API de 18–19/10).
//
// ?reprocessar=<id>: refaz só o passo 3 sobre o registro em 'erro' ou preso (atribuido/fallback
// sem id_deal — rpc distribuicao_reabrir). Antes de reprocessar um timeout, conferir no RD.
//
// Formatos aceitos: o da API 2.0 ({event_identifier, contact{...}}) e o legado da tela do RD
// ({leads:[{uuid,email,name,custom_fields{...},last_conversion{content:{identificador}}}]}) — este
// último vira o primeiro, com os campos personalizados achatados em cf_<nome>. Observado em
// 16/10/2026: o webhook criado pela tela manda o legado, inclusive eventos do CRM ("Tarefa
// atualizada no RD Station CRM") como conversão — sem regra vigente, são ignorados sem log.
import { createClient } from 'jsr:@supabase/supabase-js@2'
import { criarDealNoRd, criarNotaNoRd, criarTarefaNoRd, lerDealNoRd, montarCorpoDeal, type DealPronto } from './rd.ts'
import { aplicarAgendamento, revisarAcao } from './agendaDireta.ts'
import { buscarContatosPorEmail, criarContatoNoDeal, escolherContato, ligarDealAoContato, montarNotaReconversao, type ContatoRd } from './contato.ts'
import { enviarConversaoCof } from './rdmkt.ts'

const DASHBOARD_URL = 'https://dashboard.srv1816822.hstgr.cloud/distribuicao-leads'

// deno-lint-ignore no-explicit-any
type Sb = any
type Conversao = { event_identifier: string | null; contact: Record<string, unknown>; event_type?: string; raw: unknown }

const segredos = new Map<string, string>()
async function segredo(sb: Sb, nome: string): Promise<string> {
  const cache = segredos.get(nome)
  if (cache) return cache
  const { data, error } = await sb.rpc('get_secret', { secret_name: nome })
  if (error || !data) throw new Error(`get_secret ${nome}: ${error?.message || 'vazio'}`)
  segredos.set(nome, data as string)
  return data as string
}

function respond(body: unknown, status: number) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

function slug(s: string): string {
  return s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '')
}

/** Aceita o formato da API 2.0 e o legado (leads[]); devolve uma conversão por lead. */
export function normalizarPayloads(body: unknown): Conversao[] {
  // deno-lint-ignore no-explicit-any
  const b = body as any
  if (b && Array.isArray(b.leads)) {
    return b.leads.map((l: Record<string, unknown>) => {
      const contact: Record<string, unknown> = { ...l }
      const cfs = (l.custom_fields ?? {}) as Record<string, unknown>
      for (const [k, v] of Object.entries(cfs)) contact[k.startsWith('cf_') ? k : `cf_${slug(k)}`] = v
      delete contact.custom_fields
      // deno-lint-ignore no-explicit-any
      const lc = (l.last_conversion ?? {}) as any
      const ident = lc?.conversion_identifier ?? lc?.content?.identificador ?? lc?.content?.identifier ?? lc?.identificador ?? lc?.identifier ?? null
      return { event_identifier: ident ? String(ident) : null, contact, event_type: 'WEBHOOK.CONVERTED', raw: l }
    })
  }
  if (b && typeof b === 'object' && ('event_identifier' in b || 'contact' in b)) {
    return [{ event_identifier: b.event_identifier ?? null, contact: (b.contact ?? {}) as Record<string, unknown>, event_type: b.event_type, raw: b }]
  }
  return []
}

async function logar(sb: Sb, iniciadoEm: string, status: string, checkpoint: Record<string, unknown>, erro?: string) {
  try {
    await sb.from('sync_execucao').insert({ job: 'distribuir_lead', iniciado_em: iniciadoEm, terminado_em: new Date().toISOString(), status, erro: erro ?? null, checkpoint })
  } catch (_) { /* log nunca derruba a execução */ }
}

async function alertarTeams(sb: Sb, titulo: string, texto: string) {
  try {
    const url = await segredo(sb, 'teams_alertas_url')
    await fetch(url, {
      method: 'POST', headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ titulo, texto, link: DASHBOARD_URL }), signal: AbortSignal.timeout(8_000),
    })
  } catch (_) { /* alerta é melhor esforço */ }
}

async function configInt(sb: Sb, chave: string, padrao: number): Promise<number> {
  const { data } = await sb.from('distribuicao_config').select('valor').eq('chave', chave).maybeSingle()
  const n = Number(data?.valor)
  return Number.isFinite(n) && n > 0 ? n : padrao
}

type FimRd = { id_deal: string | null; erro: string | null; tentativas: number; cof?: string | null; acao?: string }

/** Passo 3: POST no RD + fechar o registro + alerta. Devolve o que foi gravado. */
async function criarEFechar(sb: Sb, atribuicaoId: number, marca: string, deal: DealPronto, resultado: string, tentativasAnteriores = 0): Promise<FimRd> {
  if (deal.agendamento && deal.agendamento.acao !== 'criar') return await agendaEmNegocioExistente(sb, atribuicaoId, marca, deal, tentativasAnteriores)
  const token = await segredo(sb, 'rd_token')
  const tentativas = await configInt(sb, 'retries_rd', 3)
  // Contato que já existe no RD com esse e-mail: o deal nasce sem contato e é ligado a ele.
  let contato: ContatoRd | null = null
  const errosContato: string[] = []
  try {
    contato = escolherContato(await buscarContatosPorEmail(token, deal.contato.email))
  } catch (e) {
    errosContato.push(`busca do contato: ${(e as Error)?.message ?? String(e)}`.slice(0, 300))
  }
  const r = await criarDealNoRd(token, deal, { tentativas, semContato: !!contato })
  const totalTentativas = tentativasAnteriores + r.tentativas
  const { error: erroFechar } = await sb.rpc('distribuicao_fechar', { p_id: atribuicaoId, p_id_deal: r.id ?? null, p_erro: r.erro ?? null, p_tentativas: totalTentativas })
  if (erroFechar) {
    // O deal pode existir no RD e o registro ficar "preso" (atribuido sem id_deal). A view de saúde
    // mostra como presos_sem_deal e o Reprocessar reabre; aqui só avisa com o id, pra ninguém
    // criar de novo sem olhar.
    await alertarTeams(sb, 'Distribuição de leads · registro não fechou',
      `${marca} · ${deal.contato.email} · deal ${r.id ?? '(não criado)'} · registro #${atribuicaoId} · ${String(erroFechar.message).slice(0, 200)}`)
  }
  if (r.erro) {
    await alertarTeams(sb, 'Distribuição de leads · erro ao criar deal',
      `${marca} · ${deal.contato.email} · ${r.erro.slice(0, 300)} · registro #${atribuicaoId} (reprocessar no dashboard)`)
  } else if (resultado === 'fallback') {
    await alertarTeams(sb, 'Distribuição de leads · responsável padrão',
      `${marca} · ${deal.contato.email} · nenhum SDR elegível, deal ${r.id} foi para o responsável padrão · registro #${atribuicaoId}`)
  }
  if (r.id) {
    let idContato: string | null = null
    let reaproveitado = false
    if (contato) {
      const e = await ligarDealAoContato(token, contato, r.id)
      if (!e) { idContato = contato.id; reaproveitado = true }
      else {
        errosContato.push(e)
        const novo = await criarContatoNoDeal(token, deal.contato, r.id)
        if (novo.erro) errosContato.push(`contato novo: ${novo.erro}`)
        idContato = novo.id ?? null
      }
    }
    await sb.from('distribuicao_atribuicao').update({ contato_rd: idContato, contato_reaproveitado: contato ? reaproveitado : false }).eq('id', atribuicaoId)
    if (errosContato.length) {
      await alertarTeams(sb, 'Distribuição de leads · contato do deal',
        `${marca} · deal ${r.id} criado, mas: ${errosContato.join(' | ').slice(0, 300)} · registro #${atribuicaoId}`)
    }
  }
  if (r.id && deal.agendamento) {
    const atuais: Record<string, string | null> = {}
    for (const c of montarCorpoDeal(deal, true).deal.deal_custom_fields) atuais[c.custom_field_id] = Array.isArray(c.value) ? c.value.join(', ') : c.value
    await extrasDoAgendamento(sb, token, atribuicaoId, marca, deal, r.id, deal.user_id, atuais)
  } else if (r.id && (deal.nota || deal.tarefa || deal.reconversao)) await criarExtras(sb, token, atribuicaoId, marca, deal, r.id)
  let cof: string | null = null
  if (r.id && deal.conversao_cof) cof = await dispararCof(sb, atribuicaoId, marca, deal, r.id)
  return { id_deal: r.id ?? null, erro: r.erro ?? null, tentativas: totalTentativas, ...(deal.conversao_cof ? { cof } : {}) }
}

/** Passo 3a: anotação da reconversão, nota e tarefa no deal. Falha não desfaz o deal: grava extras_erro e avisa. */
async function criarExtras(sb: Sb, token: string, atribuicaoId: number, marca: string, deal: DealPronto, idDeal: string) {
  const erros: string[] = []
  const notaReconv = montarNotaReconversao(deal.reconversao, deal.nome_sdr)
  if (notaReconv) { const e = await criarNotaNoRd(token, idDeal, deal.user_id, notaReconv); if (e) erros.push(e) }
  if (deal.nota) { const e = await criarNotaNoRd(token, idDeal, deal.user_id, deal.nota); if (e) erros.push(e) }
  if (deal.tarefa) { const e = await criarTarefaNoRd(token, idDeal, deal.user_id, deal.tarefa); if (e) erros.push(e) }
  const erro = erros.length ? erros.join(' | ').slice(0, 500) : null
  await sb.rpc('distribuicao_marcar_extras', { p_id: atribuicaoId, p_erro: erro })
  if (erro) {
    await alertarTeams(sb, 'Distribuição de leads · nota/tarefa não criada',
      `${marca} · deal ${idDeal} criado, mas: ${erro.slice(0, 300)} · registro #${atribuicaoId}`)
  }
}

/** Passo 3c (mover/anotar): negócio que já existe. Lê no RD (dono e campos), fecha o registro com o id dele e aplica o agendamento. */
async function agendaEmNegocioExistente(sb: Sb, atribuicaoId: number, marca: string, deal: DealPronto, tentativasAnteriores: number): Promise<FimRd> {
  const token = await segredo(sb, 'rd_token')
  const ag = deal.agendamento!
  const id = ag.id_deal_existente ?? ''
  const tentativas = tentativasAnteriores + 1
  const lido: Awaited<ReturnType<typeof lerDealNoRd>> = id ? await lerDealNoRd(token, id) : { ok: false, status: 0, erro: 'agendamento sem id_deal_existente' }
  const acao = id ? revisarAcao(ag, lido) : null
  if (acao === 'criar') {
    // O negócio que o espelho via foi apagado ou fechado no RD: cria outro, como para quem não tem negócio aberto.
    const novo: DealPronto = { ...deal, agendamento: { ...ag, acao: 'criar', id_deal_existente: null } }
    await sb.from('distribuicao_atribuicao').update({
      deal_pronto: novo, motivo: `agendou pela página: o deal ${id} estava ${lido.ok ? 'fechado' : 'apagado'} no RD, cria outro`,
    }).eq('id', atribuicaoId)
    return await criarEFechar(sb, atribuicaoId, marca, novo, 'atribuido', tentativasAnteriores)
  }
  if (!acao || !lido.ok || !lido.deal) {
    const erro = (lido.erro ?? 'negócio não lido').slice(0, 500)
    await sb.rpc('distribuicao_fechar', { p_id: atribuicaoId, p_id_deal: null, p_erro: erro, p_tentativas: tentativas })
    await alertarTeams(sb, 'Distribuição de leads · agendamento pela página',
      `${marca} · ${deal.contato.email} · não consegui ler o deal ${id}: ${erro.slice(0, 250)} · registro #${atribuicaoId} (reprocessar no dashboard)`)
    return { id_deal: null, erro, tentativas }
  }
  let atual = deal
  if (acao !== ag.acao) {
    // Mover virou anotar: no RD o negócio já está agendado ou passou para o Closer. Não traz de volta.
    atual = { ...deal, agendamento: { ...ag, acao } }
    await sb.from('distribuicao_atribuicao').update({
      deal_pronto: atual, motivo: `agendou pela página: no RD o deal ${id} já estava agendado ou com o Closer, só anota`,
    }).eq('id', atribuicaoId)
  }
  const { error: erroFechar } = await sb.rpc('distribuicao_fechar', { p_id: atribuicaoId, p_id_deal: id, p_erro: null, p_tentativas: tentativas })
  if (erroFechar) {
    await alertarTeams(sb, 'Distribuição de leads · registro não fechou',
      `${marca} · ${deal.contato.email} · deal ${id} · registro #${atribuicaoId} · ${String(erroFechar.message).slice(0, 200)}`)
  }
  await extrasDoAgendamento(sb, token, atribuicaoId, marca, atual, id, lido.deal.userId ?? deal.user_id, lido.deal.campos)
  return { id_deal: id, erro: null, tentativas, acao }
}

/** Etapa, dados da R1, anotação e tarefas do agendamento. Falha na etapa: o negócio fica onde está e o Reprocessar refaz. */
async function extrasDoAgendamento(sb: Sb, token: string, atribuicaoId: number, marca: string, deal: DealPronto, idDeal: string, userId: string, atuais: Record<string, string | null>) {
  const r = await aplicarAgendamento(token, deal, idDeal, userId, atuais)
  const erro = [r.etapaErro, ...r.erros].filter(Boolean).join(' | ').slice(0, 500) || null
  await sb.rpc('distribuicao_marcar_extras', { p_id: atribuicaoId, p_erro: erro })
  if (r.etapaErro) {
    await alertarTeams(sb, 'Distribuição de leads · agendamento pela página não moveu o deal',
      `${marca} · ${deal.contato.email} · deal ${idDeal} ficou onde estava: ${r.etapaErro.slice(0, 250)} · registro #${atribuicaoId} (Reprocessar refaz)`)
  } else if (r.erros.length) {
    await alertarTeams(sb, 'Distribuição de leads · agendamento pela página incompleto',
      `${marca} · deal ${idDeal}: ${r.erros.join(' | ').slice(0, 300)} · registro #${atribuicaoId}`)
  }
  if (r.avisos.length) {
    await alertarTeams(sb, 'Distribuição de leads · agendamento sem data da R1',
      `${marca} · ${deal.contato.email} · deal ${idDeal}: a página não mandou a data; criada só a ligação de confirmação · registro #${atribuicaoId}`)
  }
}

/** Lead que já agendou pela página converteu de novo: só anota no negócio que existe. */
async function anotarJaAgendou(sb: Sb, atribuicaoId: number, marca: string, idDeal: string) {
  let erro: string | null = null
  try {
    const token = await segredo(sb, 'rd_token')
    const { data } = await sb.from('distribuicao_atribuicao').select('deal_pronto').eq('id', atribuicaoId).maybeSingle()
    const nota: string | null = data?.deal_pronto?.nota ?? null
    if (!nota) return
    const lido = await lerDealNoRd(token, idDeal)
    erro = lido.ok && lido.deal?.userId ? await criarNotaNoRd(token, idDeal, lido.deal.userId, nota) : (lido.erro ?? `deal ${idDeal} sem dono`)
  } catch (e) {
    erro = `nota: ${(e as Error)?.message ?? String(e)}`.slice(0, 300)
  }
  await sb.rpc('distribuicao_marcar_extras', { p_id: atribuicaoId, p_erro: erro })
  if (erro) await alertarTeams(sb, 'Distribuição de leads · nota não criada', `${marca} · deal ${idDeal}: ${erro.slice(0, 300)} · registro #${atribuicaoId}`)
}

/** Passo 3b: conversão da COF no RD Marketing. Falha não desfaz o deal: avisa e fica em cof_erro. */
async function dispararCof(sb: Sb, atribuicaoId: number, marca: string, deal: DealPronto, idDeal: string): Promise<string> {
  let erro: string | null = null
  try {
    const apiKey = await segredo(sb, 'rdmkt_api_key')
    const c = await enviarConversaoCof(apiKey, { identificador: deal.conversao_cof!, email: deal.contato.email, nome: deal.contato.nome })
    erro = c.ok ? null : (c.erro ?? 'falhou')
  } catch (e) {
    erro = `cof: ${(e as Error)?.message ?? String(e)}`.slice(0, 400)
  }
  await sb.rpc('distribuicao_marcar_cof', { p_id: atribuicaoId, p_erro: erro })
  if (erro) {
    await alertarTeams(sb, 'Distribuição de leads · COF não disparou',
      `${marca} · ${deal.contato.email} · deal ${idDeal} criado, mas a conversão ${deal.conversao_cof} não entrou no RD Marketing: ${erro.slice(0, 250)} · registro #${atribuicaoId}`)
  }
  return erro ? 'erro' : 'enviada'
}

async function processarConversao(sb: Sb, c: Conversao, iniciadoEm: string) {
  const payload = { event_type: c.event_type ?? 'WEBHOOK.CONVERTED', event_identifier: c.event_identifier, contact: c.contact }
  const { data, error } = await sb.rpc('distribuicao_processar', { p_payload: payload })
  if (error) throw new Error(`distribuicao_processar: ${error.message}`)
  // deno-lint-ignore no-explicit-any
  const r = data as any
  const resultado: string = r?.resultado
  if (resultado === 'ignorado') return { resultado, motivo: r?.motivo }
  const base = { marca: r.marca, resultado, atribuicao_id: r.atribuicao_id, motivo: r.motivo, nome_sdr: r.nome_sdr }
  if (resultado !== 'atribuido' && resultado !== 'fallback') {
    if (resultado === 'duplicado' && r.nota_em) await anotarJaAgendou(sb, r.atribuicao_id, r.marca, String(r.nota_em))
    await logar(sb, iniciadoEm, 'success', base)
    return base
  }
  const t0 = Date.now()
  const fim = await criarEFechar(sb, r.atribuicao_id, r.marca, r.deal as DealPronto, resultado)
  await logar(sb, iniciadoEm, fim.erro ? 'failure' : 'success', { ...base, ...fim, dt_ms: Date.now() - t0 }, fim.erro ?? undefined)
  return { ...base, ...fim }
}

async function reprocessar(sb: Sb, id: number, autor: string, iniciadoEm: string) {
  const { data, error } = await sb.rpc('distribuicao_reabrir', { p_id: id })
  if (error) return respond({ error: error.message }, 400)
  // deno-lint-ignore no-explicit-any
  const a = data as any
  if (!a?.deal) return respond({ error: 'registro sem deal_pronto' }, 400)
  const fim = await criarEFechar(sb, id, a.marca, a.deal as DealPronto, a.nome_sdr ? 'atribuido' : 'fallback', Number(a.tentativas) || 0)
  // reprocessado_em só quando deu certo: um reprocesso que falhou continua pendente (tentativas acumula o rastro).
  if (!fim.erro) await sb.from('distribuicao_atribuicao').update({ reprocessado_em: new Date().toISOString(), reprocessado_por: autor }).eq('id', id)
  await logar(sb, iniciadoEm, fim.erro ? 'failure' : 'success', { reprocessar: id, marca: a.marca, ...fim }, fim.erro ?? undefined)
  return respond({ ok: !fim.erro, ...fim }, 200)
}

Deno.serve(async (req: Request) => {
  if (req.method === 'OPTIONS') return new Response('ok', { status: 200 })
  if (req.method !== 'POST') return respond({ error: 'method not allowed' }, 405)
  const iniciadoEm = new Date().toISOString()
  const sb = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const url = new URL(req.url)

  let chaveOk = false
  try { chaveOk = (url.searchParams.get('chave') ?? '') === await segredo(sb, 'distribuicao_webhook_chave') } catch (_) { chaveOk = false }
  if (!chaveOk) return respond({ error: 'não autorizado' }, 401)

  const reproc = url.searchParams.get('reprocessar')
  if (reproc) {
    const id = Number(reproc)
    if (!Number.isInteger(id) || id <= 0) return respond({ error: 'reprocessar inválido' }, 400)
    return await reprocessar(sb, id, url.searchParams.get('autor') ?? 'dashboard', iniciadoEm)
  }

  // O RD valida a URL ao criar o webhook com um POST sem conversão: tem que receber 2xx.
  // Corpo vazio/ilegível ou sem conversão → 200 "ignorado" (logado só quando veio algo).
  const texto = await req.text()
  let body: unknown = null
  try { body = texto ? JSON.parse(texto) : null } catch { body = null }
  const conversoes = normalizarPayloads(body)
  if (conversoes.length === 0) {
    if (texto) await logar(sb, iniciadoEm, 'failure', { motivo: 'payload sem event_identifier/contact nem leads[]', amostra: texto.slice(0, 500) }, 'payload inesperado')
    return respond({ ok: true, resultado: 'ignorado', motivo: 'payload sem conversão' }, 200)
  }

  const resultados: unknown[] = []
  for (const c of conversoes) {
    if (!c.contact?.email) { resultados.push({ resultado: 'ignorado', motivo: 'sem e-mail' }); continue }
    if (!c.event_identifier) {
      // Formato que o normalizador não reconheceu: guarda uma amostra pra ajustar o parser.
      await logar(sb, iniciadoEm, 'failure', { motivo: 'conversão sem identificador', amostra: JSON.stringify(c.raw).slice(0, 3000) }, 'sem event_identifier')
      resultados.push({ resultado: 'ignorado', motivo: 'sem identificador de conversão' }); continue
    }
    try {
      resultados.push(await processarConversao(sb, c, iniciadoEm))
    } catch (e) {
      const msg = (e as Error)?.message ?? String(e)
      await logar(sb, iniciadoEm, 'failure', { evento: c.event_identifier, email: c.contact?.email }, msg)
      await alertarTeams(sb, 'Distribuição de leads · falha ao registrar', `${c.event_identifier ?? '?'} · ${c.contact?.email ?? '?'} · ${msg.slice(0, 300)}`)
      return respond({ error: msg, resultados }, 500)
    }
  }
  return respond({ ok: true, resultados }, 200)
})
