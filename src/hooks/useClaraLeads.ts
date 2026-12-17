import { useCallback, useEffect, useRef, useState } from 'react'
import { supabaseVendas } from '@/lib/supabaseVendas'
import { carregarComCache, lerCache } from '@/lib/cacheConsulta'
import type { ClaraLeadRow } from '@/lib/relatorioClara/leads'

/**
 * Lê `vw_clara_lead` (Supabase de Expansão) pela RPC `clara_leads_json`: uma linha
 * por negócio com disparo de cadência, dizendo quem abriu a conversa no WhatsApp
 * (Clara, bot ou ninguém), se o lead já tinha negócio e as tarefas da Clara.
 *
 * Vem num JSON só (~4 mil linhas, ~1 MB): a view custa ~0,65 s e paginar de 1.000 em
 * 1.000 recalcularia a view em cada página (ver docs/sql/2026-12-17-vw-clara-lead.sql).
 */

const CHAVE = 'vw_clara_lead'
const IDADE_REVALIDAR_MS = 60_000

async function fetchAll(): Promise<ClaraLeadRow[]> {
  const { data, error } = await supabaseVendas.rpc('clara_leads_json')
  if (error) throw new Error(error.message)
  return (Array.isArray(data) ? data : []) as ClaraLeadRow[]
}

export function useClaraLeads(): { data: ClaraLeadRow[]; loading: boolean; error: string | null } {
  const [data, setData] = useState<ClaraLeadRow[]>(() => lerCache<ClaraLeadRow[]>(CHAVE)?.valor ?? [])
  const [loading, setLoading] = useState(() => !lerCache(CHAVE))
  const [error, setError] = useState<string | null>(null)
  const montado = useRef(true)

  const load = useCallback(async (showLoading: boolean) => {
    if (showLoading) setLoading(true)
    try {
      const rows = await carregarComCache(CHAVE, fetchAll)
      if (!montado.current) return
      setData(rows)
      setError(null)
    } catch (e) {
      if (!montado.current) return
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      if (montado.current) setLoading(false)
    }
  }, [])

  useEffect(() => {
    montado.current = true
    const emCache = lerCache<ClaraLeadRow[]>(CHAVE)
    if (!emCache) void load(true)
    else if (Date.now() - emCache.atualizadoEm > IDADE_REVALIDAR_MS) void load(false)

    const onRefresh = () => void load(false)
    window.addEventListener('dashboard:refresh', onRefresh)
    const timer = setInterval(() => void load(false), 300_000)
    return () => {
      montado.current = false
      clearInterval(timer)
      window.removeEventListener('dashboard:refresh', onRefresh)
    }
  }, [load])

  return { data, loading, error }
}
