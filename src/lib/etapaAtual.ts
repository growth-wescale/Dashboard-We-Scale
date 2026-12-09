import type { FunnelRow } from '@/lib/funnelTypes'

/**
 * Etapa em que o negócio está AGORA no RD, para a coluna "Etapa atual" dos
 * pop-ups de deal (ao lado de "Funil", que já é o funil atual: `nome_funil`
 * vem do `deal_snapshot` em todo ciclo).
 *
 * `etapa_funil` só é a etapa atual na linha do ciclo em vigor. Numa linha de
 * ciclo antigo (negócio perdido e retomado) ela guarda a etapa daquele ciclo
 * — medido em 09/12/2026: 102 de 162 linhas de ciclo antigo diferem do RD.
 * Por isso a etapa atual sai da linha `eh_ciclo_atual` do mesmo negócio.
 */
export function mapaEtapaAtual(
  linhas: readonly Pick<FunnelRow, 'id_lead' | 'eh_ciclo_atual' | 'etapa_funil'>[],
): Map<string, string> {
  const mapa = new Map<string, string>()
  for (const r of linhas) {
    if (r.eh_ciclo_atual && r.etapa_funil) mapa.set(r.id_lead, r.etapa_funil)
  }
  return mapa
}

/** Nome da etapa atual (como está no RD) ou null quando não se sabe. */
export function etapaAtualDoDeal(
  row: Pick<FunnelRow, 'id_lead' | 'eh_ciclo_atual' | 'etapa_funil'>,
  mapa: ReadonlyMap<string, string>,
): string | null {
  if (row.eh_ciclo_atual) return row.etapa_funil ?? mapa.get(row.id_lead) ?? null
  return mapa.get(row.id_lead) ?? null
}
