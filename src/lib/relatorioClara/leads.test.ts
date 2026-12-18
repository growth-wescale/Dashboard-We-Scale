import { describe, expect, it } from 'vitest'
import { canalEntrada, classificarLeads, type ClaraLeadRow } from './leads'
import { CORTES_CLARA } from '@/constants/claraCortes'
import type { FunnelRow } from '@/lib/funnelTypes'
import type { FunnelEventRow } from '@/lib/metrics'

const SQL_CLOSER = '69b1badfe1def700137f1b89'
const SQL_SDR = '69380917e00ed10014daaa68'

let seq = 0
function linha(p: Partial<FunnelRow>): FunnelRow {
  seq += 1
  return {
    id_lead: `d${seq}`, ciclo: 1, eh_reciclagem: false, eh_ciclo_atual: true,
    marca: 'Inpot', nome_funil: 'SDR', origem_comercial: 'Inbound', etapa_funil: 'Tentando Contato',
    status_atual: 'Em andamento', nome_negociacao: 'Lead', nome_sdr: null, nome_closer: null,
    fonte_macro: 'Inbound', sub_fonte: null, utm_source: 'meta', utm_medium: 'instagram_feed',
    valor_contrato: null, quantidade_unidades: null, valor_produto: null, motivo_perda: null,
    data_novo_mql: '2026-12-16T15:00:00Z', data_no_show: null,
    ...p,
  } as FunnelRow
}

function vista(r: FunnelRow, p: Partial<ClaraLeadRow>): ClaraLeadRow {
  return {
    id_deal: String(r.id_lead), criado_em: r.data_novo_mql, aberto_por: 'nenhum', aberto_em: null,
    motivo_sem_abertura: null, tinha_negocio_antes: false, handoff_em: null, handoff_motivo: null,
    ligacao_ia_em: null, ...p,
  }
}

const ev = (r: FunnelRow, etapa: string, dia: string, idEtapa = SQL_CLOSER, ciclo = 1): FunnelEventRow => ({
  id_deal: r.id_lead, dia, etapa_canonica: etapa, id_etapa: idEtapa, ciclo, marca_deal: r.marca,
})

function um(rows: FunnelRow[], clara: ClaraLeadRow[], eventos: FunnelEventRow[] = [], hoje = '2026-12-31') {
  return classificarLeads({ rows, eventos, clara, cortes: CORTES_CLARA, hoje })
}

describe('canalEntrada', () => {
  it('separa formulário da Meta, anúncio da Meta, Google e o resto', () => {
    expect(canalEntrada('Instagram', 'paid_social')).toBe('Meta · formulário')
    expect(canalEntrada('meta', 'instagram_stories')).toBe('Meta · anúncio')
    expect(canalEntrada('ig', 'pago')).toBe('Meta · anúncio')
    expect(canalEntrada('google', 'm')).toBe('Google')
    expect(canalEntrada(null, null)).toBe('Outros')
    expect(canalEntrada('audience_network', 'x')).toBe('Meta · anúncio')
    expect(canalEntrada('an', null)).toBe('Meta · anúncio')
  })
})

