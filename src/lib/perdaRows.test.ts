import { describe, it, expect } from 'vitest'
import {
  perdidos, dealsReceitaPerdida, computeKpis, computeMotivos,
  computeEtapas, computeCruzamentos, computeResponsaveis, computeMarcas,
  camadaDaPerda, filtrarPorCamada, etapaDaPerda,
} from '@/lib/perdaRows'
import { toWindow, DEFAULT_VIEW_MODES } from '@/lib/metrics'
import type { FunnelRow } from '@/lib/funnelTypes'

const win = toWindow(null, null, [{ from: '2026-08-01', to: '2026-08-31' }])
const modes = DEFAULT_VIEW_MODES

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

describe('perdidos', () => {
  it('só conta deals com status atual Perdido e data_perdido na janela', () => {
    const rows = [
      r({ id_lead: 'a', status_atual: 'Perdido', data_perdido: '2026-08-10' }),
      r({ id_lead: 'b', status_atual: 'Em andamento', data_perdido: null }),
      r({ id_lead: 'c', status_atual: 'Perdido', data_perdido: '2026-07-10' }), // fora da janela
    ]
    expect(perdidos(rows, win, modes).map(x => x.id_lead)).toEqual(['a'])
  })
})

describe('dealsReceitaPerdida', () => {
  it('só inclui perdidos que chegaram em Oportunidade ou depois', () => {
    const perdas = [
      r({ id_lead: 'a', data_oportunidade: '2026-08-01', valor_contrato: 1000 }),
      r({ id_lead: 'b', data_oportunidade: null, valor_contrato: 2000 }),
    ]
    expect(dealsReceitaPerdida(perdas).map(x => x.id_lead)).toEqual(['a'])
  })
})

describe('computeKpis', () => {
  it('calcula taxa de perda sobre o MQL do período, e conta em aberto no ciclo atual', () => {
    const scoped = [
      r({ id_lead: 'a', status_atual: 'Perdido', data_novo_mql: '2026-08-01', data_perdido: '2026-08-05' }),
      r({ id_lead: 'b', status_atual: 'Em andamento', data_novo_mql: '2026-08-02' }),
      r({ id_lead: 'c', status_atual: 'Em andamento', data_novo_mql: '2026-08-03' }),
    ]
    const kpis = computeKpis(scoped, win, modes)
    expect(kpis.perdidasDeals).toBe(1)
    expect(kpis.basePeriodo).toBe(3)
    expect(kpis.taxaPerda).toBeCloseTo(100 / 3, 5)
    expect(kpis.emAberto).toBe(2)
  })

  it('leadtime médio em dias úteis entre MQL e perda', () => {
    const scoped = [
      // segunda 09:00 -> quarta 09:00 = 2 dias úteis (9h seg + 9h ter, 0h qua antes das 9h)
      r({ id_lead: 'a', status_atual: 'Perdido', data_novo_mql: '2026-08-03T09:00:00-03:00', data_perdido: '2026-08-05T09:00:00-03:00' }),
    ]
    expect(computeKpis(scoped, win, modes).leadtimeDias).toBeCloseTo(2, 5)
  })

  it('etapa que mais perde conta a Reunião Agendada do funil do SDR como etapa da perda', () => {
    const scoped = [
      r({ id_lead: 'a', status_atual: 'Perdido', data_perdido: '2026-08-05', etapa_funil: 'Reunião Agendada SQL', id_etapa_atual: 'id-sdr' }),
      r({ id_lead: 'b', status_atual: 'Perdido', data_perdido: '2026-08-06', etapa_funil: 'Diagnóstico' }),
      r({ id_lead: 'c', status_atual: 'Perdido', data_perdido: '2026-08-07', etapa_funil: 'Diagnóstico' }),
    ]
    expect(computeKpis(scoped, win, modes).etapaTop).toBe('Diagnóstico')
  })

  it('receita perdida soma valor_contrato só de quem chegou em Oportunidade ou depois', () => {
    const scoped = [
      r({ id_lead: 'a', status_atual: 'Perdido', data_perdido: '2026-08-05', data_oportunidade: '2026-08-01', valor_contrato: 5000 }),
      r({ id_lead: 'b', status_atual: 'Perdido', data_perdido: '2026-08-06', data_oportunidade: null, valor_contrato: 9999 }),
    ]
    expect(computeKpis(scoped, win, modes).receitaPerdida).toBe(5000)
  })
})

