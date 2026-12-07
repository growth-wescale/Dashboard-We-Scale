import { describe, it, expect } from 'vitest'
import { buildSdrRows, buildCloserRows } from '@/lib/performanceRows'
import { DEFAULT_VIEW_MODES, countSales, countStage, countStageEvents, noEscopoDoCiclo, recortarCreditoSdr, toWindow, type FunnelEventRow } from '@/lib/metrics'
import type { FunnelRow } from '@/lib/funnelTypes'
import type { MembroRoster } from '@/hooks/useRosterVendas'
import type { MetaAgregada } from '@/hooks/useMetasPerformance'

const win = toWindow(null, null, [{ from: '2026-08-01', to: '2026-08-31' }])

const roster: MembroRoster[] = [
  { nome: 'Xayane', cargo: 'SDR', foto: null, ativo: true },
  { nome: 'Douglas', cargo: 'Closer', foto: null, ativo: true },
]

const rosterMulti: MembroRoster[] = [
  { nome: 'Xayane', cargo: 'SDR', foto: null, ativo: true },
  { nome: 'Thiago', cargo: 'SDR', foto: null, ativo: true },
  { nome: 'Douglas', cargo: 'Closer', foto: null, ativo: true },
  { nome: 'Aurélio', cargo: 'Closer', foto: null, ativo: true },
]

const metasSdr: MetaAgregada[] = [
  { nome: 'Xayane', funcao: 'SDR', metaSql: 20, metaAgendamento: 0, metaReuniao: 10, metaCof: 0, metaFinanceira: 0, metaQtdVendas: 0, metaSal: 0 },
]
const metasCloser: MetaAgregada[] = [
  { nome: 'Douglas', funcao: 'Closer', metaSql: 0, metaAgendamento: 0, metaReuniao: 0, metaCof: 0, metaFinanceira: 100_000, metaQtdVendas: 0, metaSal: 0 },
]

function r(p: Partial<FunnelRow>): FunnelRow {
  return {
    id_lead: 'x', ciclo: 1, eh_reciclagem: false, eh_ciclo_atual: true,
    marca: 'Oral Unic', nome_funil: 'SDR', origem_comercial: 'Inbound',
    etapa_funil: null, id_etapa_atual: null, status_atual: 'Em andamento',
    nome_negociacao: null, nome_sdr: null, nome_closer: null,
    fonte_macro: null, sub_fonte: null, utm_source: null, sub_fonte_crm: null,
    valor_contrato: null, quantidade_unidades: null, valor_produto: null, motivo_perda: null,
    data_novo_mql: null, data_tentando_contato: null, data_contato_efetivo: null,
    data_interesse_reuniao: null, data_conexao: null, data_agendamento_reuniao_sql: null,
    data_reuniao_realizada: null, data_no_show: null, data_sal: null, data_oportunidade: null,
    data_comite: null, data_pre_contrato: null, data_venda: null, data_perdido: null,
    ...p,
  }
}

