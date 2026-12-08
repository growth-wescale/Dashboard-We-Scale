import { describe, expect, it } from 'vitest'
import { atualizarDealNoRd, CF, camposDaEtapa, camposDaR1, criarDealNoRd, criarNotaNoRd, criarTarefaEm, criarTarefaNoRd, jsonAscii, lerDealNoRd, montarCorpoDeal, prazoBrt, type AgendamentoPronto, type DealPronto } from './rd.ts'

const deal: DealPronto = {
  name: 'Lead X', deal_stage_id: 'etapa', user_id: 'u1', campaign_id: 'camp', marca_rd: 'Eletrovias', nome_sdr: 'Sarah Padilha',
  contato: { nome: 'Lead X', email: 'x@t.com', telefone: '48999990000' },
  utm: { source: 'meta', medium: null, campaign: null, term: null, content: null },
  cidade: 'Floripa', estado: 'SC', capital: null, campos_extra: { '699f2143a0f592001365ce42': 'Até R$ 50 mil' },
}
const TOKEN = 'segredo-do-rd-123'

function fetchQue(respostas: Array<() => Response | Error>): { fetch: typeof fetch; chamadas: number } {
  const estado = { chamadas: 0 }
  const f = (async () => {
    const r = respostas[Math.min(estado.chamadas, respostas.length - 1)]
    estado.chamadas++
    const x = r()
    if (x instanceof Error) throw x
    return x
  }) as unknown as typeof fetch
  return { fetch: f, get chamadas() { return estado.chamadas } }
}

describe('montarCorpoDeal', () => {
  it('monta o corpo com Marca, Fonte Macro Inbound, fixos e campos extra, sem repetir id', () => {
    const b = montarCorpoDeal(deal)
    const ids = b.deal.deal_custom_fields.map(c => c.custom_field_id)
    expect(new Set(ids).size).toBe(ids.length)
    expect(b.deal.deal_custom_fields).toEqual(expect.arrayContaining([
      { custom_field_id: '69600aafd006b100155e4066', value: 'Eletrovias' },
      { custom_field_id: '6a8c4f1b06873300248bbff5', value: 'Inbound' },
      { custom_field_id: '699f2143a0f592001365ce42', value: 'Até R$ 50 mil' },
    ]))
    expect(b.campaign).toEqual({ _id: 'camp' })
    expect(b.contacts[0].phones).toEqual([{ phone: '48999990000', type: 'cellphone' }])
  })
})

describe('criarDealNoRd', () => {
  it('erro de rede nunca devolve o token na mensagem', async () => {
    const q = fetchQue([() => new Error(`error sending request for url (https://crm.rdstation.com/api/v1/deals?token=${TOKEN}): dns error`)])
    const r = await criarDealNoRd(TOKEN, deal, { fetchImpl: q.fetch, tentativas: 1 })
    expect(r.erro).toBeDefined()
    expect(r.erro).not.toContain(TOKEN)
    expect(r.erro).toContain('token=[token]')
  })

  it('timeout não repete: fica em erro pra conferir no RD', async () => {
    const q = fetchQue([() => Object.assign(new Error('signal timed out'), { name: 'TimeoutError' })])
    const r = await criarDealNoRd(TOKEN, deal, { fetchImpl: q.fetch, tentativas: 3 })
    expect(r.id).toBeUndefined()
    expect(q.chamadas).toBe(1)
    expect(r.erro).toMatch(/timeout/i)
    expect(r.erro).toMatch(/conferir no RD/i)
  })

  it('2xx com corpo não-JSON não repete o POST', async () => {
    const q = fetchQue([() => new Response('<html>ok</html>', { status: 200 })])
    const r = await criarDealNoRd(TOKEN, deal, { fetchImpl: q.fetch, tentativas: 3 })
    expect(q.chamadas).toBe(1)
    expect(r.id).toBeUndefined()
    expect(r.erro).toMatch(/sem id/)
  })

  it('429 repete e respeita Retry-After; depois 200 devolve o id', async () => {
    const q = fetchQue([
      () => new Response('{"message":"rate limit"}', { status: 429, headers: { 'Retry-After': '0' } }),
      () => new Response('{"id":"deal-1"}', { status: 200 }),
    ])
    const r = await criarDealNoRd(TOKEN, deal, { fetchImpl: q.fetch, tentativas: 3 })
    expect(r).toMatchObject({ id: 'deal-1', tentativas: 2 })
  })

  it('422 não repete', async () => {
    const q = fetchQue([() => new Response('{"errors":{"deal_custom_fields":["x"]}}', { status: 422 })])
    const r = await criarDealNoRd(TOKEN, deal, { fetchImpl: q.fetch, tentativas: 3 })
    expect(q.chamadas).toBe(1)
    expect(r.erro).toContain('HTTP 422')
  })
})