describe('computeMotivos', () => {
  it('agrupa por motivo (limpando o prefixo [NOVO]), calcula % e classifica', () => {
    const perdas = [
      r({ id_lead: 'a', motivo_perda: '[NOVO] Sem perfil (fora do ICP)' }),
      r({ id_lead: 'b', motivo_perda: 'Sem perfil (fora do ICP)' }),
      r({ id_lead: 'c', motivo_perda: 'Parou de responder' }),
      r({ id_lead: 'd', motivo_perda: null }), // sem motivo, fora do total
    ]
    const motivos = computeMotivos(perdas)
    expect(motivos[0]).toMatchObject({ motivo: 'Sem perfil (fora do ICP)', qtd: 2, categoria: 'mercado' })
    expect(motivos[0].deals.map(d => d.id_lead).sort()).toEqual(['a', 'b'])
    expect(motivos[0].pct).toBeCloseTo((2 / 3) * 100, 5) // total = 3 (só quem tem motivo)
    expect(motivos[1]).toMatchObject({ motivo: 'Parou de responder', qtd: 1, categoria: 'processo' })
  })
})

describe('computeEtapas', () => {
  it('agrupa pela etapa da perda, com leadtime médio em dias úteis', () => {
    const perdas = [
      r({
        id_lead: 'a', status_atual: 'Perdido', etapa_funil: 'Diagnóstico',
        data_novo_mql: '2026-08-03T09:00:00-03:00', data_perdido: '2026-08-03T18:00:00-03:00', // 1 dia útil
      }),
      r({
        id_lead: 'b', status_atual: 'Perdido', etapa_funil: 'Diagnóstico',
        data_novo_mql: '2026-08-04T09:00:00-03:00', data_perdido: '2026-08-05T09:00:00-03:00', // 1 dia útil
      }),
      // "Reunião Agendada SQL" do funil do SDR: a trava do Closer é pra contar
      // agendamento; pra dizer onde caiu, vale (senão a lista soma menos que o total).
      r({ id_lead: 'c', status_atual: 'Perdido', etapa_funil: 'Reunião Agendada SQL', id_etapa_atual: 'id-sdr' }),
    ]
    const etapas = computeEtapas(perdas)
    expect(etapas.map(e => [e.etapa, e.qtd])).toEqual([['Reunião Agendada SQL', 1], ['Diagnóstico', 2]])
    expect(etapas[1].etapa).toBe('Diagnóstico')
    expect(etapas[1].qtd).toBe(2)
    expect(etapas[1].leadtime).toBeCloseTo(1, 5)
    expect(etapas[1].deals.map(d => d.id_lead).sort()).toEqual(['a', 'b'])
  })

  it('ordena "No Show" logo após "Reunião Agendada SQL", não antes de "MQL"', () => {
    // STAGE_ORDER não inclui 'No Show' de propósito (é saída lateral, não
    // etapa de progressão) — sem tratamento especial, indexOf devolve -1 e
    // ordena antes de tudo. Regressão real vista em produção (08/09).
    const perdas = [
      r({ id_lead: 'a', status_atual: 'Perdido', etapa_funil: 'No Show' }),
      r({ id_lead: 'b', status_atual: 'Perdido', etapa_funil: 'MQL' }),
      r({ id_lead: 'c', status_atual: 'Perdido', etapa_funil: 'Diagnóstico' }),
    ]
    const etapas = computeEtapas(perdas)
    expect(etapas.map(e => e.etapa)).toEqual(['MQL', 'No Show', 'Diagnóstico'])
  })
})

