import { useMemo } from 'react'
import { baseVendas } from '@/lib/aoVivo/basesVendas'
import { mapaEtapaAtual } from '@/lib/etapaAtual'
import { useBaseAoVivo } from './useBaseAoVivo'

/**
 * id do negócio → etapa em que ele está hoje no RD, a partir da base ao vivo
 * de `vw_funil_vendas` (a mesma que as abas de Vendas já carregam; não faz
 * consulta nova). Usado pela coluna "Etapa atual" dos pop-ups de deal.
 */
export function useEtapaAtualPorDeal(): Map<string, string> {
  const { linhas } = useBaseAoVivo(baseVendas)
  return useMemo(() => mapaEtapaAtual(linhas), [linhas])
}