describe('nota e tarefa no deal', () => {
  it('prazoBrt soma as horas no horário de Brasília', () => {
    expect(prazoBrt(1, new Date('2026-10-19T12:30:00Z'))).toEqual({ date: '2026-10-19', hour: '10:30' })
    expect(prazoBrt(1, new Date('2026-10-20T02:30:00Z'))).toEqual({ date: '2026-10-20', hour: '00:30' }) // 23h30 de 19/10 + 1 h vira o dia
  })
  it('tarefa vai com deal, dono, assunto e tipo', async () => {
    let corpo: unknown = null
    const f = (async (_u: string, init: RequestInit) => { corpo = JSON.parse(String(init.body)); return new Response('{}', { status: 200 }) }) as unknown as typeof fetch
    const e = await criarTarefaNoRd(TOKEN, 'd1', 'u1', { assunto: 'Novo Lead', horas: 1 }, f, new Date('2026-10-19T12:00:00Z'))
    expect(e).toBeNull()
    expect(corpo).toEqual({ task: { deal_id: 'd1', user_ids: ['u1'], subject: 'Novo Lead', type: 'call', date: '2026-10-19', hour: '10:00' } })
  })
  it('nota com erro 422 devolve a mensagem sem o token', async () => {
    const f = (async () => new Response(`ruim ${TOKEN}`, { status: 422 })) as unknown as typeof fetch
    const e = await criarNotaNoRd(TOKEN, 'd1', 'u1', 'oi', f)
    expect(e).toContain('HTTP 422')
    expect(e).not.toContain(TOKEN)
  })
})

describe('jsonAscii', () => {
  it('escapa acento e continua sendo o mesmo JSON', () => {
    const v = { activity: { text: 'ATENÇÃO: reconversão · responsável Jéssica' } }
    const s = jsonAscii(v)
    expect(/^[\x00-\x7e]*$/.test(s)).toBe(true)
    expect(JSON.parse(s)).toEqual(v)
  })
})

const ag: AgendamentoPronto = {
  acao: 'criar', id_deal_existente: null, id_etapa_destino: '69380917e00ed10014daaa68', origem: 'Autoagendamento (página)',
  tipo_r1: 'Individual', canal_conexao: 'Página de agendamento', fonte_rd: 'fonte-pagina',
  reuniao: '2026-12-09T14:00:00-03:00', status: 'Programado', link: 'https://meet/x', reserva_id: 'r1', closer: 'Thaina Freitas',
  cidade: 'Manaus', estado: 'AM', fonte_macro: null,
}
const valor = (cfs: { custom_field_id: string; value: unknown }[], id: string) => cfs.find(c => c.custom_field_id === id)?.value

describe('montarCorpoDeal com agendamento', () => {
  it('negócio criado pela página leva a fonte própria, Origem, Canal e Tipo de R1 no POST', () => {
    const b = montarCorpoDeal({ ...deal, agendamento: ag })
    expect(b.deal_source).toEqual({ _id: 'fonte-pagina' })
    expect(valor(b.deal.deal_custom_fields, CF.origemAgendamento)).toBe('Autoagendamento (página)')
    expect(valor(b.deal.deal_custom_fields, CF.canalConexao)).toBe('Página de agendamento')
    expect(valor(b.deal.deal_custom_fields, CF.tipoR1)).toBe('Individual')
    // Closer e Status vêm da conversão: ficam para o PUT, para um valor fora da lista não barrar a criação
    expect(valor(b.deal.deal_custom_fields, CF.closer)).toBeUndefined()
    expect(valor(b.deal.deal_custom_fields, CF.statusR1)).toBeUndefined()
  })
  it('regra de sempre não muda: sem fonte e sem campos do agendamento', () => {
    const b = montarCorpoDeal(deal)
    expect(b.deal_source).toBeUndefined()
    expect(valor(b.deal.deal_custom_fields, CF.origemAgendamento)).toBeUndefined()
  })
})

