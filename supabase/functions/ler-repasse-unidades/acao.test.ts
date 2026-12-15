import { describe, expect, it } from 'vitest'
import { lerAcao, PERMISSAO_DA_ACAO } from './acao.ts'

describe('lerAcao', () => {
  it('aceita só as duas ações', () => {
    expect(lerAcao({ acao: 'unidades' })).toBe('unidades')
    expect(lerAcao({ acao: 'negocios' })).toBe('negocios')
    expect(lerAcao({ acao: 'x' })).toBeNull()
    expect(lerAcao(null)).toBeNull()
    expect(lerAcao('unidades')).toBeNull()
  })
  it('cada ação exige a permissão da sua sub-aba', () => {
    expect(PERMISSAO_DA_ACAO).toEqual({ unidades: 'aba.repasse-unidades', negocios: 'aba.repasse-unidades-negociacoes' })
  })
})
