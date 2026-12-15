-- Repasse de unidades (Supabase de Expansão) — 15/12/2026
-- Spec: docs/superpowers/specs/2026-12-15-repasse-unidades-design.md
--
-- Espelho das Empresas "Repasse …" do RD CRM + vínculo dos negócios do funil
-- Repasse (6a8ef358b82ba00020654de4) com a empresa da unidade. Escrito pela
-- Edge Function espelhar-repasse-rd (pg_cron a cada 15 min). Lido só pela Edge
-- Function ler-repasse-unidades (service_role), que confere a permissão de quem
-- pede: nenhuma tabela ou view daqui aceita SELECT da chave anon.
--
-- Não confundir com o repasse da TAXA de franquia (repasse_taxa_*).

-- ─── 1. Tabelas ───────────────────────────────────────────────────────────────

create table if not exists public.repasse_unidade_prefixo (
  prefixo text primary key,          -- palavra depois de "Repasse" no nome, em maiúsculas
  marca   text not null,
  ativo   boolean not null default false
);
comment on table public.repasse_unidade_prefixo is
  'Prefixo do nome da empresa de repasse no RD → marca. Só prefixo ativo aparece no dashboard.';

insert into public.repasse_unidade_prefixo (prefixo, marca, ativo) values
  ('OU', 'Oral Unic', true),
  ('LL', 'Lisô Laser', false),
  ('LISO', 'Lisô Laser', false),
  ('INPOT', 'Inpot', false)
on conflict (prefixo) do nothing;

create table if not exists public.repasse_unidade (
  id_empresa        text primary key,     -- id da Organization no RD
  nome              text not null,
  prefixo           text,
  unidade           text,
  uf                text,
  eh_teste          boolean not null default false,
  status            text,                 -- campo de empresa Status (6b202211805d3d00257ec385); nulo = sem status
  data_entrada      date,
  data_inauguracao  date,
  tipologia         text,
  valuation         bigint,
  capex             bigint,
  passivo           bigint,
  recebiveis        bigint,
  custo_fixo        bigint,
  custo_variavel    bigint,
  lucro_mensal      bigint,
  pct_repasse       text,                 -- texto livre no RD ("40", "mais de 50%")
  trafego_pago      text,
  nome_pasta        text,
  link_sistema      text,
  responsavel       text,
  criado_em_rd      timestamptz,
  atualizado_em_rd  timestamptz,
  payload           jsonb not null,
  sincronizado_em   timestamptz not null,
  removido_em       timestamptz           -- saiu do RD (ou deixou de começar com "Repasse"); nunca apagada
);
comment on table public.repasse_unidade is
  'Espelho das Empresas "Repasse …" do RD CRM. Fonte da verdade é o RD; escrita só pela Edge Function espelhar-repasse-rd.';

create table if not exists public.repasse_unidade_status_hist (
  id              bigint generated always as identity primary key,
  id_empresa      text not null,
  status_anterior text,
  status_novo     text,
  mudou_em        timestamptz,            -- maior entre o updated_at do RD e a leitura anterior; nulo no ponto de partida
  detectado_em    timestamptz not null default now()
);
create index if not exists repasse_unidade_status_hist_empresa_idx
  on public.repasse_unidade_status_hist (id_empresa, detectado_em desc, id desc);
comment on table public.repasse_unidade_status_hist is
  'Mudanças do campo Status das empresas de repasse, vistas pela sincronização. 1ª linha de cada empresa (status_anterior e mudou_em nulos) = ponto de partida, data real desconhecida.';

create table if not exists public.repasse_unidade_negocio (
  id_deal          text primary key,
  id_empresa       text,                  -- nulo = negócio do funil Repasse sem empresa no RD
  sincronizado_em  timestamptz not null,
  removido_em      timestamptz
);
comment on table public.repasse_unidade_negocio is
  'Vínculo negócio do funil Repasse → empresa (organization do deal no RD).';

alter table public.repasse_unidade_prefixo     enable row level security;
alter table public.repasse_unidade             enable row level security;
alter table public.repasse_unidade_status_hist enable row level security;
alter table public.repasse_unidade_negocio     enable row level security;

revoke all on public.repasse_unidade_prefixo, public.repasse_unidade,
              public.repasse_unidade_status_hist, public.repasse_unidade_negocio
  from anon, authenticated;

-- ─── 2. Etapas do funil Repasse (lidas de GET /deal_pipelines/:id em 15/12) ───
-- Dá nome aos eventos novos desse funil e a ordem do funil na tela. Não entra em
-- etapa_canonica nem na allowlist de vw_funil_vendas: o funil segue fora de Vendas.

