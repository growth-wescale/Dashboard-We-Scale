import { describe, expect, it } from 'vitest'
import { lerAcao, PERMISSAO_DA_ACAO, semLimiteDeMarca } from './acao.ts'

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

describe('semLimiteDeMarca', () => {
  it('pessoa limitada a marcas não lê o repasse (dado de todas as marcas)', () => {
    expect(semLimiteDeMarca({ registrado: true, ativo: true, marcas: ['inpot'] })).toBe(false)
    expect(semLimiteDeMarca({ registrado: true, ativo: true, marca: 'inpot' })).toBe(false)
  })
  it('sem limite de marca passa; resposta estranha não passa', () => {
    expect(semLimiteDeMarca({ registrado: true, ativo: true, marcas: null })).toBe(true)
    expect(semLimiteDeMarca({ registrado: true, ativo: true, marcas: [] })).toBe(true)
    expect(semLimiteDeMarca(null)).toBe(false)
    expect(semLimiteDeMarca('x')).toBe(false)
  })
})