describe('buildSdrRows', () => {
  it('credita etapas na janela ao nome_sdr e calcula % da meta de SQL', () => {
    const rows = [
      r({ nome_sdr: 'Xayane', data_novo_mql: '2026-08-05', data_agendamento_reuniao_sql: '2026-08-10' }),
      r({ nome_sdr: 'Xayane', data_agendamento_reuniao_sql: '2026-08-12', data_reuniao_realizada: '2026-08-20' }),
      r({ nome_sdr: 'Xayane', data_agendamento_reuniao_sql: '2026-07-30' }), // fora da janela
    ]
    const [row] = buildSdrRows(rows, win, metasSdr, roster)
    expect(row.nome).toBe('Xayane')
    expect(row.mql).toBe(1)
    expect(row.sql).toBe(2)
    expect(row.rr).toBe(1)
    expect(row.metaSql).toBe(20)
    expect(row.pctAting).toBeCloseTo(10, 5) // 2/20
    expect(row.mqlToSql).toBeCloseTo(200, 5) // 2/1
  })

  it('traz metas de Diagnóstico e SAL e conta No Show do SDR', () => {
    const metas: MetaAgregada[] = [{ ...metasSdr[0], metaSal: 6 }]
    const rows = [
      r({ nome_sdr: 'Xayane', data_no_show: '2026-08-14' }),
      r({ nome_sdr: 'Xayane', data_no_show: '2026-07-14' }), // fora da janela
    ]
    const [row] = buildSdrRows(rows, win, metas, roster)
    expect(row.noShow).toBe(1)
    expect(row.metaRr).toBe(10)
    expect(row.metaSal).toBe(6)
  })

  it('No Show por evento é creditado ao SDR do ciclo', () => {
    const rows = [r({ id_lead: 'a', nome_sdr: 'Xayane' })]
    const eventos = [
      { id_deal: 'a', ciclo: 1, etapa_canonica: 'No Show', nome_etapa: 'No Show', id_etapa: null, nome_funil: 'Closer', dia: '2026-08-10', data_evento: '2026-08-10T12:00:00Z', origem_comercial: 'Inbound', marca_deal: 'Oral Unic' },
    ] as unknown as FunnelEventRow[]
    const [row] = buildSdrRows(rows, win, metasSdr, roster, { eventos, modes: DEFAULT_VIEW_MODES })
    expect(row.noShow).toBe(1)
  })

  it('ignora status Excluído; nome fora do cadastro entra em Ex-integrantes', () => {
    const rows = [
      r({ nome_sdr: 'Fantasma', data_agendamento_reuniao_sql: '2026-08-10' }),
      r({ nome_sdr: 'Xayane', status_atual: 'Excluído', data_agendamento_reuniao_sql: '2026-08-10' }),
    ]
    expect(buildSdrRows(rows, win, metasSdr, roster).map(x => [x.nome, x.sql])).toEqual([['Ex-integrantes', 1]])
  })

  it('agrega mesma pessoa com casing diferente em uma linha, preservando casing original', () => {
    const rows = [
      r({ nome_sdr: 'Xayane', data_novo_mql: '2026-08-05' }),
      r({ nome_sdr: 'XAYANE', data_agendamento_reuniao_sql: '2026-08-10' }),
    ]
    const result = buildSdrRows(rows, win, metasSdr, roster)
    expect(result).toHaveLength(1) // Deve ser 1 linha, não 2
    expect(result[0].nome).toBe('Xayane') // Casing original da primeira ocorrência
    expect(result[0].mql).toBe(1)
    expect(result[0].sql).toBe(1)
  })

  it('sem metas (array vazio), ordena por SQL desc em vez de ordem de inserção', () => {
    const rows = [
      r({ nome_sdr: 'Xayane', data_agendamento_reuniao_sql: '2026-08-10' }), // 1 SQL
      r({ nome_sdr: 'Thiago', data_agendamento_reuniao_sql: '2026-08-11' }),
      r({ nome_sdr: 'Thiago', data_agendamento_reuniao_sql: '2026-08-12' }), // 2 SQL
    ]
    const result = buildSdrRows(rows, win, [], rosterMulti)
    expect(result.every(x => x.pctAting === 0)).toBe(true)
    expect(result.map(x => x.nome)).toEqual(['Thiago', 'Xayane'])
  })
})