describe('computeCruzamentos', () => {
  it('cruza motivo com etapa corrente e carrega os deals de cada célula', () => {
    const perdas = [
      r({ id_lead: 'a', status_atual: 'Perdido', motivo_perda: 'Sem perfil (fora do ICP)', etapa_funil: 'Diagnóstico' }),
      r({ id_lead: 'b', status_atual: 'Perdido', motivo_perda: 'Sem perfil (fora do ICP)', etapa_funil: 'SAL' }),
      r({ id_lead: 'c', status_atual: 'Perdido', motivo_perda: 'Parou de responder', etapa_funil: 'Diagnóstico' }),
    ]
    const cruz = computeCruzamentos(perdas)
    expect(cruz.motivos).toEqual(['Sem perfil (fora do ICP)', 'Parou de responder'])
    expect(cruz.etapas.map(e => e.etapa)).toEqual(['Diagnóstico', 'SAL'])
    const celula = cruz.celulas.find(c => c.motivo === 'Sem perfil (fora do ICP)' && c.etapa === 'Diagnóstico')
    expect(celula?.qtd).toBe(1)
    expect(celula?.deals.map(d => d.id_lead)).toEqual(['a'])
    const vazia = cruz.celulas.find(c => c.motivo === 'Parou de responder' && c.etapa === 'SAL')
    expect(vazia?.qtd).toBe(0)
  })

  it('traz todos os motivos, não só os 10 mais frequentes', () => {
    const perdas = Array.from({ length: 14 }, (_, i) =>
      r({ id_lead: `d${i}`, status_atual: 'Perdido', motivo_perda: `Motivo ${i}`, etapa_funil: 'Diagnóstico' }))
    const cruz = computeCruzamentos(perdas)
    expect(cruz.motivos).toHaveLength(14)
    expect(cruz.celulas).toHaveLength(14)
  })
})

