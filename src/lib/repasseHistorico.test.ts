import { describe, expect, it } from 'vitest'
import { descreverEventoNegocio, descreverMudancaUnidade, type HistoricoNegocioLinha, type HistoricoUnidadeLinha } from './repasseHistorico'

const mu = (p: Partial<HistoricoUnidadeLinha>): HistoricoUnidadeLinha => ({
  id: 'm1', id_empresa: 'e1', em: '2026-12-16T13:00:00Z', desde: '2026-12-16T12:45:00Z',
  campo: 'status', valor_anterior: null, valor_novo: null, id_deal: null, ...p,
})
const ev = (p: Partial<HistoricoNegocioLinha>): HistoricoNegocioLinha => ({
  id: 'e1', id_deal: 'd1', em: '2026-12-12T15:41:15Z', tipo: 'mudanca_etapa', etapa: null, etapa_anterior: null,
  funil: 'Repasse', responsavel: null, valor_anterior: null, valor_novo: null, motivo_perda: null, anotacao_perda: null, ...p,
})

describe('descreverMudancaUnidade', () => {
  it('Status com de → para; vazio vira "sem status"', () => {
    expect(descreverMudancaUnidade(mu({ valor_anterior: null, valor_novo: 'Em Repasse' })))
      .toEqual({ titulo: 'Status', detalhe: 'Sem status → Em Repasse' })
  })
  it('valores em reais formatados, inclusive prejuízo', () => {
    expect(descreverMudancaUnidade(mu({ campo: 'valuation', valor_anterior: '1200000', valor_novo: '1350000' })).detalhe)
      .toBe('R$ 1.200.000 → R$ 1.350.000')
    expect(descreverMudancaUnidade(mu({ campo: 'lucro_mensal', valor_anterior: null, valor_novo: '-12500' })).detalhe)
      .toBe('vazio → -R$ 12.500')
  })
  it('data em dd/mm/aaaa', () => {
    expect(descreverMudancaUnidade(mu({ campo: 'data_entrada', valor_novo: '2026-12-01' })))
      .toEqual({ titulo: 'Data de entrada', detalhe: 'vazio → 01/12/2026' })
  })
  it('início do histórico, empresa criada/removida e negócio ligado', () => {
    expect(descreverMudancaUnidade(mu({ campo: 'inicio', valor_novo: null })))
      .toEqual({ titulo: 'Início do histórico no dashboard', detalhe: 'Status: Sem status' })
    expect(descreverMudancaUnidade(mu({ campo: 'empresa', valor_anterior: 'existia', valor_novo: 'removida' })).titulo)
      .toBe('Empresa saiu do RD (ou deixou de começar com "Repasse")')
    expect(descreverMudancaUnidade(mu({ campo: 'negocio_entrou', valor_novo: 'Maria - Petrolina', id_deal: 'd9' })))
      .toEqual({ titulo: 'Interessado ligado', detalhe: 'Maria - Petrolina' })
  })
  it('campo desconhecido aparece com o nome cru, nunca some', () => {
    expect(descreverMudancaUnidade(mu({ campo: 'campo_novo', valor_anterior: 'a', valor_novo: 'b' })))
      .toEqual({ titulo: 'campo_novo', detalhe: 'a → b' })
  })
})

describe('descreverEventoNegocio', () => {
  it('mudança de etapa no funil Repasse', () => {
    expect(descreverEventoNegocio(ev({ etapa: 'Conexão', etapa_anterior: 'Contato Efetivo' })))
      .toEqual({ titulo: 'Conexão', detalhe: 'veio de Contato Efetivo' })
  })
  it('etapa em outro funil mostra o funil', () => {
    expect(descreverEventoNegocio(ev({ etapa: 'Reunião Agendada SQL', funil: 'SDR' })).titulo)
      .toBe('Reunião Agendada SQL (funil SDR)')
  })
  it('perda com motivo, ganho e retomada', () => {
    expect(descreverEventoNegocio(ev({ tipo: 'perda', motivo_perda: 'Sem budget', etapa: 'Negociação' })))
      .toEqual({ titulo: 'Perdido', detalhe: 'Sem budget · na etapa Negociação' })
    expect(descreverEventoNegocio(ev({ tipo: 'ganho' })).titulo).toBe('Ganho')
    expect(descreverEventoNegocio(ev({ tipo: 'deal_retomado' })).titulo).toBe('Retomado')
  })
  it('trocas de responsável, funil e unidade', () => {
    expect(descreverEventoNegocio(ev({ tipo: 'troca_responsavel', valor_anterior: 'Sarah Padilha', valor_novo: 'Sandra Turato' })))
      .toEqual({ titulo: 'Troca de responsável', detalhe: 'Sarah Padilha → Sandra Turato' })
    expect(descreverEventoNegocio(ev({ tipo: 'mudanca_funil', valor_anterior: 'Closer', valor_novo: 'Repasse' })).detalhe)
      .toBe('Closer → Repasse')
    expect(descreverEventoNegocio(ev({ tipo: 'unidade_trocou_empresa', valor_anterior: 'Petrolina', valor_novo: 'Cotia' })))
      .toEqual({ titulo: 'Troca de unidade', detalhe: 'Petrolina → Cotia' })
  })
  it('tipo desconhecido aparece cru', () => {
    expect(descreverEventoNegocio(ev({ tipo: 'mudanca_x', valor_novo: 'y' })))
      .toEqual({ titulo: 'mudanca_x', detalhe: 'vazio → y' })
  })
})
