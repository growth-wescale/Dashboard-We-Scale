import { describe, it, expect } from 'vitest'
import { dealNaJanela, funilFilterOptions } from '@/lib/funilFilterOptions'
import { toWindow } from '@/lib/metrics'
import type { FunnelRow } from '@/lib/funnelTypes'

function row(p: Partial<FunnelRow>): FunnelRow {
  return {
    id_lead: 'x', ciclo: 1, eh_reciclagem: false, eh_ciclo_atual: true,
    marca: 'Oral Unic', nome_funil: 'SDR', origem_comercial: 'Inbound',
    etapa_funil: 'Novo MQL', id_etapa_atual: null, status_atual: 'Em andamento',
    nome_negociacao: null, nome_sdr: 'Xayane', nome_closer: 'Douglas',
    fonte_macro: 'Inbound', sub_fonte: null, utm_source: 'meta', sub_fonte_crm: null,
    valor_contrato: null, quantidade_unidades: null, valor_produto: null, motivo_perda: null,
    data_novo_mql: '2026-08-10', data_tentando_contato: null, data_contato_efetivo: null,
    data_interesse_reuniao: null, data_conexao: null, data_agendamento_reuniao_sql: null,
    data_reuniao_realizada: null, data_no_show: null, data_sal: null, data_oportunidade: null,
    data_comite: null, data_pre_contrato: null, data_venda: null, data_perdido: null,
    ...p,
  }
}

const win = toWindow(null, null, [{ from: '2026-08-01', to: '2026-08-31' }])

const base = { marcasParaEscopo: [] as string[], fontes: [] as string[], subFontes: [] as string[], sdrs: [] as string[], closers: [] as string[] }

describe('funilFilterOptions', () => {
  it('Tipo de R1 restringe as opções dos outros filtros', () => {
    const rows = [
      row({ marca: 'Eletrovias', nome_sdr: 'Cassiana Lavall', tipo_r1: 'LIVE' }),
      row({ marca: 'Inpot', nome_sdr: 'Xayane', tipo_r1: 'Individual' }),
      row({ marca: 'Viva', nome_sdr: 'Sarah Padilha', tipo_r1: null }),
    ]
    expect(funilFilterOptions({ rows, win, ...base, cohort: false, tipoR1: 'LIVE' }).marcas).toEqual(['Eletrovias'])
    expect(funilFilterOptions({ rows, win, ...base, cohort: false, tipoR1: 'Individual' }).marcas.sort()).toEqual(['Inpot', 'Viva'])
    expect(funilFilterOptions({ rows, win, ...base, cohort: false }).marcas).toHaveLength(3)
  })

  it('só lista valores com deal na janela', () => {
    const rows = [
      row({ marca: 'Oral Unic', data_novo_mql: '2026-08-10' }),
      row({ marca: 'Viva', data_novo_mql: '2026-07-01', data_contato_efetivo: '2026-07-05' }),
    ]
    const out = funilFilterOptions({ rows, win, ...base, cohort: false })
    expect(out.marcas).toEqual(['Oral Unic'])
  })

  it('cruza com os demais filtros: marca some quando um filtro de fonte incompatível está ativo', () => {
    const rows = [
      row({ marca: 'Oral Unic', fonte_macro: 'Inbound', data_novo_mql: '2026-08-10' }),
      row({ marca: 'Viva', fonte_macro: 'Resgate', data_novo_mql: '2026-08-12' }),
    ]
    const out = funilFilterOptions({ rows, win, ...base, fontes: ['Resgate'], cohort: false })
    expect(out.marcas).toEqual(['Viva'])
  })

  it('modo cohort olha só data_novo_mql', () => {
    const rows = [
      // MQL fora da janela, mas etapa dentro: entra em stageDate, NÃO entra em cohort
      row({ marca: 'B2Case', data_novo_mql: '2026-07-01', data_sal: '2026-08-15' }),
    ]
    const semCohort = funilFilterOptions({ rows, win, ...base, cohort: false })
    const comCohort = funilFilterOptions({ rows, win, ...base, cohort: true })
    expect(semCohort.marcas).toEqual(['B2Case'])
    expect(comCohort.marcas).toEqual([])
  })

  it('lista SDR/Closer só com deal na janela', () => {
    const rows = [
      row({ marca: 'Oral Unic', nome_sdr: 'Xayane', nome_closer: 'Douglas', data_novo_mql: '2026-08-10' }),
      row({ marca: 'Viva', nome_sdr: 'Thiago', nome_closer: 'Jéssica', data_novo_mql: '2026-07-01' }),
    ]
    const out = funilFilterOptions({ rows, win, ...base, cohort: false })
    expect(out.sdrs).toEqual(['Xayane'])
    expect(out.closers).toEqual(['Douglas'])
  })

  it('cruza SDR/Closer com os demais filtros, e um filtra o outro', () => {
    const rows = [
      row({ marca: 'Oral Unic', nome_sdr: 'Xayane', nome_closer: 'Douglas', data_novo_mql: '2026-08-10' }),
      row({ marca: 'Viva', nome_sdr: 'Thiago', nome_closer: 'Jéssica', data_novo_mql: '2026-08-12' }),
    ]
    const porMarca = funilFilterOptions({ rows, win, ...base, marcasParaEscopo: ['Viva'], cohort: false })
    expect(porMarca.sdrs).toEqual(['Thiago'])
    expect(porMarca.closers).toEqual(['Jéssica'])

    // Selecionar um SDR restringe as opções de Closer aos dele, e vice-versa.
    const porSdr = funilFilterOptions({ rows, win, ...base, sdrs: ['Xayane'], cohort: false })
    expect(porSdr.closers).toEqual(['Douglas'])
    expect(porSdr.marcas).toEqual(['Oral Unic'])

    const porCloser = funilFilterOptions({ rows, win, ...base, closers: ['Jéssica'], cohort: false })
    expect(porCloser.sdrs).toEqual(['Thiago'])
  })

  it('valor selecionado sem deal na janela ainda restringe: SDR sem deal correspondente zera as demais opções', () => {
    const rows = [
      row({ marca: 'Oral Unic', nome_sdr: 'Xayane', nome_closer: 'Douglas', data_novo_mql: '2026-08-10' }),
    ]
    const out = funilFilterOptions({ rows, win, ...base, sdrs: ['Thiago'], cohort: false })
    expect(out.marcas).toEqual([])
    expect(out.closers).toEqual([])
  })
})