describe('campos do agendamento', () => {
  it('etapa: Origem e Canal sempre; Cidade preenchida no negócio não é sobrescrita', () => {
    const c = camposDaEtapa(ag, { [CF.cidade]: 'Curitiba', [CF.estado]: null, [CF.fonteMacro]: 'Inbound' })
    expect(valor(c, CF.origemAgendamento)).toBe('Autoagendamento (página)')
    expect(valor(c, CF.canalConexao)).toBe('Página de agendamento')
    expect(valor(c, CF.cidade)).toBeUndefined()
    expect(valor(c, CF.estado)).toBe('AM')
    expect(valor(c, CF.fonteMacro)).toBeUndefined()
  })
  it('etapa: obrigatório vazio sem valor na conversão vira "Não identificado"', () => {
    const c = camposDaEtapa({ ...ag, cidade: null, estado: null }, {})
    expect(valor(c, CF.cidade)).toBe('Não identificado')
    expect(valor(c, CF.estado)).toBe('Não identificado')
    expect(valor(c, CF.fonteMacro)).toBe('Não identificado')
  })
  it('R1: data em dd/mm/aaaa (Brasília), status, Closer e Tipo; sem data, sem o campo', () => {
    const c = camposDaR1(ag, new Date('2026-12-10T01:30:00Z')) // 09/12 22:30 em Brasília
    expect(valor(c, CF.dataR1)).toBe('09/12/2026')
    expect(valor(c, CF.statusR1)).toBe('Programado')
    expect(valor(c, CF.closer)).toBe('Thaina Freitas')
    expect(valor(c, CF.tipoR1)).toBe('Individual')
    expect(valor(camposDaR1(ag, null), CF.dataR1)).toBeUndefined()
  })
  it('R1: Data e hora (Brasília), Link e ID do agendamento nos campos de texto do CRM', () => {
    const c = camposDaR1(ag, new Date('2026-12-10T01:30:00Z')) // 09/12 22:30 em Brasília
    expect(valor(c, CF.dataHoraR1)).toBe('09/12/2026 22:30')
    expect(valor(c, CF.linkR1)).toBe('https://meet/x')
    expect(valor(c, CF.idAgendamento)).toBe('r1')
    const vazio = camposDaR1({ ...ag, link: null, reserva_id: null }, null)
    for (const id of [CF.dataHoraR1, CF.linkR1, CF.idAgendamento]) expect(valor(vazio, id)).toBeUndefined()
  })
  it('R1 só data e status (lead que agendou de novo)', () => {
    const c = camposDaR1(ag, new Date('2026-12-09T17:00:00Z'), true)
    expect(c.map(x => x.custom_field_id).sort()).toEqual([CF.dataR1, CF.statusR1, CF.dataHoraR1, CF.linkR1, CF.idAgendamento].sort())
    expect(valor(c, CF.dataHoraR1)).toBe('09/12/2026 14:00')
  })
})

