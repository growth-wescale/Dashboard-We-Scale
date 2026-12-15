// supabase/functions/ler-repasse-unidades/index.ts
//
// Única porta de leitura dos dados de repasse de unidades (valuation, passivo,
// recebíveis… do franqueado). As views vw_repasse_* não aceitam a chave anon:
// esta função confere a sessão do Supabase de Marketing (onde vive o login) e a
// permissão da sub-aba pedida (tem_permissao), e só então lê com service_role.
// Mesmo molde de gravar-meta. verify_jwt desligado: o token é do Marketing.
import { createClient } from 'jsr:@supabase/supabase-js@2'
import { lerAcao, PERMISSAO_DA_ACAO, semLimiteDeMarca } from './acao.ts'

const corsHeaders = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
}

function respond(body: unknown, status: number) {
  return new Response(JSON.stringify(body), { status, headers: { ...corsHeaders, 'Content-Type': 'application/json' } })
}

const ORDEM = {
  unidades: { view: 'vw_repasse_unidades', colunas: ['unidade', 'id_empresa'] },
  negocios: { view: 'vw_repasse_negocios', colunas: ['criado_em', 'id_deal'] },
} as const

async function podeVer(admin: ReturnType<typeof createClient>, token: string, chave: string): Promise<'ok' | 'sessao' | 'permissao'> {
  const { data: marketingUrl } = await admin.rpc('get_secret', { secret_name: 'marketing_supabase_url' })
  const { data: marketingAnonKey } = await admin.rpc('get_secret', { secret_name: 'marketing_supabase_anon_key' })
  if (!marketingUrl || !marketingAnonKey) return 'sessao'

  const user = await fetch(`${marketingUrl}/auth/v1/user`, {
    headers: { Authorization: `Bearer ${token}`, apikey: marketingAnonKey as string },
  })
  if (!user.ok) return 'sessao'

  // Qualquer falha na consulta = sem permissão.
  const perm = await fetch(`${marketingUrl}/rest/v1/rpc/tem_permissao`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, apikey: marketingAnonKey as string, 'Content-Type': 'application/json' },
    body: JSON.stringify({ chave }),
  })
  if (!perm.ok || (await perm.json().catch(() => false)) !== true) return 'permissao'

  // Pessoa limitada a marcas não vê o repasse, mesmo com a chave marcada no papel.
  const minhas = await fetch(`${marketingUrl}/rest/v1/rpc/minhas_permissoes`, {
    method: 'POST',
    headers: { Authorization: `Bearer ${token}`, apikey: marketingAnonKey as string, 'Content-Type': 'application/json' },
    body: '{}',
  })
  return minhas.ok && semLimiteDeMarca(await minhas.json().catch(() => null)) ? 'ok' : 'permissao'
}

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') return new Response('ok', { headers: corsHeaders })
  if (req.method !== 'POST') return respond({ error: 'method not allowed' }, 405)

  const token = (req.headers.get('Authorization') ?? '').replace('Bearer ', '').trim()
  if (!token) return respond({ error: 'sem sessão' }, 401)

  const acao = lerAcao(await req.json().catch(() => null))
  if (!acao) return respond({ error: 'ação inválida' }, 400)

  const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!)
  const acesso = await podeVer(admin, token, PERMISSAO_DA_ACAO[acao])
  if (acesso === 'sessao') return respond({ error: 'sessão inválida' }, 401)
  if (acesso === 'permissao') return respond({ error: 'Seu acesso não libera esta tela.' }, 403)

  const { view, colunas } = ORDEM[acao]
  let q = admin.from(view).select('*')
  for (const c of colunas) q = q.order(c, { ascending: c !== 'criado_em', nullsFirst: false })
  const [{ data, error }, ult] = await Promise.all([
    q.limit(5000),
    admin.from('sync_execucao').select('iniciado_em')
      .eq('job', 'espelho_repasse_rd').in('status', ['success', 'partial'])
      .order('iniciado_em', { ascending: false }).limit(1).maybeSingle(),
  ])
  if (error) return respond({ error: `leitura: ${error.message}` }, 500)
  return respond({ linhas: data ?? [], sincronizado_em: ult.data?.iniciado_em ?? null }, 200)
})