describe('funilFilterOptions · quem saiu do time', () => {
  it('não aparece nas opções de SDR e Closer, mesmo com deal na janela', () => {
    const rows = [
      row({ nome_sdr: 'Xayane', nome_closer: 'Douglas', data_novo_mql: '2026-08-10' }),
      row({ nome_sdr: 'Giullia', nome_closer: 'Rômulo', data_novo_mql: '2026-08-11' }),
    ]
    const equipe = new Set(['xayane', 'douglas'])
    const out = funilFilterOptions({ rows, win, ...base, cohort: false, equipe })
    expect(out.sdrs).toEqual(['Xayane'])
    expect(out.closers).toEqual(['Douglas'])
    // o deal deles segue valendo pras outras listas
    expect(out.marcas).toEqual(['Oral Unic'])
  })
})

describe('dealNaJanela', () => {
  const win = toWindow(null, null, [{ from: '2026-08-01', to: '2026-08-31' }])
  const row = { data_novo_mql: '2026-07-20T12:00:00Z', data_sal: '2026-08-10T12:00:00Z' } as unknown as FunnelRow
  it('entra se alguma etapa aconteceu na janela', () => { expect(dealNaJanela(row, win, false)).toBe(true) })
  it('no modo safra só o MQL conta', () => { expect(dealNaJanela(row, win, true)).toBe(false) })
  it('fora da janela em tudo → fora', () => {
    expect(dealNaJanela({ data_novo_mql: '2026-07-01T12:00:00Z' } as unknown as FunnelRow, win, false)).toBe(false)
  })
})

describe('funilFilterOptions — origem do agendamento', () => {
  it('lista só origens com negócio no recorte, vazio como "SDR manual", e cruza com os outros filtros', () => {
    const rows = [
      row({ marca: 'Odonto Legacy', origem_agendamento: 'Autoagendamento (página)' }),
      row({ marca: 'Inpot', origem_agendamento: null }),
      row({ marca: 'Viva', origem_agendamento: 'Bot WhatsApp', data_novo_mql: '2026-03-10' }), // fora da janela
    ]
    const tudo = funilFilterOptions({ rows, win, ...base, cohort: false })
    expect(tudo.origensAgendamento.sort()).toEqual(['Autoagendamento (página)', 'SDR manual'])
    expect(funilFilterOptions({ rows, win, ...base, marcasParaEscopo: ['Inpot'], cohort: false }).origensAgendamento).toEqual(['SDR manual'])
    // escolher a origem restringe as marcas
    expect(funilFilterOptions({ rows, win, ...base, origensAgendamento: ['Autoagendamento (página)'], cohort: false }).marcas).toEqual(['Odonto Legacy'])
  })
})