describe('buildCloserRows', () => {
  it('conta ganhos/faturamento só com status Ganho e data_venda na janela', () => {
    const rows = [
      r({ nome_closer: 'Douglas', data_reuniao_realizada: '2026-08-03', status_atual: 'Ganho', data_venda: '2026-08-15', valor_contrato: 60_000 }),
      r({ nome_closer: 'Douglas', status_atual: 'Ganho', data_venda: '2026-07-15', valor_contrato: 999 }), // fora da janela
      r({ nome_closer: 'Douglas', data_venda: '2026-08-20', valor_contrato: 999, status_atual: 'Perdido' }), // não é Ganho
    ]
    const [row] = buildCloserRows(rows, win, metasCloser, roster)
    expect(row.rr).toBe(1)
    expect(row.ganhos).toBe(1)
    expect(row.faturamento).toBe(60_000)
    expect(row.pctAting).toBeCloseTo(60, 5) // 60000/100000
    expect(row.winRate).toBeCloseTo(100, 5) // 1 ganho / 1 rr
  })

  it('agrega mesma pessoa com casing diferente em uma linha, preservando casing original', () => {
    const rows = [
      r({ nome_closer: 'Douglas', data_reuniao_realizada: '2026-08-03', status_atual: 'Ganho', data_venda: '2026-08-15', valor_contrato: 50_000 }),
      r({ nome_closer: 'DOUGLAS', data_sal: '2026-08-10', status_atual: 'Ganho', data_venda: '2026-08-20', valor_contrato: 30_000 }),
    ]
    const result = buildCloserRows(rows, win, metasCloser, roster)
    expect(result).toHaveLength(1) // Deve ser 1 linha, não 2
    expect(result[0].nome).toBe('Douglas') // Casing original da primeira ocorrência
    expect(result[0].rr).toBe(1)
    expect(result[0].sal).toBe(1)
    expect(result[0].ganhos).toBe(2)
    expect(result[0].faturamento).toBe(80_000)
  })

  it('sem metas (array vazio), ordena por faturamento desc em vez de ordem de inserção', () => {
    const rows = [
      r({ nome_closer: 'Douglas', status_atual: 'Ganho', data_venda: '2026-08-10', valor_contrato: 20_000 }),
      r({ nome_closer: 'Aurélio', status_atual: 'Ganho', data_venda: '2026-08-11', valor_contrato: 50_000 }),
    ]
    const result = buildCloserRows(rows, win, [], rosterMulti)
    expect(result.every(x => x.pctAting === 0)).toBe(true)
    expect(result.map(x => x.nome)).toEqual(['Aurélio', 'Douglas'])
  })

  it("salesMode 'units' soma quantidade_unidades (piso 1), mesma regra de countSales", () => {
    const rows = [
      r({ nome_closer: 'Douglas', data_reuniao_realizada: '2026-08-03', status_atual: 'Ganho', data_venda: '2026-08-15', valor_contrato: 60_000, quantidade_unidades: 3 }),
      r({ nome_closer: 'Douglas', status_atual: 'Ganho', data_venda: '2026-08-16', valor_contrato: 10_000, quantidade_unidades: 0 }), // sem produto → 1
      r({ nome_closer: 'Douglas', status_atual: 'Ganho', data_venda: '2026-07-15', valor_contrato: 999, quantidade_unidades: 5 }), // fora da janela
    ]
    const [deals] = buildCloserRows(rows, win, metasCloser, roster, 'deals')
    expect(deals.ganhos).toBe(2)
    expect(deals.winRate).toBeCloseTo(200, 5) // 2 ganhos / 1 rr

    const [units] = buildCloserRows(rows, win, metasCloser, roster, 'units')
    expect(units.ganhos).toBe(4) // 3 + 1
    expect(units.faturamento).toBe(70_000) // receita não depende do toggle
    expect(units.winRate).toBeCloseTo(400, 5) // segue o toggle, igual às conversões do strip
  })

  it('sem salesMode conta negócios (compatível com chamadas antigas)', () => {
    const rows = [r({ nome_closer: 'Douglas', status_atual: 'Ganho', data_venda: '2026-08-15', quantidade_unidades: 3 })]
    expect(buildCloserRows(rows, win, [], roster)[0].ganhos).toBe(1)
  })
})

