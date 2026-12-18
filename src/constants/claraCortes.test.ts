import { describe, expect, it } from 'vitest'
import { CORTES_CLARA, CORTE_TERMOMETRO, JANELA_DECISAO, MARCAS_CLARA } from './claraCortes'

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
    expect(Date.parse(inpot.inicioAntes)).toBe(Date.parse('2026-09-05T00:00:00-03:00'))
  })

  it('corte = entrada da Clara em produção em cada marca, sem transição (TI, 18/12)', () => {
    const dia = Object.fromEntries(CORTES_CLARA.map(c => [c.marca, c.inicioClara]))
    expect(dia).toEqual({
      Eletrovias: '2026-12-02T00:00:00-03:00',
      Inpot: '2026-12-04T00:00:00-03:00',
      'Lisô Laser': '2026-12-04T00:00:00-03:00',
      B2Case: '2026-12-05T00:00:00-03:00',
      Viva: '2026-12-15T00:00:00-03:00',
      'Oral Unic': '2026-12-15T00:00:00-03:00',
    })
    for (const c of CORTES_CLARA) expect(c.fimBot).toBe(c.inicioClara)
    expect(JANELA_DECISAO.de).toBe('2026-12-02')
    expect(CORTE_TERMOMETRO.fimBot).toBe('2026-12-04T00:00:00-03:00')
  })

  it('o antes da Eletrovias começa na 1ª sessão de LIVE', () => {
    expect(CORTES_CLARA.find(c => c.marca === 'Eletrovias')!.inicioAntes).toBe('2026-11-04T00:00:00-03:00')
  })

})
