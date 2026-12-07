import { describe, it, expect } from 'vitest'
import { sdrCreditado, eventoCreditaSdr } from '@/lib/creditoSdr'

describe('sdrCreditado', () => {
  const row = { nome_sdr: 'Sarah Padilha', sdr_sem_credito_desde: '2026-12-09T12:05:00+00:00' }

  it('mantém o SDR no que aconteceu antes do corte (MQL às 09:00 de Brasília)', () => {
    expect(sdrCreditado(row, '2026-12-09T12:00:00+00:00')).toBe('Sarah Padilha')
  })

  it('tira o SDR a partir do instante do corte', () => {
    expect(sdrCreditado(row, '2026-12-09T12:05:00+00:00')).toBeNull()
    expect(sdrCreditado(row, '2026-12-10T15:00:00+00:00')).toBeNull()
  })

  it('sem corte o SDR é sempre o da linha', () => {
    expect(sdrCreditado({ ...row, sdr_sem_credito_desde: null }, '2026-12-10T15:00:00+00:00')).toBe('Sarah Padilha')
  })

  it('sem data de referência fica com o SDR da linha', () => {
    expect(sdrCreditado(row, null)).toBe('Sarah Padilha')
  })

  it('compara instantes, não texto (fusos diferentes)', () => {
    // 12:04 em Brasília = 15:04 UTC, depois do corte de 12:05 UTC
    expect(sdrCreditado(row, '2026-12-09T12:04:00-03:00')).toBeNull()
  })
})

describe('eventoCreditaSdr', () => {
  it('só false tira o crédito', () => {
    expect(eventoCreditaSdr({ credita_sdr: false })).toBe(false)
    expect(eventoCreditaSdr({ credita_sdr: true })).toBe(true)
    expect(eventoCreditaSdr({ credita_sdr: null })).toBe(true)
    expect(eventoCreditaSdr({})).toBe(true)
  })
})
