import { describe, it, expect } from 'vitest'
import { soCompete, metaDoTime } from './useMetasClosers'

describe('quem só compete na campanha', () => {
  const rows = [
    { nome_colaborador: 'Paula Marinheiro', funcao: 'Closer', marca: 'Geral' },
    { nome_colaborador: 'Douglas', funcao: 'Closer', marca: 'Inpot' },
    { nome_colaborador: 'Douglas', funcao: 'Closer', marca: 'Viva' },
  ]
  it('marca Geral = só compete', () => expect(soCompete(rows, 'Paula Marinheiro')).toBe(true))
  it('quem tem marca de verdade soma no time', () => expect(soCompete(rows, 'Douglas')).toBe(false))
  it('misturado (Geral + marca real) soma no time', () => {
    expect(soCompete([...rows, { nome_colaborador: 'Paula Marinheiro', funcao: 'Closer', marca: 'Inpot' }], 'Paula Marinheiro')).toBe(false)
  })
  it('sem linha não é "só compete"', () => expect(soCompete(rows, 'Fulano')).toBe(false))
  it('meta fora do time vale 0 na soma', () => {
    expect(metaDoTime({ foraDaMetaDoTime: true }, 149800)).toBe(0)
    expect(metaDoTime({ foraDaMetaDoTime: false }, 149800)).toBe(149800)
  })
})
