import type { FunnelRow } from '@/lib/funnelTypes'
import type { FunnelEventRow } from '@/lib/metrics'

/**
 * Crédito do SDR no autoagendamento (Junior, 07/12/2026).
 *
 * Quando o lead agenda sozinho (Origem do Agendamento = "Autoagendamento (página)",
 * "Bot WhatsApp" ou "Consultor IA") a partir de 01/12/2026, o SDR perde o crédito
 * de tudo que acontece daquele instante em diante no ciclo (SQL, Diagnóstico, SAL,
 * venda...). O que veio antes (ex.: o MQL de um lead que a SDR já trabalhava)
 * continua dele. O instante vem do banco (`vw_ciclo_autoagendamento`).
 */

/** SDR que leva o crédito de algo que aconteceu em `quando`; null = ninguém (autoagendamento). */
export function sdrCreditado(
  row: Pick<FunnelRow, 'nome_sdr' | 'sdr_sem_credito_desde'>,
  quando: string | null | undefined,
): string | null {
  const corte = row.sdr_sem_credito_desde
  if (!corte || !quando) return row.nome_sdr
  const t = Date.parse(quando)
  const c = Date.parse(corte)
  if (Number.isNaN(t) || Number.isNaN(c)) return row.nome_sdr
  return t >= c ? null : row.nome_sdr
}

/** O evento credita o SDR? Só `credita_sdr === false` tira. */
export function eventoCreditaSdr(e: Pick<FunnelEventRow, 'credita_sdr'>): boolean {
  return e.credita_sdr !== false
}
