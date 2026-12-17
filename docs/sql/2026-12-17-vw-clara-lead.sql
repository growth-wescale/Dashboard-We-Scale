-- Relatório Clara × bot (Vendas › Relatórios › Clara × bot), 17/12/2026.
-- Desenho: docs/superpowers/specs/2026-12-17-relatorio-clara-vs-bot-design.md
--
-- Uma linha por negócio criado desde 01/08/2026 (deal_snapshot, sem excluídos) que tem
-- disparo de cadência (os demais o navegador trata como 'nenhum'):
--   aberto_por          'clara' = a cadência gravou que a abertura pertence à Clara
--                       (cadencia.disparos.motivo com "Clara"); 'bot' = template enviado
--                       nas primeiras 24 h depois do 1º disparo; 'nenhum' = o resto.
--   tinha_negocio_antes outro negócio do mesmo e-mail ou telefone (chave DDD + 8 dígitos,
--                       distribuicao_tel_chave) nos 365 dias antes da criação. Telefone
--                       com a mesma chave em mais de 5 negócios é placeholder e não conta.
--   handoff_*/ligacao_ia_em  tarefas "Hand-off Clara (IA) > Humano: [MOTIVO]" e
--                       "Ligação [MARCA] agendada por IA | ..." (db_tarefas_sdr).
-- Só metadado: sem telefone, e-mail, nome, conversa ou anotação. Lida pelo role anon
-- (cadencia.disparos e db_tarefas_sdr não são legíveis por ele).
--
-- O join de contato com OR (e-mail OU telefone) levou 35 s; separado em duas junções
-- por igualdade, 0,45 s. A view inteira: ~0,6 s (17/12/2026).

create or replace view public.vw_clara_lead as
with snap as materialized (  -- payload->>'_created_at' é a parte cara: extrair uma vez só
  select s.id_deal, (s.payload->>'_created_at')::timestamptz as criado_em
  from deal_snapshot s
  where s.deleted_at is null
),
escopo as (  -- só negócio com disparo de cadência (a abertura da Clara também é gravada lá);
             -- o resto o navegador trata como 'nenhum'
  select n.id_deal, n.criado_em
  from snap n
  where n.criado_em >= '2026-08-01'
    and exists (select 1 from cadencia.disparos d where d.deal_id = n.id_deal)
),
contato as materialized (
  select c.id_deal,
         nullif(lower(btrim(c.email)), '') as email,
         nullif(public.distribuicao_tel_chave(c.telefone), '') as tel,
         n.criado_em
  from deal_contatos c join snap n on n.id_deal = c.id_deal
),
tel_comum as (  -- telefone de placeholder (mesma chave em mais de 5 negócios) não identifica ninguém
  select tel from contato where tel is not null group by tel having count(distinct id_deal) > 5
),
anterior as (
  select a.id_deal from contato a
  join escopo e on e.id_deal = a.id_deal
  join contato b on b.email = a.email and b.id_deal <> a.id_deal
   and b.criado_em < a.criado_em and b.criado_em >= a.criado_em - interval '365 days'
  union
  select a.id_deal from contato a
  join escopo e on e.id_deal = a.id_deal
  join contato b on b.tel = a.tel and b.id_deal <> a.id_deal
   and b.criado_em < a.criado_em and b.criado_em >= a.criado_em - interval '365 days'
  where a.tel not in (select tel from tel_comum)
),
disp as (
  select d.deal_id,
    min(d.criado_em) filter (where d.motivo ilike '%clara%') as clara_em,
    min(d.criado_em) as primeiro_em,
    (array_agg(d.motivo order by d.criado_em, d.id))[1] as primeiro_motivo
  from cadencia.disparos d join escopo e on e.id_deal = d.deal_id
  group by d.deal_id
),
bot as (  -- abertura pelo bot = template enviado nas primeiras 24 h depois do 1º disparo
  select d.deal_id, min(d.enviado_em) as enviado_em
  from cadencia.disparos d join disp p on p.deal_id = d.deal_id
  where d.status = 'enviado' and d.enviado_em < p.primeiro_em + interval '24 hours'
  group by d.deal_id
),
tarefas as (  -- tarefas da Clara só existem desde dez/2026: o filtro de prazo usa o índice (updated_at_rd vem nulo)
  select t.deal_id,
    min(t.created_at_rd) filter (where t.subject ilike 'Hand-off Clara%') as handoff_em,
    (array_agg(t.subject order by t.created_at_rd) filter (where t.subject ilike 'Hand-off Clara%'))[1] as handoff_titulo,
    min(t.created_at_rd) filter (where t.subject ilike '%agendada por IA%') as ligacao_ia_em
  from db_tarefas_sdr t
  where t.prazo >= '2026-12-01' and t.created_at_rd >= '2026-12-01'
    and (t.subject ilike 'Hand-off Clara%' or t.subject ilike '%agendada por IA%')
  group by t.deal_id
)
select e.id_deal, e.criado_em,
  case when p.clara_em is not null then 'clara' when b.enviado_em is not null then 'bot' else 'nenhum' end as aberto_por,
  coalesce(p.clara_em, b.enviado_em) as aberto_em,
  case when p.clara_em is null and b.enviado_em is null
       then coalesce(p.primeiro_motivo, 'sem cadência') end as motivo_sem_abertura,
  (a.id_deal is not null) as tinha_negocio_antes,
  t.handoff_em,
  nullif(btrim(split_part(t.handoff_titulo, 'Humano:', 2)), '') as handoff_motivo,
  t.ligacao_ia_em
