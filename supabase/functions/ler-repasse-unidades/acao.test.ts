import { describe, expect, it } from 'vitest'
import { lerPedido, PERMISSAO_DA_ACAO, semLimiteDeMarca } from './acao.ts'

describe('ações', () => {
  it('aceita as listas e recusa o resto', () => {
    expect(lerPedido({ acao: 'negocios' })).toEqual({ acao: 'negocios', id: null })
    expect(lerPedido({ acao: 'x' })).toBeNull()
    expect(lerPedido(null)).toBeNull()
    expect(lerPedido('unidades')).toBeNull()
  })
  it('cada ação exige a permissão da sua sub-aba', () => {
    expect(PERMISSAO_DA_ACAO).toEqual({
      unidades: 'aba.repasse-unidades', negocios: 'aba.repasse-unidades-negociacoes',
      historico_unidade: 'aba.repasse-unidades', historico_negocio: 'aba.repasse-unidades-negociacoes',
    })
  })
})

describe('lerPedido', () => {
  it('listas não levam id', () => {
    expect(lerPedido({ acao: 'unidades' })).toEqual({ acao: 'unidades', id: null })
  })
  it('histórico exige id do RD (24 hexadecimais)', () => {
    expect(lerPedido({ acao: 'historico_unidade', id: '6a8f029907cc4d0001bbb63e' }))
      .toEqual({ acao: 'historico_unidade', id: '6a8f029907cc4d0001bbb63e' })
    expect(lerPedido({ acao: 'historico_negocio', id: '6a8f029907cc4d0001bbb63e' })?.acao).toBe('historico_negocio')
    expect(lerPedido({ acao: 'historico_negocio' })).toBeNull()
    expect(lerPedido({ acao: 'historico_unidade', id: "x' or 1=1" })).toBeNull()
    expect(lerPedido({ acao: 'historico_unidade', id: 123 })).toBeNull()
  })
  it('ação desconhecida não passa', () => {
    expect(lerPedido({ acao: 'apagar', id: '6a8f029907cc4d0001bbb63e' })).toBeNull()
    expect(lerPedido({ acao: 'toString' })).toBeNull()
    expect(lerPedido({ acao: '__proto__' })).toBeNull()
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