describe('computeResponsaveis', () => {
  it('atribui pela camada da etapa onde foi perdido, mesmo com os 2 nomes preenchidos', () => {
    // Verificado no banco real (04/09): 578 de 4.757 deals perdidos têm
    // nome_sdr E nome_closer preenchidos ao mesmo tempo — não dá pra supor
    // que só um dos dois vem populado.
    const perdas = [
      r({ id_lead: 'a', status_atual: 'Perdido', etapa_funil: 'Diagnóstico', nome_sdr: 'Xayane', nome_closer: 'Douglas' }),
      r({ id_lead: 'b', status_atual: 'Perdido', etapa_funil: 'Contato Efetivo', nome_sdr: 'Xayane', nome_closer: 'Douglas' }),
    ]
    const resps = computeResponsaveis(perdas)
    const porNome = new Map(resps.map(x => [x.nome, x]))
    expect(porNome.get('Douglas')).toMatchObject({ camada: 'Closer', qtd: 1 })
    expect(porNome.get('Xayane')).toMatchObject({ camada: 'SDR', qtd: 1 })
  })

  it('autoagendamento: perda em etapa SDR depois do corte não fica com a SDR (como negócio sem SDR)', () => {
    const perdas = [
      r({ id_lead: 'a', status_atual: 'Perdido', etapa_funil: 'No Show', nome_sdr: 'Sarah Padilha',
        sdr_sem_credito_desde: '2026-12-09T12:05:00Z', data_perdido: '2026-12-15T15:00:00Z' }),
      r({ id_lead: 'b', status_atual: 'Perdido', etapa_funil: 'Contato Efetivo', nome_sdr: 'Sarah Padilha',
        sdr_sem_credito_desde: '2026-12-20T12:05:00Z', data_perdido: '2026-12-15T15:00:00Z' }), // perdeu antes do corte
    ]
    const resps = computeResponsaveis(perdas)
    expect(resps.map(x => [x.nome, x.camada, x.qtd, x.deals.map(d => d.id_lead)])).toEqual([['Sarah Padilha', 'SDR', 1, ['b']]])
  })

  it('mesma pessoa perdendo como SDR e como Closer vira duas linhas', () => {
    const perdas = [
      r({ id_lead: 'a', status_atual: 'Perdido', etapa_funil: 'No Show', nome_sdr: 'Bruna', nome_closer: 'Bruna' }),
      r({ id_lead: 'b', status_atual: 'Perdido', etapa_funil: 'Diagnóstico', nome_sdr: 'Xayane', nome_closer: 'Bruna' }),
      r({ id_lead: 'c', status_atual: 'Perdido', etapa_funil: 'SAL', nome_sdr: 'Xayane', nome_closer: 'Bruna' }),
    ]
    const resps = computeResponsaveis(perdas)
    expect(resps.filter(x => x.nome === 'Bruna').map(x => [x.camada, x.qtd])).toEqual([['Closer', 2], ['SDR', 1]])
  })

  it('quem saiu do time entra somado na linha Ex-integrantes', () => {
    const perdas = [
      r({ id_lead: 'a', status_atual: 'Perdido', etapa_funil: 'Diagnóstico', nome_closer: 'Rômulo' }),
      r({ id_lead: 'b', status_atual: 'Perdido', etapa_funil: 'SAL', nome_closer: 'Giullia' }),
      r({ id_lead: 'c', status_atual: 'Perdido', etapa_funil: 'Diagnóstico', nome_closer: 'Douglas' }),
    ]
    const resps = computeResponsaveis(perdas, new Set(['douglas']))
    expect(resps.map(x => [x.nome, x.camada, x.qtd])).toEqual([['Ex-integrantes', 'Closer', 2], ['Douglas', 'Closer', 1]])
    expect(resps[0].exIntegrantes).toBe(true)
  })

  it('perda na Reunião Agendada SQL do funil do SDR entra como SDR', () => {
    const perdas = [r({ id_lead: 'a', status_atual: 'Perdido', etapa_funil: 'Reunião Agendada SQL', id_etapa_atual: 'id-sdr', nome_sdr: 'Xayane' })]
    expect(computeResponsaveis(perdas).map(x => [x.nome, x.camada])).toEqual([['Xayane', 'SDR']])
  })

  it('deal em etapa desconhecida cai na camada pelas datas (sem reunião realizada = SDR)', () => {
    const perdas = [r({ id_lead: 'a', status_atual: 'Perdido', etapa_funil: 'Etapa Desconhecida', nome_sdr: 'Xayane' })]
    expect(computeResponsaveis(perdas).map(x => [x.nome, x.camada])).toEqual([['Xayane', 'SDR']])
  })
})

describe('computeMarcas', () => {
  it('calcula % sobre o MQL da própria marca, não o MQL global', () => {
    const scoped = [
      r({ id_lead: 'a', marca: 'Oral Unic', status_atual: 'Perdido', data_perdido: '2026-08-05', data_novo_mql: '2026-08-01' }),
      r({ id_lead: 'b', marca: 'Oral Unic', status_atual: 'Em andamento', data_novo_mql: '2026-08-02' }),
      r({ id_lead: 'c', marca: 'Oral Unic', status_atual: 'Em andamento', data_novo_mql: '2026-08-03' }),
      r({ id_lead: 'd', marca: 'Inpot', status_atual: 'Perdido', data_perdido: '2026-08-06', data_novo_mql: '2026-08-01' }),
      r({ id_lead: 'e', marca: 'Inpot', status_atual: 'Em andamento', data_novo_mql: '2026-08-02' }),
    ]
    const perdas = perdidos(scoped, win, modes)
    const marcas = computeMarcas(perdas, scoped, win, modes)
    const oralUnic = marcas.find(m => m.marca === 'Oral Unic')!
    const inpot = marcas.find(m => m.marca === 'Inpot')!
    expect(oralUnic.qtd).toBe(1)
    expect(oralUnic.pctSobreMql).toBeCloseTo(100 / 3, 5) // 1 perdido / 3 MQL da Oral Unic
    expect(inpot.pctSobreMql).toBeCloseTo(50, 5) // 1 perdido / 2 MQL da Inpot
  })
})