describe('contagem por evento (igual aos cards)', () => {
  const ev = (p: Partial<FunnelEventRow>): FunnelEventRow => ({
    id_deal: 'x', ciclo: 1, dia: '2026-08-10', etapa_canonica: 'Reunião Agendada SQL',
    id_etapa: '69b1badfe1def700137f1b89', nome_funil: 'Closer', rn_deal_etapa_mes: 1, ...p,
  })
  const modes = DEFAULT_VIEW_MODES

  it('SQL fora do funil do Closer não conta, mesmo com data na linha', () => {
    const rows = [r({ id_lead: 'a', nome_sdr: 'Xayane', data_agendamento_reuniao_sql: '2026-08-10' })]
    const eventos = [ev({ id_deal: 'a', id_etapa: 'etapa-do-sdr', nome_funil: 'SDR' })]
    expect(buildSdrRows(rows, win, [], roster)[0].sql).toBe(1) // regra antiga
    expect(buildSdrRows(rows, win, [], roster, { eventos, modes })[0].sql).toBe(0)
  })

  it('reentrada na etapa no mês conta, mesmo com a data da linha em outro mês', () => {
    const rows = [r({ id_lead: 'a', nome_sdr: 'Xayane', data_agendamento_reuniao_sql: '2026-07-24' })]
    const eventos = [ev({ id_deal: 'a', dia: '2026-08-03' })]
    expect(buildSdrRows(rows, win, [], roster, { eventos, modes })[0].sql).toBe(1)
  })

  it('evento é creditado ao SDR do ciclo dele', () => {
    const rows = [
      r({ id_lead: 'a', ciclo: 1, nome_sdr: 'Xayane' }),
      r({ id_lead: 'a', ciclo: 2, nome_sdr: 'Thiago' }),
    ]
    const eventos = [ev({ id_deal: 'a', ciclo: 2 })]
    const out = buildSdrRows(rows, win, [], rosterMulti, { eventos, modes })
    expect(out.find(x => x.nome === 'Thiago')?.sql).toBe(1)
    expect(out.find(x => x.nome === 'Xayane')?.sql).toBe(0)
  })

  it('Closer: COF/SAL/Diag pelos eventos do ciclo', () => {
    const rows = [r({ id_lead: 'a', nome_closer: 'Douglas', data_oportunidade: '2026-07-01' })]
    const eventos = [ev({ id_deal: 'a', etapa_canonica: 'Oportunidade COF', id_etapa: 'qualquer' })]
    expect(buildCloserRows(rows, win, [], roster, 'deals', { eventos, modes })[0].cof).toBe(1)
  })
})

describe('quem saiu do time', () => {
  const rosterComInativo: MembroRoster[] = [
    ...roster,
    { nome: 'Rômulo', cargo: 'Closer', foto: null, ativo: false },
    { nome: 'Vanessa', cargo: 'SDR', foto: null, ativo: false },
  ]

  it('entra somado numa linha Ex-integrantes, por último, com a meta de quem saiu', () => {
    const rows = [
      r({ id_lead: 'a', nome_closer: 'Douglas', status_atual: 'Ganho', data_venda: '2026-08-10', valor_contrato: 50_000 }),
      r({ id_lead: 'b', nome_closer: 'Rômulo', status_atual: 'Ganho', data_venda: '2026-08-12', valor_contrato: 70_000 }),
      r({ id_lead: 'c', nome_closer: 'Rômulo', data_reuniao_realizada: '2026-08-20' }),
    ]
    const metas: MetaAgregada[] = [
      ...metasCloser,
      { nome: 'Rômulo', funcao: 'Closer', metaSql: 0, metaAgendamento: 0, metaReuniao: 0, metaCof: 0, metaFinanceira: 140_000, metaQtdVendas: 0, metaSal: 0 },
    ]
    const out = buildCloserRows(rows, win, metas, rosterComInativo)
    expect(out.map(x => x.nome)).toEqual(['Douglas', 'Ex-integrantes'])
    expect(out[1]).toMatchObject({ grupo: 'ex-integrantes', rr: 1, ganhos: 1, faturamento: 70_000, metaFinanceira: 140_000, pctAting: 50 })
    // a soma das linhas não perde ninguém
    expect(out.reduce((s, x) => s + x.faturamento, 0)).toBe(120_000)
  })

  it('a linha Ex-integrantes some quando está zerada no período', () => {
    const rows = [
      r({ id_lead: 'a', nome_closer: 'Douglas', status_atual: 'Ganho', data_venda: '2026-08-10', valor_contrato: 50_000 }),
      r({ id_lead: 'b', nome_closer: 'Rômulo', data_reuniao_realizada: '2026-03-01' }), // só fora da janela
    ]
    expect(buildCloserRows(rows, win, [], rosterComInativo).map(x => x.nome)).toEqual(['Douglas'])
  })

  it('SDR que saiu também entra na linha Ex-integrantes', () => {
    const rows = [
      r({ id_lead: 'a', nome_sdr: 'Xayane', data_novo_mql: '2026-08-05' }),
      r({ id_lead: 'b', nome_sdr: 'Vanessa', data_novo_mql: '2026-08-06', data_agendamento_reuniao_sql: '2026-08-07' }),
    ]
    const out = buildSdrRows(rows, win, [], rosterComInativo)
    expect(out.map(x => x.nome)).toEqual(['Xayane', 'Ex-integrantes'])
    expect(out[1]).toMatchObject({ grupo: 'ex-integrantes', mql: 1, sql: 1 })
  })
})

