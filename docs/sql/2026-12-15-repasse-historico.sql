-- docs/sql/2026-12-15-repasse-historico.sql
--
-- Aba Repasse: histórico de TODAS as mudanças das empresas (unidades) e do vínculo
-- negócio → empresa. Complementa docs/sql/2026-12-15-repasse-unidades.sql.
-- Aplicado no Supabase de Expansão em 15/12/2026 (migration repasse_historico).
--
-- Por que existe: os negócios do funil Repasse já têm o histórico completo em
-- deal_eventos (mesmo event sourcing de Vendas: etapa, perda, ganho, retomada, troca de
-- responsável, funil, marca). As EMPRESAS não: o RD não tem histórico de empresa na API,
-- então a única forma é comparar cada leitura (15 min) com a anterior e gravar o que mudou.
-- O que mudou antes de 15/12/2026 não tem como ser recuperado.
--
-- Precisão: a mudança aconteceu entre mudou_depois_de (última leitura que viu o valor
-- antigo) e mudou_ate (leitura que viu o novo). O RD não diz quem mudou.

-- ─── 1. Tabelas ───────────────────────────────────────────────────────────────

create table if not exists public.repasse_unidade_mudanca (
  id               bigint generated always as identity primary key,
  id_empresa       text not null,
  campo            text not null,         -- coluna de repasse_unidade, ou 'empresa' (criada / removida / voltou)
  valor_anterior   text,
  valor_novo       text,
  mudou_depois_de  timestamptz,           -- última leitura com o valor antigo; nulo = empresa nova
  mudou_ate        timestamptz not null,  -- leitura que viu o valor novo
  atualizado_em_rd timestamptz            -- updated_at da empresa no RD nessa leitura
);
create index if not exists repasse_unidade_mudanca_empresa_idx
  on public.repasse_unidade_mudanca (id_empresa, mudou_ate desc, id desc);
comment on table public.repasse_unidade_mudanca is
  'Toda mudança de campo das empresas de repasse vista pela sincronização (a cada 15 min), desde 15/12/2026. Contato principal, telefone e e-mail não são rastreados (dado pessoal).';

create table if not exists public.repasse_unidade_negocio_mudanca (
  id                bigint generated always as identity primary key,
  id_deal           text not null,
  tipo              text not null check (tipo in ('novo', 'trocou_empresa', 'removido', 'voltou')),
  empresa_anterior  text,
  empresa_nova      text,
  mudou_depois_de   timestamptz,
  mudou_ate         timestamptz not null
);
create index if not exists repasse_unidade_negocio_mudanca_deal_idx
  on public.repasse_unidade_negocio_mudanca (id_deal, mudou_ate desc, id desc);
comment on table public.repasse_unidade_negocio_mudanca is
  'Mudanças do vínculo negócio do funil Repasse → empresa (unidade), desde 15/12/2026. O resto da vida do negócio está em deal_eventos.';

alter table public.repasse_unidade_mudanca enable row level security;
alter table public.repasse_unidade_negocio_mudanca enable row level security;
revoke all on public.repasse_unidade_mudanca, public.repasse_unidade_negocio_mudanca from public, anon, authenticated;
grant all on public.repasse_unidade_mudanca, public.repasse_unidade_negocio_mudanca to service_role;

-- ─── 2. Gravação: as duas funções passam a registrar cada diferença ──────────