insert into public.rd_funis_etapas (pipeline_id, pipeline_nome, stage_id, stage_nome, ordem, ativo)
select '6a8ef358b82ba00020654de4', 'Repasse', x.stage_id, x.stage_nome, x.ordem, true
from (values
  ('6a8ef358b82ba00020654de6', 'Novos Leads', 1),
  ('6a8ef358b82ba00020654de7', 'Tentando Contato', 2),
  ('6a8ef358b82ba00020654de8', 'Contato Efetivo', 3),
  ('6a8ef358b82ba00020654de9', 'Conexão', 4),
  ('6a8ef358b82ba00020654dea', 'Reunião Agendada', 5),
  ('6a8ef39769d5cc0020a68124', 'Reunião Realizada', 6),
  ('6a8ef3acd0246e0025833e37', 'Negociação', 7),
  ('6a8ef3b9933f4e002089cd47', 'Contrato de Compra e Venda', 8),
  ('6a8ef3c3baec43002a67ca5a', 'MOU', 9),
  ('6a8ef3cfcfe74b002fc01532', 'Contrato Social', 10),
  ('6a8ef3d6bb7dc1002a2f5d50', 'Contrato de Franquia', 11)
) as x(stage_id, stage_nome, ordem)
where not exists (select 1 from public.rd_funis_etapas r where r.stage_id = x.stage_id);

-- ─── 3. Funções de escrita (chamadas pela Edge Function, só service_role) ──────

create or replace function public.repasse_unidade_aplicar(p_empresas jsonb, p_leitura_completa boolean)
returns jsonb
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_agora timestamptz := now();
  v_ins int; v_mud int; v_rem int := 0; v_tot int;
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

  -- Histórico: empresa nova = ponto de partida; existente com Status diferente = mudança.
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
    update public.repasse_unidade u set removido_em = v_agora
    where u.removido_em is null
      and not exists (select 1 from _repasse_e e where e.id_empresa = u.id_empresa);
    get diagnostics v_rem = row_count;
  end if;

  return jsonb_build_object('recebidas', v_tot, 'inseridas', v_ins, 'atualizadas', v_tot - v_ins,
                            'mudancas_status', v_mud, 'removidas', v_rem);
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
  v_tot int; v_rem int := 0;
begin
  create temp table if not exists _repasse_n (id_deal text primary key, id_empresa text) on commit drop;
  truncate _repasse_n;
  insert into _repasse_n (id_deal, id_empresa)
  select distinct on (x.id_deal) x.id_deal, nullif(x.id_empresa, '')
  from jsonb_to_recordset(coalesce(p_vinculos, '[]'::jsonb)) as x(id_deal text, id_empresa text)
  where x.id_deal is not null;
  select count(*) into v_tot from _repasse_n;

  insert into public.repasse_unidade_negocio (id_deal, id_empresa, sincronizado_em, removido_em)
  select id_deal, id_empresa, v_agora, null from _repasse_n
  on conflict (id_deal) do update set
    id_empresa = excluded.id_empresa, sincronizado_em = excluded.sincronizado_em, removido_em = null;

  if p_leitura_completa then
    update public.repasse_unidade_negocio v set removido_em = v_agora
    where v.removido_em is null
      and not exists (select 1 from _repasse_n n where n.id_deal = v.id_deal);
    get diagnostics v_rem = row_count;
  end if;

  return jsonb_build_object('gravados', v_tot, 'removidos', v_rem);
end;
$$;

revoke all on function public.repasse_unidade_aplicar(jsonb, boolean) from public, anon, authenticated;
revoke all on function public.repasse_unidade_aplicar_negocios(jsonb, boolean) from public, anon, authenticated;
grant execute on function public.repasse_unidade_aplicar(jsonb, boolean) to service_role;
grant execute on function public.repasse_unidade_aplicar_negocios(jsonb, boolean) to service_role;

-- ─── 4. Views (só service_role) ───────────────────────────────────────────────