describe('classificarLeads: grupos', () => {
  it('antes do fim do bot, aberto pelo bot = grupo bot', () => {
    const r = linha({ data_novo_mql: '2026-11-20T15:00:00Z' })
    expect(um([r], [vista(r, { aberto_por: 'bot' })])[0]).toMatchObject({ grupo: 'bot', motivoFora: null })
  })

  it('depois de 15/12: Clara entra, bot e sem abertura ficam fora', () => {
    const a = linha({}), b = linha({}), c = linha({})
    const res = um([a, b, c], [vista(a, { aberto_por: 'clara' }), vista(b, { aberto_por: 'bot' })])
    expect(res.find(l => l.row === a)).toMatchObject({ grupo: 'clara', motivoFora: null })
    expect(res.find(l => l.row === b)).toMatchObject({ grupo: 'fora', motivoFora: 'bot_depois_do_corte' })
    // negócio sem linha na view = ninguém abriu (Review Focus 5)
    expect(res.find(l => l.row === c)).toMatchObject({ grupo: 'fora', motivoFora: 'sem_abertura' })
  })

  it('abertura mais de 24 h depois da criação não conta como bot nem Clara', () => {
    const a = linha({ data_novo_mql: '2026-11-20T15:00:00Z' })
    const b = linha({})
    const res = um([a, b], [
      vista(a, { aberto_por: 'bot', criado_em: '2026-11-20T15:00:00Z', aberto_em: '2026-11-21T15:30:00Z' }),
      vista(b, { aberto_por: 'clara', criado_em: '2026-12-16T15:00:00Z', aberto_em: '2026-12-16T15:01:00Z' }),
    ])
    expect(res.find(l => l.row === a)).toMatchObject({ grupo: 'fora', motivoFora: 'abertura_tardia' })
    expect(res.find(l => l.row === b)).toMatchObject({ grupo: 'clara', motivoFora: null, abertoPor: 'clara' })
  })

  it('antes do corte, aberto pela Clara, fica fora (não é bot)', () => {
    const r = linha({ marca: 'Eletrovias', data_novo_mql: '2026-12-01T15:00:00Z' })
    expect(um([r], [vista(r, { aberto_por: 'clara' })])[0]).toMatchObject({ grupo: 'fora', motivoFora: 'clara_no_antes' })
  })

  it('com intervalo entre fim do bot e início da Clara, o meio é transição', () => {
    const r = linha({ data_novo_mql: '2026-12-10T15:00:00Z' })
    const cortes = [{ marca: 'Inpot', inicioAntes: '2026-09-01T00:00:00-03:00', fimBot: '2026-12-04T00:00:00-03:00', inicioClara: '2026-12-14T00:00:00-03:00' }]
    expect(classificarLeads({ rows: [r], eventos: [], clara: [vista(r, { aberto_por: 'clara' })], cortes, hoje: '2026-12-31' })[0])
      .toMatchObject({ grupo: 'fora', motivoFora: 'transicao' })
  })

  it('MQL às 23h30 de 14/12 em Brasília fica antes do corte da Viva, não na Clara (Review Focus 1)', () => {
    const r = linha({ marca: 'Viva', data_novo_mql: '2026-12-15T02:30:00Z' })
    expect(um([r], [vista(r, { aberto_por: 'clara' })])[0]).toMatchObject({
      grupo: 'fora', motivoFora: 'clara_no_antes', mqlDia: '2026-12-14',
    })
  })

  it('MQL às 00h30 de 15/12 em Brasília já é da Clara na Viva', () => {
    const r = linha({ marca: 'Viva', data_novo_mql: '2026-12-15T03:30:00Z' })
    expect(um([r], [vista(r, { aberto_por: 'clara' })])[0]).toMatchObject({ grupo: 'clara', mqlDia: '2026-12-15' })
  })

  it('cada marca usa o próprio corte: 10/12 é Clara na Inpot e bot na Viva', () => {
    const a = linha({ marca: 'Inpot', data_novo_mql: '2026-12-10T15:00:00Z' })
    const b = linha({ marca: 'Viva', data_novo_mql: '2026-12-10T15:00:00Z' })
    const res = um([a, b], [vista(a, { aberto_por: 'clara' }), vista(b, { aberto_por: 'bot' })])
    expect(res.find(l => l.row === a)!.grupo).toBe('clara')
    expect(res.find(l => l.row === b)!.grupo).toBe('bot')
  })

  it('lead que já tinha negócio fica fora, mesmo aberto pela Clara', () => {
    const r = linha({})
    expect(um([r], [vista(r, { aberto_por: 'clara', tinha_negocio_antes: true })])[0])
      .toMatchObject({ grupo: 'fora', motivoFora: 'nao_novo' })
  })

  it('não volta: antes da janela, ciclo 2, Prospecção Ativa, duplicado e teste', () => {
    const rows = [
      linha({ marca: 'Eletrovias', data_novo_mql: '2026-10-20T15:00:00Z' }),
      linha({ ciclo: 2 }),
      linha({ origem_comercial: 'Prospecção Ativa' }),
      linha({ status_atual: 'Perdido', motivo_perda: '[NOVO] Duplicado' }),
      linha({ status_atual: 'Encerrado (teste)' }),
      linha({ status_atual: 'Perdido', motivo_perda: 'Registro de teste' }),
      linha({ marca: 'Odonto Scale' }),
      linha({ data_novo_mql: null }),
    ]
    expect(um(rows, rows.map(r => vista(r, { aberto_por: 'clara' })))).toEqual([])
  })
})

describe('classificarLeads: réguas', () => {
  it('SQL do Closer em 3 dias conta; maduro só depois de 7 dias', () => {
    const r = linha({ data_novo_mql: '2026-12-16T15:00:00Z' })
    const v = [vista(r, { aberto_por: 'clara' })]
    const e = [ev(r, 'Reunião Agendada SQL', '2026-12-19')]
    expect(um([r], v, e, '2026-12-26')[0]).toMatchObject({ sqlDia: '2026-12-19', sql7: true })
    expect(um([r], v, e, '2026-12-21')[0].sql7).toBeNull()
  })

  it('SQL só no funil do SDR não conta', () => {
    const r = linha({ data_novo_mql: '2026-12-16T15:00:00Z' })
    const res = um([r], [vista(r, { aberto_por: 'clara' })], [ev(r, 'Reunião Agendada SQL', '2026-12-17', SQL_SDR)], '2026-12-26')
    expect(res[0]).toMatchObject({ sqlDia: null, sql7: false })
  })

  it('SQL no 8º dia não entra nos 7', () => {
    const r = linha({ data_novo_mql: '2026-12-16T15:00:00Z' })
    const res = um([r], [vista(r, { aberto_por: 'clara' })], [ev(r, 'Reunião Agendada SQL', '2026-12-24')], '2027-01-05')
    expect(res[0].sql7).toBe(false)
  })

  it('SQL antes do MQL e de outro ciclo são ignorados (Review Focus 4)', () => {
    const r = linha({ data_novo_mql: '2026-12-16T15:00:00Z' })
    const e = [
      ev(r, 'Reunião Agendada SQL', '2026-12-14'),
      ev(r, 'Reunião Agendada SQL', '2026-12-17', SQL_CLOSER, 2),
      ev(r, 'Reunião Agendada SQL', '2026-12-18'),
    ]
    expect(um([r], [vista(r, { aberto_por: 'clara' })], e)[0].sqlDia).toBe('2026-12-18')
  })

  it('reunião realizada em 21 dias, no-show e tarefas da Clara', () => {
    const r = linha({ data_novo_mql: '2026-12-16T15:00:00Z', data_no_show: '2026-12-20T15:00:00Z' })
    const v = [vista(r, { aberto_por: 'clara', handoff_motivo: 'vai pensar', ligacao_ia_em: '2026-12-16T16:00:00Z' })]
    const e = [ev(r, 'Diagnóstico', '2027-01-05', 'x')]
    expect(um([r], v, e, '2027-01-10')[0]).toMatchObject({
      diagDia: '2027-01-05', diag21: true, noShow: true, handoffMotivo: 'vai pensar', ligacaoIa: true,
    })
  })
})