describe('ler e atualizar negócio', () => {
  it('lerDealNoRd devolve dono, etapa e campos', async () => {
    const corpo = { win: null, user: { _id: 'u9' }, deal_stage: { _id: 'e1', deal_pipeline_id: 'f1' }, deal_custom_fields: [{ custom_field_id: CF.cidade, value: 'Floripa' }, { custom_field_id: CF.marca, value: '' }] }
    const q = fetchQue([() => new Response(JSON.stringify(corpo), { status: 200 })])
    const r = await lerDealNoRd(TOKEN, 'd1', q.fetch)
    expect(r).toEqual({ ok: true, status: 200, deal: { userId: 'u9', idEtapa: 'e1', idFunil: 'f1', fechado: false, campos: { [CF.cidade]: 'Floripa', [CF.marca]: null } } })
  })
  it('lerDealNoRd: negócio perdido ou ganho vem como fechado', async () => {
    for (const win of [false, true]) {
      const q = fetchQue([() => new Response(JSON.stringify({ win, deal_stage: { _id: 'e1' }, deal_pipeline: { _id: 'f2' } }), { status: 200 })])
      const r = await lerDealNoRd(TOKEN, 'd1', q.fetch)
      expect(r.deal?.fechado).toBe(true)
      expect(r.deal?.idFunil).toBe('f2')
    }
  })
  it('lerDealNoRd 404 devolve erro sem o token', async () => {
    const q = fetchQue([() => new Response(`não achei ${TOKEN}`, { status: 404 })])
    const r = await lerDealNoRd(TOKEN, 'd1', q.fetch)
    expect(r.ok).toBe(false)
    expect(r.erro).toContain('HTTP 404')
    expect(r.erro).not.toContain(TOKEN)
  })
  it('atualizarDealNoRd: PUT com etapa e campos; 422 não repete', async () => {
    const corpos: unknown[] = []
    const metodos: string[] = []
    const f = (async (_u: string, init: RequestInit) => { metodos.push(String(init.method)); corpos.push(JSON.parse(String(init.body))); return new Response('{"errors":"x"}', { status: 422 }) }) as unknown as typeof fetch
    const e = await atualizarDealNoRd(TOKEN, 'd1', { deal_stage_id: 'sql', deal_custom_fields: [{ custom_field_id: 'c', value: 'v' }] }, f)
    expect(e).toContain('HTTP 422')
    expect(metodos).toEqual(['PUT'])
    expect(corpos[0]).toEqual({ deal_stage_id: 'sql', deal: { deal_custom_fields: [{ custom_field_id: 'c', value: 'v' }] } })
  })
  it('atualizarDealNoRd: sem etapa, o corpo não leva deal_stage_id', async () => {
    let corpo: unknown = null
    const f = (async (_u: string, init: RequestInit) => { corpo = JSON.parse(String(init.body)); return new Response('{}', { status: 200 }) }) as unknown as typeof fetch
    expect(await atualizarDealNoRd(TOKEN, 'd1', { deal_custom_fields: [{ custom_field_id: 'c', value: 'v' }] }, f)).toBeNull()
    expect(corpo).toEqual({ deal: { deal_custom_fields: [{ custom_field_id: 'c', value: 'v' }] } })
  })
  it('atualizarDealNoRd: 429 repete; timeout não repete', async () => {
    const a = fetchQue([() => new Response('', { status: 429 }), () => new Response('{}', { status: 200 })])
    expect(await atualizarDealNoRd(TOKEN, 'd1', { deal_custom_fields: [] }, a.fetch, 0)).toBeNull()
    expect(a.chamadas).toBe(2)
    const b = fetchQue([() => Object.assign(new Error('signal timed out'), { name: 'TimeoutError' })])
    expect(await atualizarDealNoRd(TOKEN, 'd1', { deal_custom_fields: [] }, b.fetch, 0)).toMatch(/timeout/i)
    expect(b.chamadas).toBe(1)
  })
  it('criarTarefaEm usa data e hora de Brasília e o tipo da tarefa', async () => {
    let corpo: unknown = null
    const f = (async (_u: string, init: RequestInit) => { corpo = JSON.parse(String(init.body)); return new Response('{}', { status: 200 }) }) as unknown as typeof fetch
    const e = await criarTarefaEm(TOKEN, 'd1', 'u1', { assunto: 'WhatsApp: lembrar', tipo: 'whatsapp', quando: new Date('2026-12-09T21:00:00Z') }, f)
    expect(e).toBeNull()
    expect(corpo).toEqual({ task: { deal_id: 'd1', user_ids: ['u1'], subject: 'WhatsApp: lembrar', type: 'whatsapp', date: '2026-12-09', hour: '18:00' } })
  })
})
