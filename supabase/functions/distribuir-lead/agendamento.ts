/**
 * Agendamento direto (página da VSL do Odonto Legacy): tarefas de confirmação e
 * anotação do negócio. Puro, sem rede. Horários em Brasília (UTC-3, sem horário
 * de verão), como `prazoBrt` em rd.ts.
 *
 * Regras (spec 2026-12-07, seção 4.3):
 * - Ligação de confirmação 1 h depois do agendamento, dentro do expediente; fora
 *   dele, às 9h do próximo dia útil. Se isso cair na hora da reunião ou depois,
 *   o prazo é imediato.
 * - WhatsApp de lembrete na véspera às 18h e 2 h antes da reunião (saem mesmo
 *   fora do expediente: são lembretes ao lead).
 * - Reunião a menos de 3 h do agendamento: só a ligação, prazo imediato.
 * - Lembrete que já passou na hora de criar não entra. Sem data da R1: só a ligação.
 */

export type TarefaAgendada = { assunto: string; tipo: 'call' | 'whatsapp'; quando: Date }

/** Expediente da SDR em Brasília: seg–sex, das 9h às 18h (18h já é fora). */
export const EXPEDIENTE = { inicio: 9, fim: 18, dias: [1, 2, 3, 4, 5] }

const HORA = 3_600_000
const FUSO = -3 * HORA

/** Campos de calendário em Brasília. */
function emBrt(d: Date): { ano: number; mes: number; dia: number; hora: number; minuto: number; semana: number } {
  const x = new Date(d.getTime() + FUSO)
  return { ano: x.getUTCFullYear(), mes: x.getUTCMonth(), dia: x.getUTCDate(), hora: x.getUTCHours(), minuto: x.getUTCMinutes(), semana: x.getUTCDay() }
}

/** Instante de `hora`:00 em Brasília no dia de calendário de `d` deslocado `deltaDias`. */
function naHoraBrt(d: Date, hora: number, deltaDias = 0): Date {
  const b = emBrt(d)
  return new Date(Date.UTC(b.ano, b.mes, b.dia + deltaDias, hora) - FUSO)
}

function proximoExpediente(t: Date): Date {
  const b = emBrt(t)
  const util = EXPEDIENTE.dias.includes(b.semana)
  if (util && b.hora >= EXPEDIENTE.inicio && b.hora < EXPEDIENTE.fim) return t
  if (util && b.hora < EXPEDIENTE.inicio) return naHoraBrt(t, EXPEDIENTE.inicio)
  for (let n = 1; n <= 7; n++) {
    const dia = naHoraBrt(t, EXPEDIENTE.inicio, n)
    if (EXPEDIENTE.dias.includes(emBrt(dia).semana)) return dia
  }
  return t
}

const dois = (n: number) => String(n).padStart(2, '0')
const dataBrt = (d: Date) => { const b = emBrt(d); return `${dois(b.dia)}/${dois(b.mes + 1)}` }
const horaBrt = (d: Date) => { const b = emBrt(d); return `${dois(b.hora)}:${dois(b.minuto)}` }
/** Dia em Brasília no formato dos campos de data do RD (dd/mm/aaaa). */
export function diaBrt(d: Date): string { const b = emBrt(d); return `${dois(b.dia)}/${dois(b.mes + 1)}/${b.ano}` }
/** "10/12/2026 14:00" em Brasília (campo de texto "Data e hora da R1" do CRM). */
export function dataHoraBrt(d: Date): string { return `${diaBrt(d)} ${horaBrt(d)}` }
/** "10/12 às 14:00" em Brasília. */
export function dataHoraCurta(d: Date): string { return `${dataBrt(d)} às ${horaBrt(d)}` }

export function tarefasDeConfirmacao(agendadoEm: Date, reuniao: Date | null): TarefaAgendada[] {
  const quando = reuniao ? `de ${dataBrt(reuniao)} às ${horaBrt(reuniao)}` : ''
  const assuntoLigacao = reuniao
    ? `Ligar para confirmar a R1 ${quando} (agendada pela página)`
    : 'Ligar para confirmar a R1 agendada pela página (a página não mandou a data)'

  if (reuniao && reuniao.getTime() - agendadoEm.getTime() < 3 * HORA) {
    return [{ assunto: assuntoLigacao, tipo: 'call', quando: agendadoEm }]
  }

  let ligacao = proximoExpediente(new Date(agendadoEm.getTime() + HORA))
  if (reuniao && ligacao.getTime() >= reuniao.getTime()) ligacao = agendadoEm
  const tarefas: TarefaAgendada[] = [{ assunto: assuntoLigacao, tipo: 'call', quando: ligacao }]
  if (!reuniao) return tarefas

  const lembretes: TarefaAgendada[] = [
    { assunto: `WhatsApp: lembrar o lead da R1 de amanhã, ${dataBrt(reuniao)} às ${horaBrt(reuniao)}`, tipo: 'whatsapp', quando: naHoraBrt(reuniao, 18, -1) },
    { assunto: `WhatsApp: lembrar o lead da R1 de hoje às ${horaBrt(reuniao)}`, tipo: 'whatsapp', quando: new Date(reuniao.getTime() - 2 * HORA) },
  ]
  return tarefas.concat(lembretes.filter(t => t.quando.getTime() > agendadoEm.getTime()))
}

const ISO = /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2})(?:\.\d+)?)?(Z|[+-]\d{2}:?\d{2})?$/

/** Data e hora da R1 vinda da conversão. ISO com fuso; sem fuso = Brasília. Outro formato → null. */
export function lerDataDaR1(valor: unknown): Date | null {
  if (typeof valor !== 'string') return null
  const m = ISO.exec(valor.trim())
  if (!m) return null
  const [, a, mo, d, h, mi, s, fuso] = m
  const [ano, mes, dia, hora, minuto, seg] = [a, mo, d, h, mi, s ?? '0'].map(Number)
  if (mes < 1 || mes > 12 || dia < 1 || dia > 31 || hora > 23 || minuto > 59 || seg > 59) return null
  let deslocamento = FUSO
  if (fuso === 'Z') deslocamento = 0
  else if (fuso) {
    const sinal = fuso.startsWith('-') ? -1 : 1
    const [fh, fm] = [fuso.slice(1, 3), fuso.slice(-2)].map(Number)
    deslocamento = sinal * (fh * HORA + fm * 60_000)
  }
  const utc = Date.UTC(ano, mes - 1, dia, hora, minuto, seg) - deslocamento
  const conferir = new Date(utc + deslocamento)
  if (conferir.getUTCDate() !== dia || conferir.getUTCMonth() !== mes - 1) return null
  return new Date(utc)
}

export function notaDoAgendamento(a: { reuniao: Date | null; closer: string; link: string | null; reservaId: string | null }): string {
  if (!a.reuniao) {
    return `Agendou a R1 pela página da VSL com ${a.closer} (a página não mandou a data). Confirmar a data com o lead.`
  }
  const partes = [`Agendou a R1 pela página da VSL para ${dataBrt(a.reuniao)} às ${horaBrt(a.reuniao)} com ${a.closer}.`]
  if (a.link) partes.push(`Link: ${a.link}.`)
  if (a.reservaId) partes.push(`ID do agendamento: ${a.reservaId}.`)
  partes.push('Confirmar com o lead.')
  return partes.join(' ')
}
