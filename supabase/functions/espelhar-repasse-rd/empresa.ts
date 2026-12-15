// Parte pura do espelho das empresas de repasse (roda no Deno e no vitest).

export interface RdOrganizacao {
  _id: string
  name: string
  created_at?: string | null
  updated_at?: string | null
  user?: { name?: string | null } | null
  custom_fields?: unknown
  [k: string]: unknown
}

type Tipo = 'texto' | 'numero' | 'data'

// id do campo de empresa no RD → coluna em repasse_unidade (GET /custom_fields?for=organization, 15/12/2026).
// Contato principal, telefone e e-mail ficam só no payload: não vão para as colunas.
export const CAMPOS_EMPRESA: Record<string, { coluna: string; tipo: Tipo }> = {
  '6b202211805d3d00257ec385': { coluna: 'status', tipo: 'texto' },
  '6b2021f05bdaed001f0df908': { coluna: 'data_entrada', tipo: 'data' },
  '6a45689538391e0020ecd13c': { coluna: 'data_inauguracao', tipo: 'data' },
  '6a452afaccf47800285f3e00': { coluna: 'tipologia', tipo: 'texto' },
  '6a452bfa2d03ff0020d9a6a1': { coluna: 'valuation', tipo: 'numero' },
  '6a456883034bae001d955524': { coluna: 'capex', tipo: 'numero' },
  '6a4568a61553260023fbdbbf': { coluna: 'passivo', tipo: 'numero' },
  '6a4568b298e8b8001d5145c1': { coluna: 'recebiveis', tipo: 'numero' },
  '6a4568c0046c4a0024a3c6dc': { coluna: 'custo_fixo', tipo: 'numero' },
  '6a4568d7c0d881001dd92696': { coluna: 'custo_variavel', tipo: 'numero' },
  '6a4568ebca99ef00245738c4': { coluna: 'lucro_mensal', tipo: 'numero' },
  '6ac01d6644cd8c0025bf4ce0': { coluna: 'pct_repasse', tipo: 'texto' },
  '6ac01ddd5c55700029594684': { coluna: 'trafego_pago', tipo: 'texto' },
  '6b2021d2607dcb00217df2f9': { coluna: 'nome_pasta', tipo: 'texto' },
  '6b2021e21baa59002347c779': { coluna: 'link_sistema', tipo: 'texto' },
}

const RE_REPASSE = /^\s*repasse\b/i

export function ehRepasse(nome: string): boolean {
  return RE_REPASSE.test(nome ?? '')
}

export function lerNomeEmpresa(nome: string): { prefixo: string; unidade: string; uf: string | null } | null {
  const limpo = (nome ?? '').replace(/\s+/g, ' ').trim()
  const m = /^repasse (\S+)\s*-\s*(.*)$/i.exec(limpo)
  if (!m) return null
  const prefixo = m[1].toUpperCase()
  const resto = m[2].trim()
  const comUf = /^(.*?)\s*[/-]\s*([A-Za-z]{2})$/.exec(resto)
  if (comUf && comUf[1].trim()) return { prefixo, unidade: comUf[1].trim(), uf: comUf[2].toUpperCase() }
  return { prefixo, unidade: resto, uf: null }
}

function texto(v: unknown): string | null {
  if (v === null || v === undefined) return null
  const s = String(v).trim()
  return s === '' ? null : s
}

function numero(v: unknown): number | null {
  if (typeof v === 'number') return Number.isFinite(v) && v >= 0 ? Math.round(v) : null
  const s = texto(v)?.replace(/\s/g, '').replace(/^R\$/i, '')
  if (!s) return null
  const normal = /^\d{1,3}(\.\d{3})+(,\d+)?$/.test(s) ? s.replace(/\./g, '').replace(',', '.') : s.replace(',', '.')
  if (!/^\d+(\.\d+)?$/.test(normal)) return null
  return Math.round(Number(normal))
}

function data(v: unknown): string | null {
  const m = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(texto(v) ?? '')
  if (!m) return null
  const [, d, mes, a] = m
  const dt = new Date(Date.UTC(Number(a), Number(mes) - 1, Number(d)))
  if (dt.getUTCFullYear() !== Number(a) || dt.getUTCMonth() !== Number(mes) - 1 || dt.getUTCDate() !== Number(d)) return null
  return `${a}-${mes}-${d}`
}

export function extrairCampos(customFields: unknown): Record<string, string | number | null> {
  const saida: Record<string, string | number | null> = {}
  for (const { coluna } of Object.values(CAMPOS_EMPRESA)) saida[coluna] = null
  if (!Array.isArray(customFields)) return saida
  for (const c of customFields) {
    if (!c || typeof c !== 'object') continue
    const item = c as { custom_field_id?: unknown; custom_field?: { id?: unknown }; value?: unknown }
    const id = String(item.custom_field_id ?? item.custom_field?.id ?? '')
    const def = CAMPOS_EMPRESA[id]
    if (!def) continue
    saida[def.coluna] = def.tipo === 'numero' ? numero(item.value) : def.tipo === 'data' ? data(item.value) : texto(item.value)
  }
  return saida
}

export interface EmpresaAplicar {
  id_empresa: string
  nome: string
  prefixo: string | null
  unidade: string | null
  uf: string | null
  eh_teste: boolean
  responsavel: string | null
  criado_em_rd: string | null
  atualizado_em_rd: string | null
  payload: RdOrganizacao
  [coluna: string]: unknown
}

export function montarEmpresa(org: RdOrganizacao): EmpresaAplicar {
  const nome = (org.name ?? '').trim()
  const lido = lerNomeEmpresa(nome)
  return {
    ...extrairCampos(org.custom_fields),
    id_empresa: org._id,
    nome,
    prefixo: lido?.prefixo ?? null,
    unidade: lido?.unidade ?? null,
    uf: lido?.uf ?? null,
    eh_teste: /teste/i.test(nome),
    responsavel: texto(org.user?.name),
    criado_em_rd: texto(org.created_at),
    atualizado_em_rd: texto(org.updated_at),
    payload: org,
  }
}

// O token do RD vai na query string, e o Deno põe a URL inteira em erro de rede.
export function semToken(texto: string, token: string): string {
  let t = texto
  if (token) t = t.split(token).join('[token]')
  return t.replace(/token=[^&\s)]+/g, 'token=[token]')
}
