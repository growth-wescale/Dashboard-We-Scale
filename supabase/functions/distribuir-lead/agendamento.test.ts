import { describe, expect, it } from 'vitest'
import { EXPEDIENTE, lerDataDaR1, notaDoAgendamento, tarefasDeConfirmacao, type TarefaAgendada } from './agendamento.ts'

/** Data em horário de Brasília (UTC-3, sem horário de verão). Mês 1–12. */
function brt(ano: number, mes: number, dia: number, hora: number, minuto = 0): Date {
  return new Date(Date.UTC(ano, mes - 1, dia, hora + 3, minuto))
}
const resumo = (ts: TarefaAgendada[]) => ts.map(t => [t.tipo, t.quando.toISOString()])

// Dezembro/2026: seg 07, ter 08, qua 09, qui 10, sex 11, sáb 12, dom 13, seg 14.
describe('tarefasDeConfirmacao', () => {
  it('seg 15:00 agenda para qui 14:00: ligação 1 h depois, WhatsApp na véspera 18h e 2 h antes', () => {
    expect(resumo(tarefasDeConfirmacao(brt(2026, 12, 7, 15), brt(2026, 12, 10, 14)))).toEqual([
      ['call', brt(2026, 12, 7, 16).toISOString()],
      ['whatsapp', brt(2026, 12, 9, 18).toISOString()],
      ['whatsapp', brt(2026, 12, 10, 12).toISOString()],
    ])
  })

  it('sex 17:30 agenda para seg 10:00: ligação vai para seg 09:00; lembretes saem no domingo e às 08:00', () => {
    expect(resumo(tarefasDeConfirmacao(brt(2026, 12, 11, 17, 30), brt(2026, 12, 14, 10)))).toEqual([
      ['call', brt(2026, 12, 14, 9).toISOString()],
      ['whatsapp', brt(2026, 12, 13, 18).toISOString()],
      ['whatsapp', brt(2026, 12, 14, 8).toISOString()],
    ])
  })

  it('reunião a menos de 3 h: só a ligação, com prazo imediato', () => {
    expect(resumo(tarefasDeConfirmacao(brt(2026, 12, 8, 13), brt(2026, 12, 8, 15, 30)))).toEqual([
      ['call', brt(2026, 12, 8, 13).toISOString()],
    ])
  })

  it('ter 20:00 agenda para qua 10:00: a véspera 18h já passou e não entra', () => {
    expect(resumo(tarefasDeConfirmacao(brt(2026, 12, 8, 20), brt(2026, 12, 9, 10)))).toEqual([
      ['call', brt(2026, 12, 9, 9).toISOString()],
      ['whatsapp', brt(2026, 12, 9, 8).toISOString()],
    ])
  })

  it('sem data da R1: só a ligação', () => {
    expect(resumo(tarefasDeConfirmacao(brt(2026, 12, 7, 15), null))).toEqual([
      ['call', brt(2026, 12, 7, 16).toISOString()],
    ])
  })

  it('antes de abrir num dia útil: a ligação fica para as 9h do mesmo dia', () => {
    expect(resumo(tarefasDeConfirmacao(brt(2026, 12, 8, 6), null))).toEqual([
      ['call', brt(2026, 12, 8, 9).toISOString()],
    ])
  })

  it('ligação que cairia às 18h passa do expediente e vai para as 9h do próximo dia útil', () => {
    expect(resumo(tarefasDeConfirmacao(brt(2026, 12, 9, 17), null))).toEqual([
      ['call', brt(2026, 12, 10, 9).toISOString()],
    ])
  })

  it('ligação que cairia na hora da reunião ou depois fica com prazo imediato', () => {
    // sáb 10:00 agenda para seg 09:00: o próximo expediente (seg 09:00) já é a reunião.
    expect(resumo(tarefasDeConfirmacao(brt(2026, 12, 12, 10), brt(2026, 12, 14, 9)))).toEqual([
      ['call', brt(2026, 12, 12, 10).toISOString()],
      ['whatsapp', brt(2026, 12, 13, 18).toISOString()],
      ['whatsapp', brt(2026, 12, 14, 7).toISOString()],
    ])
  })

  it('assuntos dizem o que fazer e quando é a reunião', () => {
    const [ligacao, vespera, antes] = tarefasDeConfirmacao(brt(2026, 12, 7, 15), brt(2026, 12, 10, 14))
    expect(ligacao.assunto).toBe('Ligar para confirmar a R1 de 10/12 às 14:00 (agendada pela página)')
    expect(vespera.assunto).toBe('WhatsApp: lembrar o lead da R1 de amanhã, 10/12 às 14:00')
    expect(antes.assunto).toBe('WhatsApp: lembrar o lead da R1 de hoje às 14:00')
    expect(tarefasDeConfirmacao(brt(2026, 12, 7, 15), null)[0].assunto)
      .toBe('Ligar para confirmar a R1 agendada pela página (a página não mandou a data)')
  })

  it('expediente é seg a sex, 9h às 18h', () => {
    expect(EXPEDIENTE).toEqual({ inicio: 9, fim: 18, dias: [1, 2, 3, 4, 5] })
  })
})

describe('lerDataDaR1', () => {
  it('lê ISO com fuso', () => {
    expect(lerDataDaR1('2026-12-09T14:00:00-03:00')?.toISOString()).toBe('2026-12-09T17:00:00.000Z')
    expect(lerDataDaR1('2026-12-09T17:00:00Z')?.toISOString()).toBe('2026-12-09T17:00:00.000Z')
  })

  it('ISO sem fuso é horário de Brasília', () => {
    expect(lerDataDaR1('2026-12-09T14:00:00')?.toISOString()).toBe('2026-12-09T17:00:00.000Z')
    expect(lerDataDaR1('2026-12-09 14:00')?.toISOString()).toBe('2026-12-09T17:00:00.000Z')
  })

  it('o que não é data com hora vira null', () => {
    expect(lerDataDaR1('amanhã')).toBeNull()
    expect(lerDataDaR1('2026-12-09')).toBeNull()
    expect(lerDataDaR1('2026-13-40T25:00:00-03:00')).toBeNull()
    expect(lerDataDaR1('')).toBeNull()
    expect(lerDataDaR1(null)).toBeNull()
    expect(lerDataDaR1(1765299600000)).toBeNull()
  })
})

describe('notaDoAgendamento', () => {
  it('com data, link e ID', () => {
    expect(notaDoAgendamento({ reuniao: brt(2026, 12, 9, 14), closer: 'Thaina Freitas', link: 'https://meet.example/abc', reservaId: 'r-123' }))
      .toBe('Agendou a R1 pela página da VSL para 09/12 às 14:00 com Thaina Freitas. Link: https://meet.example/abc. ID do agendamento: r-123. Confirmar com o lead.')
  })

  it('sem data, sem link e sem ID', () => {
    expect(notaDoAgendamento({ reuniao: null, closer: 'Thaina Freitas', link: null, reservaId: null }))
      .toBe('Agendou a R1 pela página da VSL com Thaina Freitas (a página não mandou a data). Confirmar a data com o lead.')
  })
})