describe('a tabela fecha com o card', () => {
  const rosterTime: MembroRoster[] = [
    { nome: 'Xayane', cargo: 'SDR', foto: null, ativo: true },
    { nome: 'Sarah Padilha', cargo: 'SDR', foto: null, ativo: true },
    { nome: 'Douglas', cargo: 'Closer', foto: null, ativo: true },
    { nome: 'Paula', cargo: 'Closer', foto: null, ativo: true },
    { nome: 'Rômulo', cargo: 'Closer', foto: null, ativo: false },
    { nome: 'Alberto', cargo: 'Gestor', foto: null, ativo: false },
  ]
  const venda = (p: Partial<FunnelRow>) => r({ status_atual: 'Ganho', data_venda: '2026-08-10', valor_contrato: 10_000, ...p })

  it('sem Closer, Closer fora do cargo, quem saiu e quem não está no cadastro entram na soma', () => {
    const rows = [
      venda({ id_lead: 'a', nome_closer: 'Douglas' }),
      venda({ id_lead: 'b', nome_closer: null }),
      venda({ id_lead: 'c', nome_closer: 'Sarah Padilha' }), // SDR fechando (IDA)
      venda({ id_lead: 'd', nome_closer: 'Rômulo' }),
      venda({ id_lead: 'e', nome_closer: 'Alberto' }), // inativo de outro cargo
      venda({ id_lead: 'g', nome_closer: 'Gabriel' }), // fora do cadastro
      r({ id_lead: 'f', nome_closer: 'Paula', data_reuniao_realizada: '2026-03-01' }), // só fora da janela
    ]
    const out = buildCloserRows(rows, win, [], rosterTime)
    // Paula é do cargo: aparece mesmo zerada; ranking primeiro, grupos no fim
    expect(out.map(x => [x.nome, x.ganhos, x.grupo ?? null])).toEqual([
      ['Douglas', 1, null], ['Sarah Padilha', 1, null], ['Paula', 0, null],
      ['Ex-integrantes', 3, 'ex-integrantes'], ['Sem Closer', 1, 'sem-responsavel'],
    ])
    expect(out.reduce((s, x) => s + x.ganhos, 0)).toBe(countSales(rows, win, DEFAULT_VIEW_MODES))
  })

  it('SDR do cargo zerado aparece; fora do cargo zerado não', () => {
    const rows = [
      r({ id_lead: 'a', nome_sdr: 'Xayane', data_novo_mql: '2026-08-05' }),
      r({ id_lead: 'b', nome_sdr: 'Douglas', data_novo_mql: '2026-03-05' }), // Closer como SDR, fora da janela
      r({ id_lead: 'c', nome_sdr: null, data_novo_mql: '2026-08-06' }),
    ]
    const out = buildSdrRows(rows, win, [], rosterTime)
    expect(out.map(x => [x.nome, x.mql])).toEqual([['Xayane', 1], ['Sem SDR', 1]])
  })

  it('com "Deals criados no período" a venda segue a safra do MQL, como o card', () => {
    const modes = { ...DEFAULT_VIEW_MODES, funnelView: 'cohort' as const }
    const rows = [
      venda({ id_lead: 'a', nome_closer: 'Douglas', data_novo_mql: '2026-08-02', data_venda: '2026-09-10' }),
      venda({ id_lead: 'b', nome_closer: 'Douglas', data_novo_mql: '2026-07-01', data_venda: '2026-08-10' }),
    ]
    const out = buildCloserRows(rows, win, [], rosterTime, 'deals', { eventos: [], modes })
    expect(out.find(x => x.nome === 'Douglas')?.ganhos).toBe(1)
    expect(countSales(rows, win, modes)).toBe(1)
  })
})

