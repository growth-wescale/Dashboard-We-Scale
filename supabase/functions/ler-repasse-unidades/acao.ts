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

/**
 * Resposta de minhas_permissoes() (Marketing). Quem é limitado a marcas não vê o
 * repasse: a tela mostra todas as unidades juntas, como as outras telas sem filtro
 * de marca (permissoes.ts). tem_permissao não olha marcas, por isso a checagem aqui.
 */
export function semLimiteDeMarca(minhas: unknown): boolean {
  if (!minhas || typeof minhas !== 'object') return false
  const m = minhas as { marcas?: unknown; marca?: unknown }
  if (Array.isArray(m.marcas) && m.marcas.length > 0) return false
  if (m.marcas !== undefined && m.marcas !== null && !Array.isArray(m.marcas)) return false
  if (typeof m.marca === 'string' && m.marca !== '' && !Array.isArray(m.marcas)) return false
  return true
}