create or replace view public.vw_repasse_unidades as
with base as (
  select u.*, p.marca as marca
  from public.repasse_unidade u
  left join public.repasse_unidade_prefixo p on p.prefixo = u.prefixo
  -- fora só o prefixo cadastrado e desligado; nome fora do padrão (prefixo nulo ou
  -- desconhecido) aparece, para cair em "Cadastro a conferir" em vez de sumir
  where u.removido_em is null and not u.eh_teste and coalesce(p.ativo, true)
),
ultimo as (
  select distinct on (h.id_empresa) h.id_empresa, h.status_anterior, h.mudou_em, h.detectado_em
  from public.repasse_unidade_status_hist h
  order by h.id_empresa, h.detectado_em desc, h.id desc
),
neg as (
  select v.id_empresa,
         count(*) as negocios_total,
         count(*) filter (where s.status in ('open', 'ongoing')) as negocios_abertos
  from public.repasse_unidade_negocio v
  join public.deal_snapshot s on s.id_deal = v.id_deal
  where v.removido_em is null and s.deleted_at is null and s.id_funil = '6a8ef358b82ba00020654de4'
  group by v.id_empresa
)
select
  b.id_empresa, b.nome, b.prefixo, b.marca, b.unidade, b.uf,
  b.status, coalesce(b.status, 'Sem status') as status_exibicao,
  b.data_entrada,
  coalesce(b.data_entrada, (b.criado_em_rd at time zone 'America/Sao_Paulo')::date) as data_entrada_efetiva,
  (b.data_entrada is null) as entrada_estimada,
  b.data_inauguracao, b.tipologia, b.valuation, b.capex, b.passivo, b.recebiveis,
  b.custo_fixo, b.custo_variavel, b.lucro_mensal, b.pct_repasse, b.trafego_pago,
  b.nome_pasta, b.link_sistema, b.responsavel, b.criado_em_rd, b.atualizado_em_rd,
  case when ul.status_anterior is null and ul.mudou_em is null
       then (ul.detectado_em at time zone 'America/Sao_Paulo')::date
       else (ul.mudou_em at time zone 'America/Sao_Paulo')::date end as status_desde,
  not (ul.status_anterior is null and ul.mudou_em is null) as status_desde_exato,
  coalesce(n.negocios_abertos, 0)::int as negocios_abertos,
  coalesce(n.negocios_total, 0)::int as negocios_total,
  'https://crm.rdstation.com/app/organizations/' || b.id_empresa as link_rd,
  b.sincronizado_em
from base b
left join ultimo ul on ul.id_empresa = b.id_empresa
left join neg n on n.id_empresa = b.id_empresa;

comment on view public.vw_repasse_unidades is
  'Unidades em repasse (sem prefixo desligado, sem testes, sem removidas; nome fora do padrão aparece). Lida só pela Edge Function ler-repasse-unidades.';

create or replace view public.vw_repasse_negocios as
with neg as (
  select s.*, v.id_empresa as id_empresa_rd
  from public.deal_snapshot s
  left join public.repasse_unidade_negocio v on v.id_deal = s.id_deal and v.removido_em is null
  where s.id_funil = '6a8ef358b82ba00020654de4' and s.deleted_at is null
),
uni as (
  select u.id_empresa, coalesce(u.unidade, u.nome) as unidade, u.uf, u.eh_teste, p.ativo
  from public.repasse_unidade u
  left join public.repasse_unidade_prefixo p on p.prefixo = u.prefixo
  where u.removido_em is null
),
desde as (
  select e.id_deal, e.id_etapa, max(e.data_evento) as em
  from eventos_ativos.deal_eventos e
  where e.tipo_evento in ('mudanca_etapa', 'deal_retomado')
    and e.id_deal in (select id_deal from neg)
  group by e.id_deal, e.id_etapa
),
perda as (
  select distinct on (e.id_deal) e.id_deal, e.motivo_perda
  from eventos_ativos.deal_eventos e
  where e.tipo_evento = 'perda' and e.id_deal in (select id_deal from neg)
  order by e.id_deal, e.data_evento desc
)
select
  n.id_deal,
  nullif(btrim(n.payload->>'_nome_negociacao'), '') as nome,
  case when u.id_empresa is not null and not u.eh_teste then u.id_empresa end as id_empresa,
  case when u.id_empresa is not null and not u.eh_teste then u.unidade else 'Sem unidade' end as unidade,
  case when u.id_empresa is not null and not u.eh_teste then u.uf end as uf,
  n.id_etapa,
  coalesce(r.stage_nome, n.nome_etapa) as etapa,
  r.ordem as ordem_etapa,
  case n.status when 'won' then 'Ganho' when 'lost' then 'Perdido' else 'Em andamento' end as situacao,
  n.responsavel,
  nullif(n.payload->>'_created_at', '')::timestamptz as criado_em,
  case when n.status in ('won', 'lost') then nullif(n.payload->>'_closed_at', '')::timestamptz end as fechado_em,
  nullif(btrim(n.payload->>'Cidade'), '') as cidade,
  nullif(btrim(n.payload->>'Estado'), '') as estado,
  nullif(btrim(n.payload->>'Capital Disponível'), '') as capital_disponivel,
  nullif(btrim(n.payload->>'Sub-Fonte'), '') as sub_fonte,
  case when n.status = 'lost' then pe.motivo_perda end as motivo_perda,
  coalesce(d.em, nullif(n.payload->>'_created_at', '')::timestamptz) as etapa_desde,
  'https://crm.rdstation.com/app/deals/' || n.id_deal as link_rd