describe('reuniões por pessoa (LIVE)', () => {
  const rosterLive: MembroRoster[] = [
    { nome: 'Sarah Padilha', cargo: 'SDR', foto: null, ativo: true },
    { nome: 'Vanessa', cargo: 'SDR', foto: null, ativo: false },
    { nome: 'Douglas', cargo: 'Closer', foto: null, ativo: true },
    { nome: 'Jéssica', cargo: 'Closer', foto: null, ativo: true },
  ]
  const nov = toWindow(null, null, [{ from: '2026-11-01', to: '2026-11-30' }])

  it('buildCloserRows cria a linha de quem só conduziu a LIVE (reunioes 1, rr 0)', () => {
    const rows = [r({ nome_closer: 'Douglas', data_reuniao_realizada: '2026-11-10' })]
    const linhas = buildCloserRows(rows, nov, [], rosterLive, 'deals', undefined, new Map([['Jéssica', 1], ['Douglas', 1]]))
    const jessica = linhas.find(l => l.nome === 'Jéssica')!
    expect(jessica.reunioes).toBe(1)
    expect(jessica.rr).toBe(0)
    expect(linhas.find(l => l.nome === 'Douglas')!.reunioes).toBe(1)
  })

  it('buildSdrRows soma reuniões de quem saiu em Ex-integrantes e de sem SDR em "Sem SDR"', () => {
    const rows = [r({ nome_sdr: 'Sarah Padilha', data_reuniao_realizada: '2026-11-10' })]
    const linhas = buildSdrRows(rows, nov, [], rosterLive, undefined, new Map([['Sarah Padilha', 2], ['Vanessa', 1], ['', 1]]))
    expect(linhas.find(l => l.nome === 'Sarah Padilha')!.reunioes).toBe(2)
    expect(linhas.find(l => l.grupo === 'ex-integrantes')!.reunioes).toBe(1)
    expect(linhas.find(l => l.grupo === 'sem-responsavel')!.reunioes).toBe(1)
  })

  it('sem o mapa de reuniões, as linhas não ganham o campo', () => {
    const rows = [r({ nome_sdr: 'Sarah Padilha', nome_closer: 'Douglas', data_reuniao_realizada: '2026-11-10' })]
    expect(buildSdrRows(rows, nov, [], rosterLive).every(l => l.reunioes === undefined)).toBe(true)
    expect(buildCloserRows(rows, nov, [], rosterLive).every(l => l.reunioes === undefined)).toBe(true)
  })
})

