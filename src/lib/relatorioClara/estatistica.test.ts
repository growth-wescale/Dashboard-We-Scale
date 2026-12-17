import { describe, expect, it } from 'vitest'
import { diferencaAjustada, sobredispersao, type Estrato } from './estatistica'

const estrato = (p: Partial<Estrato>): Estrato => ({
  chave: 'Inpot|Outros', marca: 'Inpot', nBot: 1000, xBot: 100, nClara: 400, xClara: 80, fi: 1, ...p,
})

describe('sobredispersao', () => {
  it('semanas iguais não oscilam além do acaso', () => {
    expect(sobredispersao(Array.from({ length: 6 }, () => ({ n: 100, x: 10 })))).toBe(1)
  })

  it('semanas que pulam de 5% para 20% oscilam bem mais que o acaso', () => {
    expect(sobredispersao([{ n: 100, x: 5 }, { n: 100, x: 20 }, { n: 100, x: 5 }, { n: 100, x: 20 }])).toBeGreaterThan(3)
  })

  it('com menos de 4 semanas não dá para medir', () => {
    expect(sobredispersao([{ n: 100, x: 5 }, { n: 100, x: 20 }, { n: 100, x: 5 }])).toBe(1)
  })
})

describe('diferencaAjustada', () => {
  it('10 pontos com muito lead: faixa inteira acima de zero', () => {
    const d = diferencaAjustada([estrato({})])!
    expect(d.diferenca).toBeCloseTo(0.1, 3)
    expect(d.inferior).toBeGreaterThan(0)
  })

  it('mesma diferença com pouco lead da Clara: faixa cruza o zero', () => {
    const d = diferencaAjustada([estrato({ nClara: 20, xClara: 4 })])!
    expect(d.inferior).toBeLessThan(0)
    expect(d.superior).toBeGreaterThan(0)
  })

  it('oscilação semanal 4× maior deixa a faixa 2× mais larga', () => {
    const a = diferencaAjustada([estrato({ fi: 1 })])!
    const b = diferencaAjustada([estrato({ fi: 4 })])!
    expect((b.superior - b.inferior) / (a.superior - a.inferior)).toBeCloseTo(2, 5)
  })

  it('mix de marca diferente não vira mérito nem culpa da Clara', () => {
    const d = diferencaAjustada([
      estrato({ chave: 'A', marca: 'A', nBot: 500, xBot: 150, nClara: 50, xClara: 15 }),
      estrato({ chave: 'B', marca: 'B', nBot: 500, xBot: 10, nClara: 450, xClara: 9 }),
    ])!
    expect(d.diferenca).toBeCloseTo(0, 6)
  })

  it('grupo sem lead do bot sai do peso e é contado à parte (Review Focus 2)', () => {
    const d = diferencaAjustada([estrato({}), estrato({ chave: 'novo', nBot: 0, xBot: 0, nClara: 12, xClara: 3 })])!
    expect(d.diferenca).toBeCloseTo(0.1, 3)
    expect(d.semComparacao).toEqual({ estratos: 1, leadsClara: 12 })
    expect(diferencaAjustada([estrato({ nBot: 0, xBot: 0, nClara: 12, xClara: 3 })])).toBeNull()
  })

  it('projetar mais leads da Clara estreita a faixa', () => {
    const a = diferencaAjustada([estrato({ nClara: 20, xClara: 4 })])!
    const b = diferencaAjustada([estrato({ nClara: 20, xClara: 4 })], undefined, 4)!
    expect(b.superior - b.inferior).toBeLessThan(a.superior - a.inferior)
  })
})
