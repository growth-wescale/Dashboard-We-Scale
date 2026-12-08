import { describe, expect, it } from 'vitest'
import { aplicarAgendamento, revisarAcao } from './agendaDireta.ts'
import { CF, type AgendamentoPronto, type DealPronto } from './rd.ts'

const TOKEN = 'segredo-do-rd-123'
const ag: AgendamentoPronto = {
  acao: 'mover', id_deal_existente: 'd1', id_etapa_destino: '69380917e00ed10014daaa68', origem: 'Autoagendamento (página)',
  tipo_r1: 'Individual', canal_conexao: 'Página de agendamento', fonte_rd: 'fonte-pagina',
  reuniao: '2026-12-10T14:00:00-03:00', status: 'Programado', link: null, reserva_id: 'r1', closer: 'Thaina Freitas',
  cidade: null, estado: null, fonte_macro: null,
}
const deal = (a: Partial<AgendamentoPronto>): DealPronto => ({
  name: 'Lead', deal_stage_id: '69380917e00ed10014daaa64', user_id: 'u-sdr', campaign_id: null, marca_rd: 'Odonto Legacy', nome_sdr: 'Sarah Padilha',
  contato: { nome: 'Lead', email: 'l@x.com', telefone: null }, utm: { source: null, medium: null, campaign: null, term: null, content: null },
  cidade: null, estado: null, capital: null, campos_extra: {}, agendamento: { ...ag, ...a },
})

type Chamada = { metodo: string; caminho: string; corpo: any }
/** RD falso: GET do negócio devolve a etapa do último PUT com etapa (ou `etapaNoGet`, se dado). */
function rdFalso(status: (c: Chamada) => number = () => 200, etapaNoGet?: string) {
  const chamadas: Chamada[] = []
  let etapa = '69380917e00ed10014daaa64'
  const f = (async (u: string, init: RequestInit) => {
    const c = { metodo: String(init.method ?? 'GET'), caminho: new URL(u).pathname.replace('/api/v1/', ''), corpo: init?.body ? JSON.parse(String(init.body)) : null }
    chamadas.push(c)
    const st = status(c)
    if (c.metodo === 'PUT' && st < 300 && c.corpo?.deal_stage_id) etapa = c.corpo.deal_stage_id
    if (c.metodo === 'GET') return new Response(JSON.stringify({ deal_stage: { _id: etapaNoGet ?? etapa }, user: { _id: 'u-dono' } }), { status: st })
    return new Response('{}', { status: st })
  }) as unknown as typeof fetch
  return { f, chamadas }
}
const agora = new Date('2026-12-07T18:00:00Z') // seg 15:00 em Brasília

