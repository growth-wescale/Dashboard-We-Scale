/**
 * Chamada à Edge Function `ler-repasse-unidades` (Supabase de Expansão). Os dados
 * do repasse não ficam legíveis pela chave anon: a função confere o login do
 * Marketing e a permissão da sub-aba antes de devolver as linhas.
 */
export type AcaoRepasse = 'unidades' | 'negocios' | 'historico_unidade' | 'historico_negocio'

export const LER_REPASSE_URL = `${import.meta.env.VITE_SUPABASE_VENDAS_URL}/functions/v1/ler-repasse-unidades`

export class ErroSemAcesso extends Error {
  constructor(msg = 'Seu acesso não libera esta tela.') { super(msg); this.name = 'ErroSemAcesso' }
}

export async function carregarRepasse(
  acao: AcaoRepasse, token: string, fetchFn: typeof fetch = fetch, id?: string,
): Promise<{ linhas: unknown[]; sincronizadoEm: string | null }> {
  const resp = await fetchFn(LER_REPASSE_URL, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
    body: JSON.stringify(id ? { acao, id } : { acao }),
  })
  const json = await resp.json().catch(() => null) as { linhas?: unknown[]; sincronizado_em?: string | null; error?: string } | null
  if (resp.status === 403) throw new ErroSemAcesso(json?.error)
  if (!resp.ok) throw new Error(json?.error ?? `HTTP ${resp.status}`)
  return { linhas: json?.linhas ?? [], sincronizadoEm: json?.sincronizado_em ?? null }
}
