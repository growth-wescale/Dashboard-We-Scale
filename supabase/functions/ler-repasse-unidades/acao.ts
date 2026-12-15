// Parte pura de ler-repasse-unidades (roda no Deno e no vitest).

export type AcaoRepasse = 'unidades' | 'negocios'

// Chave de permissão (Usuários & Acessos) que libera cada sub-aba da aba Repasse.
export const PERMISSAO_DA_ACAO: Record<AcaoRepasse, string> = {
  unidades: 'aba.repasse-unidades',
  negocios: 'aba.repasse-unidades-negociacoes',
}

export function lerAcao(body: unknown): AcaoRepasse | null {
  if (!body || typeof body !== 'object') return null
  const acao = (body as { acao?: unknown }).acao
  return acao === 'unidades' || acao === 'negocios' ? acao : null
}
