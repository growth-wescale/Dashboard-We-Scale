import { describe, expect, it } from 'vitest'
import { etapaAtualDoDeal, mapaEtapaAtual } from './etapaAtual'

const linha = (id_lead: string, eh_ciclo_atual: boolean, etapa_funil: string | null) =>
  ({ id_lead, eh_ciclo_atual, etapa_funil })

describe('etapa atual do negócio', () => {
  const base = [
    linha('A', false, 'Diagnóstico'),     // ciclo 1, perdido no Diagnóstico
    linha('A', true, 'Contato Efetivo'),  // ciclo 2 (retomado), hoje no SDR
    linha('B', true, 'Negociação SAL'),
    linha('C', false, 'Tentando Contato'), // sem linha do ciclo atual na base
  ]
  const mapa = mapaEtapaAtual(base)

  it('linha do ciclo atual usa a própria etapa', () => {
    expect(etapaAtualDoDeal(base[1], mapa)).toBe('Contato Efetivo')
    expect(etapaAtualDoDeal(base[2], mapa)).toBe('Negociação SAL')
  })

  it('linha de ciclo antigo mostra a etapa de hoje, não a daquele ciclo', () => {
    expect(etapaAtualDoDeal(base[0], mapa)).toBe('Contato Efetivo')
  })

  it('sem a linha do ciclo atual, não chuta a etapa do ciclo antigo', () => {
    expect(etapaAtualDoDeal(base[3], mapa)).toBeNull()
  })

  it('mapa ignora ciclo antigo e etapa vazia', () => {
    expect(mapaEtapaAtual([linha('X', true, null), linha('Y', false, 'SAL')]).size).toBe(0)
  })
})
