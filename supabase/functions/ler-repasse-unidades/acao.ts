// Parte pura de ler-repasse-unidades (roda no Deno e no vitest).

export type AcaoRepasse = 'unidades' | 'negocios' | 'historico_unidade' | 'historico_negocio'

// Chave de permissão (Usuários & Acessos) que libera cada ação: o histórico segue a sub-aba onde aparece.
export const PERMISSAO_DA_ACAO: Record<AcaoRepasse, string> = {
  unidades: 'aba.repasse-unidades',
  negocios: 'aba.repasse-unidades-negociacoes',
  historico_unidade: 'aba.repasse-unidades',
  historico_negocio: 'aba.repasse-unidades-negociacoes',
}

const PRECISA_ID: ReadonlySet<AcaoRepasse> = new Set(['historico_unidade', 'historico_negocio'])
const ID_RD = /^[0-9a-f]{24}$/

/** Ação + id (empresa ou negócio do RD) para as ações de histórico; qualquer outra coisa = null. */
export function lerPedido(body: unknown): { acao: AcaoRepasse; id: string | null } | null {
  if (!body || typeof body !== 'object') return null
  const { acao, id } = body as { acao?: unknown; id?: unknown }
  if (typeof acao !== 'string' || !Object.hasOwn(PERMISSAO_DA_ACAO, acao)) return null
  const a = acao as AcaoRepasse
  if (!PRECISA_ID.has(a)) return { acao: a, id: null }
  return typeof id === 'string' && ID_RD.test(id) ? { acao: a, id } : null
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