describe('camada da perda (toggle Todos · SDR · Closer)', () => {
  const sdr = r({ id_lead: 'a', status_atual: 'Perdido', data_perdido: '2026-08-05', etapa_funil: 'Contato Efetivo', data_novo_mql: '2026-08-01' })
  const noShow = r({ id_lead: 'b', status_atual: 'Perdido', data_perdido: '2026-08-06', etapa_funil: 'No Show', data_novo_mql: '2026-08-01' })
  const closer = r({ id_lead: 'c', status_atual: 'Perdido', data_perdido: '2026-08-07', etapa_funil: 'SAL', data_novo_mql: '2026-08-01', data_reuniao_realizada: '2026-08-03' })
  const semEtapa = r({ id_lead: 'd', status_atual: 'Perdido', data_perdido: '2026-08-08', etapa_funil: 'Etapa Desconhecida', data_novo_mql: '2026-08-01' })
  const vivoSdr = r({ id_lead: 'e', status_atual: 'Em andamento', etapa_funil: 'Tentando Contato', data_novo_mql: '2026-08-02' })
  const vivoCloser = r({ id_lead: 'f', status_atual: 'Em andamento', etapa_funil: 'Diagnóstico', data_novo_mql: '2026-08-02', data_reuniao_realizada: '2026-08-04' })
  const scoped = [sdr, noShow, closer, semEtapa, vivoSdr, vivoCloser]

  it('SDR até a Reunião Agendada e No Show; Closer do Diagnóstico em diante', () => {
    expect(camadaDaPerda(sdr)).toBe('SDR')
    expect(camadaDaPerda(noShow)).toBe('SDR')
    expect(camadaDaPerda(closer)).toBe('Closer')
    expect(camadaDaPerda(semEtapa)).toBe('SDR') // sem reunião realizada
    expect(camadaDaPerda({ ...semEtapa, data_reuniao_realizada: '2026-08-03' })).toBe('Closer')
  })

  it('etapa de agendamento renomeada no RD (Scale Partner "Negociação") é reconhecida pelo id', () => {
    const sp = r({ id_lead: 'g', status_atual: 'Perdido', data_perdido: '2026-08-06', etapa_funil: 'Negociação', id_etapa_atual: '6a99b99218a2bb002df8ec61', marca: 'Scale Partner' })
    expect(etapaDaPerda(sp)).toBe('Reunião Agendada SQL')
    expect(camadaDaPerda(sp)).toBe('SDR')
    expect(computeEtapas([sp]).map(e => e.etapa)).toEqual(['Reunião Agendada SQL'])
  })

  it('Todos = SDR + Closer, sem sobra', () => {
    const sdrIds = filtrarPorCamada(scoped, 'SDR').map(x => x.id_lead)
    const closerIds = filtrarPorCamada(scoped, 'Closer').map(x => x.id_lead)
    expect(sdrIds).toEqual(['a', 'b', 'd', 'e'])
    expect(closerIds).toEqual(['c', 'f'])
    expect(sdrIds.length + closerIds.length).toBe(filtrarPorCamada(scoped, 'todos').length)
  })

  it('SDR: taxa sobre MQL; Closer: taxa sobre Diagnóstico; em aberto segue a camada', () => {
    const todos = computeKpis(scoped, win, modes, 'todos')
    expect([todos.perdidasDeals, todos.basePeriodo, todos.emAberto]).toEqual([4, 6, 2])
    const s = computeKpis(scoped, win, modes, 'SDR')
    expect([s.perdidasDeals, s.basePeriodo, s.emAberto]).toEqual([3, 6, 1])
    const c = computeKpis(scoped, win, modes, 'Closer')
    expect([c.perdidasDeals, c.basePeriodo, c.emAberto]).toEqual([1, 2, 1])
    expect(c.taxaPerda).toBeCloseTo(50, 5)
  })

  it('perda por marca do Closer usa o Diagnóstico da marca como base', () => {
    const perdas = filtrarPorCamada(perdidos(scoped, win, modes), 'Closer')
    expect(computeMarcas(perdas, scoped, win, modes, 'Closer')[0].pctSobreMql).toBeCloseTo(50, 5)
  })
})