from neg n
left join uni u on u.id_empresa = n.id_empresa_rd
left join public.rd_funis_etapas r on r.stage_id = n.id_etapa
left join desde d on d.id_deal = n.id_deal and d.id_etapa = n.id_etapa
left join perda pe on pe.id_deal = n.id_deal
-- negócio de unidade com prefixo desligado (LL/LISO/INPOT por enquanto) fica fora;
-- empresa de nome fora do padrão entra com o nome dela;
-- sem vínculo, ou ligado a empresa que não é "Repasse …", entra como "Sem unidade"
where u.id_empresa is null or u.eh_teste or coalesce(u.ativo, true);

comment on view public.vw_repasse_negocios is
  'Negócios do funil Repasse com a unidade do RD. Lida só pela Edge Function ler-repasse-unidades.';

revoke all on public.vw_repasse_unidades, public.vw_repasse_negocios from public, anon, authenticated;
grant select on public.vw_repasse_unidades, public.vw_repasse_negocios to service_role;

-- ─── 5. Invocador (pg_cron chama; chave do Vault) ─────────────────────────────

create or replace function public.invocar_espelho_repasse_rd()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_key text := public.get_secret('service_role_key');
begin
  perform net.http_post(
    url := 'https://cygxmduuwlwfbodfrlkr.supabase.co/functions/v1/espelhar-repasse-rd',
    headers := jsonb_build_object('Authorization', 'Bearer ' || v_key, 'Content-Type', 'application/json'),
    body := '{}'::jsonb,
    timeout_milliseconds := 150000
  );
end;
$$;
revoke all on function public.invocar_espelho_repasse_rd() from public, anon, authenticated;

-- ─── 6. Agendamento (aplicado depois do deploy da Edge Function) ──────────────
select cron.schedule('espelho_repasse_rd', '7,22,37,52 * * * *', 'select public.invocar_espelho_repasse_rd()');

-- Conferência (15/12/2026, 1ª carga): 45 empresas "Repasse…" = RD (36 OU, 5 LISO,
-- 4 INPOT); 34 unidades OU reais na view; 218 vínculos = total do funil no RD;
-- Petrolina 116 abertos de 119, São Bernardo do Campo 94 de 95; 0 negócio sem empresa.
-- select job, status, checkpoint from sync_execucao where job = 'espelho_repasse_rd' order by iniciado_em desc limit 5;

-- ─── 7. Testes (rodar em transação desfeita) ──────────────────────────────────
-- begin;
-- do $t$
-- declare r jsonb;
-- begin
--   r := public.repasse_unidade_aplicar('[
--     {"id_empresa":"teste_a","nome":"Repasse OU - A/SP","prefixo":"OU","unidade":"A","uf":"SP","status":null,"payload":{}},
--     {"id_empresa":"teste_b","nome":"Repasse OU - B/RJ","prefixo":"OU","unidade":"B","uf":"RJ","status":"Análise Squad","payload":{}}
--   ]'::jsonb, false);
--   if (r->>'inseridas')::int <> 2 then raise exception 'esperava 2 inseridas: %', r; end if;
--   if (select count(*) from public.repasse_unidade_status_hist where id_empresa in ('teste_a','teste_b') and status_anterior is null and mudou_em is null) <> 2
--     then raise exception 'esperava 2 pontos de partida'; end if;
--   r := public.repasse_unidade_aplicar('[
--     {"id_empresa":"teste_a","nome":"Repasse OU - A/SP","prefixo":"OU","unidade":"A","uf":"SP","status":"Em Prospecção","atualizado_em_rd":"2026-12-15T10:00:00-03:00","payload":{}}
--   ]'::jsonb, false);
--   if (r->>'mudancas_status')::int <> 1 or (r->>'removidas')::int <> 0 then raise exception 'leitura incompleta: %', r; end if;
--   r := public.repasse_unidade_aplicar('[
--     {"id_empresa":"teste_a","nome":"Repasse OU - A/SP","prefixo":"OU","unidade":"A","uf":"SP","status":"Em Prospecção","atualizado_em_rd":"2026-12-15T10:00:00-03:00","payload":{}}
--   ]'::jsonb, true);
--   if (r->>'mudancas_status')::int <> 0 or (r->>'removidas')::int <> 1 then raise exception 'leitura completa: %', r; end if;
--   if (select removido_em from public.repasse_unidade where id_empresa = 'teste_b') is null then raise exception 'teste_b deveria estar removida'; end if;
--   r := public.repasse_unidade_aplicar_negocios('[{"id_deal":"d1","id_empresa":"teste_a"},{"id_deal":"d2","id_empresa":""}]'::jsonb, true);
--   if (r->>'gravados')::int <> 2 then raise exception 'vinculos: %', r; end if;
--   if (select id_empresa from public.repasse_unidade_negocio where id_deal = 'd2') is not null then raise exception 'd2 deveria ficar sem empresa'; end if;
--   raise notice 'ok';
-- end $t$;
-- rollback;