describe('aplicarAgendamento', () => {
  it('mover: PUT da etapa com Origem e Canal, PUT da R1, anotação e 3 tarefas; nenhum POST de negócio', async () => {
    const rd = rdFalso()
    const r = await aplicarAgendamento(TOKEN, deal({}), 'd1', 'u-dono', { [CF.cidade]: 'Manaus', [CF.estado]: 'AM', [CF.fonteMacro]: 'Inbound' }, { fetchImpl: rd.f, agora })
    expect(r).toEqual({ etapaErro: null, erros: [], avisos: [] })
    expect(rd.chamadas.map(c => `${c.metodo} ${c.caminho}`)).toEqual(['PUT deals/d1', 'GET deals/d1', 'PUT deals/d1', 'POST activities', 'POST tasks', 'POST tasks', 'POST tasks'])
    const [etapa, , r1] = rd.chamadas
    expect(etapa.corpo.deal_stage_id).toBe('69380917e00ed10014daaa68')
    expect(etapa.corpo.deal.deal_custom_fields).toEqual(expect.arrayContaining([
      { custom_field_id: CF.origemAgendamento, value: 'Autoagendamento (página)' },
      { custom_field_id: CF.canalConexao, value: 'Página de agendamento' },
    ]))
    expect(r1.corpo.deal_stage_id).toBeUndefined()
    expect(r1.corpo.deal.deal_custom_fields).toEqual(expect.arrayContaining([{ custom_field_id: CF.dataR1, value: '10/12/2026' }]))
    expect(rd.chamadas.filter(c => c.caminho === 'tasks').every(c => c.corpo.task.user_ids[0] === 'u-dono')).toBe(true)
    expect(rd.chamadas.find(c => c.caminho === 'activities')!.corpo.activity.text).toContain('Agendou a R1 pela página da VSL para 10/12 às 14:00 com Thaina Freitas')
  })

  it('anotar: não muda a etapa nem a Origem; só os dados da R1 nova (data, hora, status, ID), anotação e 1 ligação', async () => {
    const rd = rdFalso()
    const r = await aplicarAgendamento(TOKEN, deal({ acao: 'anotar' }), 'd1', 'u-dono', {}, { fetchImpl: rd.f, agora })
    expect(r.etapaErro).toBeNull()
    expect(rd.chamadas.map(c => `${c.metodo} ${c.caminho}`)).toEqual(['PUT deals/d1', 'POST activities', 'POST tasks'])
    expect(rd.chamadas[0].corpo.deal_stage_id).toBeUndefined()
    const put = rd.chamadas[0].corpo.deal
    expect(put.deal_custom_fields.map((c: any) => c.custom_field_id).sort()).toEqual([CF.dataR1, CF.statusR1, CF.dataHoraR1, CF.idAgendamento].sort())
    expect(put.deal_custom_fields.map((c: any) => c.custom_field_id)).not.toContain(CF.origemAgendamento)
    expect(rd.chamadas[2].corpo.task.subject).toMatch(/agendou de novo pela página/i)
    expect(rd.chamadas[1].corpo.activity.text).toMatch(/agendou de novo pela página/i)
  })

  it('PUT da etapa com 422: para ali, sem anotação nem tarefas, e devolve o erro da etapa', async () => {
    const rd = rdFalso(c => (c.corpo?.deal_stage_id ? 422 : 200))
    const r = await aplicarAgendamento(TOKEN, deal({}), 'd1', 'u-dono', {}, { fetchImpl: rd.f, agora })
    expect(r.etapaErro).toMatch(/^etapa: .*HTTP 422/)
    expect(rd.chamadas).toHaveLength(1)
  })

  it('PUT da etapa aceito mas o negócio não mudou de etapa: para ali e devolve o erro da etapa', async () => {
    const rd = rdFalso(() => 200, '69380917e00ed10014daaa65')
    const r = await aplicarAgendamento(TOKEN, deal({}), 'd1', 'u-dono', {}, { fetchImpl: rd.f, agora })
    expect(r.etapaErro).toMatch(/^etapa: .*69380917e00ed10014daaa65/)
    expect(rd.chamadas.map(c => `${c.metodo} ${c.caminho}`)).toEqual(['PUT deals/d1', 'GET deals/d1'])
  })

  it('PUT da R1 com erro (ex.: Closer fora da lista) não desfaz o resto', async () => {
    const rd = rdFalso(c => (c.metodo === 'PUT' && !c.corpo.deal_stage_id ? 422 : 200))
    const r = await aplicarAgendamento(TOKEN, deal({}), 'd1', 'u-dono', {}, { fetchImpl: rd.f, agora })
    expect(r.etapaErro).toBeNull()
    expect(r.erros).toHaveLength(1)
    expect(rd.chamadas.filter(c => c.caminho === 'tasks')).toHaveLength(3)
  })

  it('sem data da R1: só a ligação e um aviso', async () => {
    const rd = rdFalso()
    const r = await aplicarAgendamento(TOKEN, deal({ reuniao: null }), 'd1', 'u-dono', {}, { fetchImpl: rd.f, agora })
    expect(r.avisos).toEqual(['agendamento sem data da R1'])
    expect(rd.chamadas.filter(c => c.caminho === 'tasks')).toHaveLength(1)
  })

  it('criar com lead que tinha negócio aberto em outra marca: também anota a reconversão', async () => {
    const rd = rdFalso()
    const d = deal({ acao: 'criar', id_deal_existente: null })
    d.reconversao = { deals: [{ id_deal: 'x9', nome: 'Lead', marca: 'Eletrovias', funil: 'SDR', etapa: 'Tentando Contato', responsavel: 'Xayane', nome_sdr: 'Xayane', por_email: true, por_tel: false }], sdr: null, deal_do_sdr: null, sdr_inelegiveis: [] }
    await aplicarAgendamento(TOKEN, d, 'novo', 'u-sdr', {}, { fetchImpl: rd.f, agora })
    expect(rd.chamadas.filter(c => c.caminho === 'activities')).toHaveLength(2)
  })
})

describe('revisarAcao (confere no RD a decisão tomada pelo espelho)', () => {
  const SDR = '69380917e00ed10014daaa62'
  const lido = (d: Partial<{ idEtapa: string; idFunil: string; fechado: boolean }>) =>
    ({ ok: true, status: 200, deal: { userId: 'u', campos: {}, idEtapa: '69380917e00ed10014daaa65', idFunil: SDR, fechado: false, ...d } })
  const mover = { ...ag, acao: 'mover' as const, funil_esperado: SDR }
  it('negócio apagado no RD (404): cria outro', () => {
    expect(revisarAcao(mover, { ok: false, status: 404 })).toBe('criar')
  })
  it('RD fora do ar (500): não decide (fica em erro para o Reprocessar)', () => {
    expect(revisarAcao(mover, { ok: false, status: 500 })).toBeNull()
  })
  it('negócio perdido ou ganho desde a leitura do espelho: cria outro', () => {
    expect(revisarAcao(mover, lido({ fechado: true }))).toBe('criar')
    expect(revisarAcao({ ...ag, acao: 'anotar' }, lido({ fechado: true }))).toBe('criar')
  })
  it('mover: negócio andou dentro do funil do SDR (ex.: a cadência levou para Tentando Contato): move', () => {
    expect(revisarAcao(mover, lido({ idEtapa: '69380917e00ed10014daaa65' }))).toBe('mover')
  })
  it('mover: negócio já está na Reunião Agendada SQL: só anota', () => {
    expect(revisarAcao(mover, lido({ idEtapa: '69380917e00ed10014daaa68' }))).toBe('anotar')
  })
  it('mover: o SDR passou o negócio para o funil do Closer: só anota, não traz de volta', () => {
    expect(revisarAcao(mover, lido({ idEtapa: 'x', idFunil: '69380937219fc3001702b9b5' }))).toBe('anotar')
  })
  it('anotar continua anotar com o negócio aberto', () => {
    expect(revisarAcao({ ...ag, acao: 'anotar' }, lido({ idEtapa: '69380917e00ed10014daaa68' }))).toBe('anotar')
  })
})
