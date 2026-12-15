import { useCallback, useEffect, useRef, useState } from 'react'
import { useAuth } from '@/hooks/useAuth'
import { supabase } from '@/lib/supabase' // sessão vive no Supabase de Marketing
import { carregarComCache, lerCache } from '@/lib/cacheConsulta'
import { ErroSemAcesso, carregarRepasse, type AcaoRepasse } from '@/lib/repasseUnidadesApi'
import type { NegocioRepasse, UnidadeRepasse } from '@/lib/repasseUnidades'

interface Resultado<T> {
  linhas: T[]
  sincronizadoEm: string | null
  loading: boolean
  erro: string | null
  semAcesso: boolean
}

type Valor = { linhas: unknown[]; sincronizadoEm: string | null }

/** Revalida em segundo plano se o que está no cache tem mais de 1 min. */
const VALIDADE_MS = 60_000

/**
 * Lê a aba Repasse pela Edge Function (nunca pela chave anon). O cache é por
 * usuário: login de outra pessoa nunca reaproveita o que a anterior baixou, e
 * resposta que chega depois de trocar de usuário é descartada.
 */
function useRepasse<T>(acao: AcaoRepasse): Resultado<T> {
  const { session } = useAuth()
  const userId = session?.user?.id ?? null
  const chave = userId ? `repasse:${acao}:${userId}` : null
  const chaveAtiva = useRef(chave)
  chaveAtiva.current = chave

  const doCache = chave ? lerCache<Valor>(chave) : undefined
  const [estado, setEstado] = useState<{ chave: string | null; valor: Valor | null; erro: string | null; semAcesso: boolean; loading: boolean }>(
    () => ({ chave, valor: doCache?.valor ?? null, erro: null, semAcesso: false, loading: !doCache }),
  )

  const carregar = useCallback(async (forcar: boolean) => {
    if (!chave) return
    const atual = lerCache<Valor>(chave)
    if (atual && !forcar && Date.now() - atual.atualizadoEm < VALIDADE_MS) {
      setEstado({ chave, valor: atual.valor, erro: null, semAcesso: false, loading: false })
      return
    }
    try {
      const valor = await carregarComCache<Valor>(chave, async () => {
        const { data } = await supabase.auth.getSession()
        const token = data.session?.access_token
        if (!token) throw new Error('sem sessão ativa')
        return carregarRepasse(acao, token)
      })
      if (chaveAtiva.current !== chave) return
      setEstado({ chave, valor, erro: null, semAcesso: false, loading: false })
    } catch (e) {
      if (chaveAtiva.current !== chave) return
      setEstado(prev => ({
        chave, valor: prev.chave === chave ? prev.valor : null,
        erro: e instanceof ErroSemAcesso ? null : (e instanceof Error ? e.message : String(e)),
        semAcesso: e instanceof ErroSemAcesso, loading: false,
      }))
    }
  }, [acao, chave])

  useEffect(() => {
    void carregar(false)
    const onRefresh = () => void carregar(true)
    window.addEventListener('dashboard:refresh', onRefresh)
    return () => window.removeEventListener('dashboard:refresh', onRefresh)
  }, [carregar])

  const meu = estado.chave === chave
  return {
    linhas: (meu ? estado.valor?.linhas ?? [] : []) as T[],
    sincronizadoEm: meu ? estado.valor?.sincronizadoEm ?? null : null,
    loading: !meu || estado.loading,
    erro: meu ? estado.erro : null,
    semAcesso: meu && estado.semAcesso,
  }
}

export function useRepasseUnidades(): Resultado<UnidadeRepasse> {
  return useRepasse<UnidadeRepasse>('unidades')
}

export function useRepasseNegocios(): Resultado<NegocioRepasse> {
  return useRepasse<NegocioRepasse>('negocios')
}

/**
 * Histórico de UMA unidade ou negócio, buscado quando a gaveta abre. Sem cache
 * (é pequeno e precisa estar fresco). O token vem da sessão deste render, e a
 * resposta de um id anterior (troca rápida de linha, logout) é descartada.
 */
export function useRepasseHistorico<T>(acao: 'historico_unidade' | 'historico_negocio', id: string | null) {
  const { session } = useAuth()
  const token = session?.access_token ?? null
  const [estado, setEstado] = useState<{ chave: string | null; linhas: T[]; erro: string | null; semAcesso: boolean }>(
    { chave: null, linhas: [], erro: null, semAcesso: false },
  )
  const chave = id && token ? `${acao}:${id}:${session?.user?.id ?? ''}` : null

  useEffect(() => {
    if (!chave || !id || !token) return
    let valido = true
    carregarRepasse(acao, token, fetch, id)
      .then(r => { if (valido) setEstado({ chave, linhas: r.linhas as T[], erro: null, semAcesso: false }) })
      .catch(e => {
        if (!valido) return
        setEstado({
          chave, linhas: [], semAcesso: e instanceof ErroSemAcesso,
          erro: e instanceof ErroSemAcesso ? null : (e instanceof Error ? e.message : String(e)),
        })
      })
    return () => { valido = false }
  }, [acao, chave, id, token])

  const meu = estado.chave === chave && chave !== null
  return {
    linhas: meu ? estado.linhas : [],
    loading: !!chave && !meu,
    erro: meu ? estado.erro : null,
    semAcesso: meu && estado.semAcesso,
  }
}