create or replace function public.repasse_unidade_aplicar(p_empresas jsonb, p_leitura_completa boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_agora timestamptz := now();
  v_ins int; v_mud int; v_rem int := 0; v_tot int; v_campos int;
  -- campos rastreados (tudo que vai para coluna, menos datas de controle e payload)
  c_campos constant text[] := array['nome', 'prefixo', 'unidade', 'uf', 'eh_teste', 'status',
    'data_entrada', 'data_inauguracao', 'tipologia', 'valuation', 'capex', 'passivo', 'recebiveis',
    'custo_fixo', 'custo_variavel', 'lucro_mensal', 'pct_repasse', 'trafego_pago', 'nome_pasta',
    'link_sistema', 'responsavel'];
begin
  create temp table if not exists _repasse_e (like public.repasse_unidade) on commit drop;
  truncate _repasse_e;
  insert into _repasse_e (id_empresa, nome, prefixo, unidade, uf, eh_teste, status, data_entrada,
                          data_inauguracao, tipologia, valuation, capex, passivo, recebiveis,
                          custo_fixo, custo_variavel, lucro_mensal, pct_repasse, trafego_pago,
                          nome_pasta, link_sistema, responsavel, criado_em_rd, atualizado_em_rd,
                          payload, sincronizado_em)
  select x.id_empresa, x.nome, upper(x.prefixo), x.unidade, x.uf, coalesce(x.eh_teste, false),
         nullif(btrim(x.status), ''), x.data_entrada, x.data_inauguracao, x.tipologia, x.valuation,
         x.capex, x.passivo, x.recebiveis, x.custo_fixo, x.custo_variavel, x.lucro_mensal,
         x.pct_repasse, x.trafego_pago, x.nome_pasta, x.link_sistema, x.responsavel,
         x.criado_em_rd, x.atualizado_em_rd, coalesce(x.payload, '{}'::jsonb), v_agora
  from jsonb_to_recordset(coalesce(p_empresas, '[]'::jsonb)) as x(
    id_empresa text, nome text, prefixo text, unidade text, uf text, eh_teste boolean, status text,
    data_entrada date, data_inauguracao date, tipologia text, valuation bigint, capex bigint,
    passivo bigint, recebiveis bigint, custo_fixo bigint, custo_variavel bigint, lucro_mensal bigint,
    pct_repasse text, trafego_pago text, nome_pasta text, link_sistema text, responsavel text,
    criado_em_rd timestamptz, atualizado_em_rd timestamptz, payload jsonb)
  where x.id_empresa is not null and x.nome is not null;

  select count(*) into v_tot from _repasse_e;

  -- Histórico do Status: empresa nova = ponto de partida; existente com Status diferente = mudança.
  select count(*) filter (where u.id_empresa is null),
         count(*) filter (where u.id_empresa is not null and u.status is distinct from e.status)
    into v_ins, v_mud
  from _repasse_e e left join public.repasse_unidade u on u.id_empresa = e.id_empresa;

  insert into public.repasse_unidade_status_hist (id_empresa, status_anterior, status_novo, mudou_em, detectado_em)
  select e.id_empresa,
         case when u.id_empresa is null then null else u.status end,
         e.status,
         -- o updated_at do RD pode não andar quando só um campo personalizado muda: a mudança
         -- aconteceu depois da última leitura que viu o Status antigo, nunca antes dela
         case when u.id_empresa is null then null else greatest(e.atualizado_em_rd, u.sincronizado_em) end,
         v_agora
  from _repasse_e e left join public.repasse_unidade u on u.id_empresa = e.id_empresa
  where u.id_empresa is null or u.status is distinct from e.status;

  -- Histórico de todos os campos (o tipo das colunas é o mesmo dos dois lados, então o texto compara certo).
  insert into public.repasse_unidade_mudanca
    (id_empresa, campo, valor_anterior, valor_novo, mudou_depois_de, mudou_ate, atualizado_em_rd)
  select e.id_empresa, k.campo, to_jsonb(u) ->> k.campo, to_jsonb(e) ->> k.campo,
         u.sincronizado_em, v_agora, e.atualizado_em_rd
  from _repasse_e e
  join public.repasse_unidade u on u.id_empresa = e.id_empresa
  cross join unnest(c_campos) as k(campo)
  where (to_jsonb(u) ->> k.campo) is distinct from (to_jsonb(e) ->> k.campo);
  get diagnostics v_campos = row_count;

  insert into public.repasse_unidade_mudanca
    (id_empresa, campo, valor_anterior, valor_novo, mudou_depois_de, mudou_ate, atualizado_em_rd)
  select e.id_empresa, 'empresa',
         case when u.id_empresa is null then null else 'removida' end,
         case when u.id_empresa is null then 'criada' else 'voltou' end,
         u.removido_em, v_agora, e.atualizado_em_rd
  from _repasse_e e left join public.repasse_unidade u on u.id_empresa = e.id_empresa
  where u.id_empresa is null or u.removido_em is not null;

  insert into public.repasse_unidade as u
  select * from _repasse_e
  on conflict (id_empresa) do update set
    nome = excluded.nome, prefixo = excluded.prefixo, unidade = excluded.unidade, uf = excluded.uf,
    eh_teste = excluded.eh_teste, status = excluded.status, data_entrada = excluded.data_entrada,
    data_inauguracao = excluded.data_inauguracao, tipologia = excluded.tipologia,
    valuation = excluded.valuation, capex = excluded.capex, passivo = excluded.passivo,
    recebiveis = excluded.recebiveis, custo_fixo = excluded.custo_fixo,
    custo_variavel = excluded.custo_variavel, lucro_mensal = excluded.lucro_mensal,
    pct_repasse = excluded.pct_repasse, trafego_pago = excluded.trafego_pago,
    nome_pasta = excluded.nome_pasta, link_sistema = excluded.link_sistema,
    responsavel = excluded.responsavel, criado_em_rd = excluded.criado_em_rd,
    atualizado_em_rd = excluded.atualizado_em_rd, payload = excluded.payload,
    sincronizado_em = excluded.sincronizado_em, removido_em = null;

  -- Só marca como removida quando a leitura do RD veio inteira: página com erro
  -- não pode sumir com unidade.
  if p_leitura_completa then
    with rem as (
      update public.repasse_unidade u set removido_em = v_agora
      where u.removido_em is null
        and not exists (select 1 from _repasse_e e where e.id_empresa = u.id_empresa)
      returning u.id_empresa, u.sincronizado_em
    )
    insert into public.repasse_unidade_mudanca
      (id_empresa, campo, valor_anterior, valor_novo, mudou_depois_de, mudou_ate)
    select id_empresa, 'empresa', 'existia', 'removida', sincronizado_em, v_agora from rem;
    get diagnostics v_rem = row_count;
  end if;

  return jsonb_build_object('recebidas', v_tot, 'inseridas', v_ins, 'atualizadas', v_tot - v_ins,
                            'mudancas_status', v_mud, 'mudancas_campos', v_campos, 'removidas', v_rem);
end;
$$;

create or replace function public.repasse_unidade_aplicar_negocios(p_vinculos jsonb, p_leitura_completa boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_agora timestamptz := now();
  v_tot int; v_rem int := 0; v_mud int;
begin
  create temp table if not exists _repasse_n (id_deal text primary key, id_empresa text) on commit drop;
  truncate _repasse_n;
  insert into _repasse_n (id_deal, id_empresa)
  select distinct on (x.id_deal) x.id_deal, nullif(x.id_empresa, '')
  from jsonb_to_recordset(coalesce(p_vinculos, '[]'::jsonb)) as x(id_deal text, id_empresa text)
  where x.id_deal is not null;
  select count(*) into v_tot from _repasse_n;

  insert into public.repasse_unidade_negocio_mudanca
    (id_deal, tipo, empresa_anterior, empresa_nova, mudou_depois_de, mudou_ate)
  select n.id_deal,
         case when v.id_deal is null then 'novo'
              when v.removido_em is not null then 'voltou'
              else 'trocou_empresa' end,
         v.id_empresa, n.id_empresa, v.sincronizado_em, v_agora
  from _repasse_n n left join public.repasse_unidade_negocio v on v.id_deal = n.id_deal
  where v.id_deal is null or v.removido_em is not null or v.id_empresa is distinct from n.id_empresa;
  get diagnostics v_mud = row_count;

  insert into public.repasse_unidade_negocio (id_deal, id_empresa, sincronizado_em, removido_em)
  select id_deal, id_empresa, v_agora, null from _repasse_n
  on conflict (id_deal) do update set
    id_empresa = excluded.id_empresa, sincronizado_em = excluded.sincronizado_em, removido_em = null;

  if p_leitura_completa then
    with rem as (
      update public.repasse_unidade_negocio v set removido_em = v_agora
      where v.removido_em is null
        and not exists (select 1 from _repasse_n n where n.id_deal = v.id_deal)
      returning v.id_deal, v.id_empresa, v.sincronizado_em
    )
    insert into public.repasse_unidade_negocio_mudanca
      (id_deal, tipo, empresa_anterior, empresa_nova, mudou_depois_de, mudou_ate)
    select id_deal, 'removido', id_empresa, null, sincronizado_em, v_agora from rem;
    get diagnostics v_rem = row_count;
  end if;

  return jsonb_build_object('gravados', v_tot, 'mudancas', v_mud, 'removidos', v_rem);
end;
$$;

revoke all on function public.repasse_unidade_aplicar(jsonb, boolean) from public, anon, authenticated;
revoke all on function public.repasse_unidade_aplicar_negocios(jsonb, boolean) from public, anon, authenticated;
grant execute on function public.repasse_unidade_aplicar(jsonb, boolean) to service_role;
grant execute on function public.repasse_unidade_aplicar_negocios(jsonb, boolean) to service_role;

-- ─── 3. Eventos antigos do funil Repasse sem nome de etapa ────────────────────
-- Gravados antes de as 11 etapas entrarem em rd_funis_etapas (15/12): só tinham id_etapa.
-- Mesmo preenchimento feito para o Scale Partner em 21/09. Não mexe em data nem tipo.

update public.deal_eventos e
set nome_etapa = r.stage_nome, id_funil = r.pipeline_id, nome_funil = r.pipeline_nome
from public.rd_funis_etapas r
where r.stage_id = e.id_etapa and r.pipeline_id = '6a8ef358b82ba00020654de4'
  and e.nome_etapa is null;

update public.deal_eventos e
set nome_etapa_anterior = r.stage_nome
from public.rd_funis_etapas r
where r.stage_id = e.id_etapa_anterior and r.pipeline_id = '6a8ef358b82ba00020654de4'
  and e.nome_etapa_anterior is null;

-- ─── 4. Conferências ──────────────────────────────────────────────────────────
-- select count(*) from deal_eventos where id_etapa in (select stage_id from rd_funis_etapas
--   where pipeline_id = '6a8ef358b82ba00020654de4') and nome_etapa is null;          -- 0
-- select campo, count(*) from repasse_unidade_mudanca group by 1 order by 2 desc;
-- select tipo, count(*) from repasse_unidade_negocio_mudanca group by 1;

-- ─── 5. vw_funil_etapas_v2 sem o funil Repasse (migration funil_etapas_v2_sem_funil_repasse) ──
-- Com o nome de etapa preenchido (bloco 3, e todo evento novo desde que as etapas entraram em
-- rd_funis_etapas), os eventos do funil Repasse passaram a ter etapa_canonica ("Novos Leads" =
-- Novo MQL, "Reunião Agendada" = Reunião Agendada SQL…) e entraram na base de eventos de Vendas
-- (+236 linhas). As telas de Vendas não mudavam (cruzam com vw_funil_vendas), mas o S&OP
-- (useSopSqlEvents) e as fontes por marca (partnerOuroFetch) leem a view direto. A view volta a
-- deixar o funil Repasse de fora: 32.775 linhas, igual a antes. Definição antiga em
-- _backup_viewdefs ('vw_funil_etapas_v2_pre_sem_repasse_20261215').
do $$
declare
  v_def text := pg_get_viewdef('public.vw_funil_etapas_v2'::regclass);
begin
  insert into public._backup_viewdefs (nome, criado_em, def)
  values ('vw_funil_etapas_v2_pre_sem_repasse_20261215', now(), v_def);
  if position('WHERE ((v.tipo_evento = ''mudanca_etapa''::text)' in v_def) = 0 then
    raise exception 'trecho do WHERE não encontrado; nada aplicado';
  end if;
  execute 'create or replace view public.vw_funil_etapas_v2 as ' || replace(v_def,
    'WHERE ((v.tipo_evento = ''mudanca_etapa''::text)',
    'WHERE ((v.id_funil IS DISTINCT FROM ''6a8ef358b82ba00020654de4''::text) AND (v.tipo_evento = ''mudanca_etapa''::text)');
end $$;