from escopo e
left join disp p on p.deal_id = e.id_deal
left join bot b on b.deal_id = e.id_deal
left join (select distinct id_deal from anterior) a on a.id_deal = e.id_deal
left join tarefas t on t.deal_id = e.id_deal;

comment on view public.vw_clara_lead is
  'Relatório Clara × bot: por negócio, quem abriu a conversa no WhatsApp, se o lead já existia (e-mail/telefone, 365 dias) e as tarefas da Clara. Ver docs/sql/2026-12-17-vw-clara-lead.sql.';
grant select on public.vw_clara_lead to anon, authenticated;

-- Entrega numa chamada só (o PostgREST corta em 1.000 linhas por request e cada página
-- recalcularia a view inteira). Mesmo padrão de dash_base.
create or replace function public.clara_leads_json()
returns json
language sql
stable
set search_path = public
as $$
  select coalesce(json_agg(v order by v.id_deal), '[]'::json) from public.vw_clara_lead v
$$;
comment on function public.clara_leads_json() is 'Relatório Clara × bot: vw_clara_lead inteira num JSON. Ver docs/sql/2026-12-17-vw-clara-lead.sql.';
grant execute on function public.clara_leads_json() to anon, authenticated;

-- ── Conferências (17/12/2026) ─────────────────────────────────────────────────
-- explain analyze select public.clara_leads_json();            → ~650 ms (anon tem 3 s)
-- Pela API com a chave anon: POST /rest/v1/rpc/clara_leads_json → 200, 4.077 linhas, 1,1 MB, ~1 s
-- Por marca × mês de criação (aberto_por clara/bot/nenhum, % tinha_negocio_antes):
--   Eletrovias nov: 0/1.054/10, 6,4%   dez: 64/54/5, 11,4%
--   Inpot      nov: 0/93/1, 8,5%       dez: 56/17/4, 18,2%
--   Viva       dez: 12/20/3            Oral Unic dez: 14/24/1     Lisô dez: 8/3/1
--   tinha_negocio_antes entre 1,6% e 25% em todos os meses/marcas (nenhum acima de 40%).
--   Set/26 tem muitos 'nenhum' (B2Case 93, Eletrovias 129, Odonto 201): cadência gravada
--   quando o negócio já estava adiante ("a etapa atual do lead nao envia WhatsApp") ou o
--   dia já tinha passado — esses leads ficam fora do grupo do bot.
-- Teste da Clara de 10/12 (6b1a98961855f2002537cbdf): aberto_por clara, handoff "erro técnico".
-- Telefones de placeholder (mesma chave em mais de 5 negócios): 17 chaves, ignoradas.