describe('autoagendamento: crédito do SDR por etapa (07/12/2026)', () => {
  const dez = toWindow(null, null, [{ from: '2026-12-01', to: '2026-12-31' }])
  const rosterSarah: MembroRoster[] = [{ nome: 'Sarah Padilha', cargo: 'SDR', foto: null, ativo: true }]
  const SQL_SDR = '69380917e00ed10014daaa68'
  const corte = '2026-12-09T12:05:00+00:00'
  const linha = r({
    id_lead: 'a', nome_sdr: 'Sarah Padilha', sdr_sem_credito_desde: corte,
    data_novo_mql: '2026-12-09T12:00:00+00:00',
    data_agendamento_reuniao_sql: '2026-12-09T12:06:00+00:00',
    data_reuniao_realizada: '2026-12-11T15:00:00+00:00',
    data_sal: '2026-12-12T15:00:00+00:00',
  })
  const ev = (etapa: string, dia: string, credita_sdr: boolean, id_etapa = 'qualquer', sql_conta: boolean | null = null): FunnelEventRow => ({
    id_deal: 'a', ciclo: 1, dia, etapa_canonica: etapa, id_etapa, nome_funil: 'SDR', rn_deal_etapa_mes: 1, credita_sdr, sql_conta,
  })
  const eventos = [
    ev('Reunião Agendada SQL', '2026-12-09', false, SQL_SDR, true),
    ev('Diagnóstico', '2026-12-11', false),
    ev('SAL', '2026-12-12', false),
  ]
  const modes = DEFAULT_VIEW_MODES
  const sem = (out: ReturnType<typeof buildSdrRows>, nome: string) => out.find(x => x.nome === nome)

  it('pela contagem por evento: MQL fica com a SDR, o resto vai para "Sem SDR"', () => {
    const out = buildSdrRows([linha], dez, [], rosterSarah, { eventos, modes })
    expect(sem(out, 'Sarah Padilha')).toMatchObject({ mql: 1, sql: 0, rr: 0, sal: 0 })
    expect(sem(out, 'Sem SDR')).toMatchObject({ mql: 0, sql: 1, rr: 1, sal: 1 })
  })

  it('pela data da linha: mesma divisão', () => {
    const out = buildSdrRows([linha], dez, [], rosterSarah)
    expect(sem(out, 'Sarah Padilha')).toMatchObject({ mql: 1, sql: 0, rr: 0, sal: 0 })
    expect(sem(out, 'Sem SDR')).toMatchObject({ mql: 0, sql: 1, rr: 1, sal: 1 })
  })

  it('ciclo sem corte: tudo com a SDR, como sempre', () => {
    const semCorte = { ...linha, sdr_sem_credito_desde: null }
    const evSemCorte = eventos.map(e => ({ ...e, credita_sdr: true, sql_conta: null, id_etapa: e.id_etapa === SQL_SDR ? '69b1badfe1def700137f1b89' : e.id_etapa }))
    const out = buildSdrRows([semCorte], dez, [], rosterSarah, { eventos: evSemCorte, modes })
    expect(sem(out, 'Sarah Padilha')).toMatchObject({ mql: 1, sql: 1, rr: 1, sal: 1 })
    expect(sem(out, 'Sem SDR')).toBeUndefined()
  })

  it('com o filtro da SDR, os cards fecham com a linha dela', () => {
    const recorte = recortarCreditoSdr([linha], ['Sarah Padilha'])
    const noEscopo = noEscopoDoCiclo(recorte)
    const sarah = sem(buildSdrRows(recorte, dez, [], rosterSarah, { eventos, modes, opts: { extra: noEscopo } }), 'Sarah Padilha')!
    expect(countStage(recorte, 'MQL', dez, modes)).toBe(sarah.mql)
    expect(countStageEvents(eventos, 'Reunião Agendada SQL', dez, modes, noEscopo)).toBe(sarah.sql)
    expect(countStageEvents(eventos, 'Diagnóstico', dez, modes, noEscopo)).toBe(sarah.rr)
    expect(countStageEvents(eventos, 'SAL', dez, modes, noEscopo)).toBe(sarah.sal)
    expect(sarah).toMatchObject({ mql: 1, sql: 0, rr: 0, sal: 0 })
  })

  it('recortarCreditoSdr: sem filtro de SDR devolve as mesmas linhas; com filtro apaga só o que veio depois do corte', () => {
    const rows = [linha]
    expect(recortarCreditoSdr(rows, [])).toBe(rows)
    const [c] = recortarCreditoSdr(rows, ['Sarah Padilha'])
    expect(c).not.toBe(linha)
    expect(c._cortadoParaSdr).toBe(true)
    expect(c.data_novo_mql).toBe(linha.data_novo_mql)
    expect(c.data_agendamento_reuniao_sql).toBeNull()
    expect(c.data_reuniao_realizada).toBeNull()
    expect(c.data_sal).toBeNull()
    expect(linha.data_sal).not.toBeNull() // não muda o original
  })
})
