import { describe, expect, it } from 'vitest'
import { CORTES_CLARA, CORTE_TERMOMETRO, INICIO_CLARA, JANELA_DECISAO, MARCAS_CLARA } from './claraCortes'

describe('cortes da Clara', () => {
  it('cada marca tem início do antes < fim do bot <= início da Clara', () => {
    for (const c of [...CORTES_CLARA, CORTE_TERMOMETRO]) {
      expect(Date.parse(c.inicioAntes)).toBeLessThan(Date.parse(c.fimBot))
      expect(Date.parse(c.fimBot)).toBeLessThanOrEqual(Date.parse(c.inicioClara))
    }
  })

  it('cobre exatamente as marcas com Clara, na mesma ordem', () => {
    expect(CORTES_CLARA.map(c => c.marca)).toEqual([...MARCAS_CLARA])
  })

  it('o antes da Inpot começa 90 dias antes do corte', () => {
    const inpot = CORTES_CLARA.find(c => c.marca === 'Inpot')!
    expect(Date.parse(inpot.inicioAntes)).toBe(Date.parse('2026-09-15T00:00:00-03:00'))
  })

  it('corte em 14/12 em todas as marcas, sem intervalo entre bot e Clara (Junior, 18/12)', () => {
    for (const c of [...CORTES_CLARA, CORTE_TERMOMETRO]) {
      expect(Date.parse(c.fimBot)).toBe(Date.parse('2026-12-14T00:00:00-03:00'))
      expect(c.inicioClara).toBe(c.fimBot)
    }
    expect(JANELA_DECISAO.de).toBe('2026-12-14')
  })

  it('o antes da Eletrovias começa na 1ª sessão de LIVE', () => {
    expect(CORTES_CLARA.find(c => c.marca === 'Eletrovias')!.inicioAntes).toBe('2026-11-04T00:00:00-03:00')
  })

  it('todas as marcas usam a versão de referência como início da Clara', () => {
    expect(CORTES_CLARA.every(c => c.inicioClara === INICIO_CLARA)).toBe(true)
  })
})
