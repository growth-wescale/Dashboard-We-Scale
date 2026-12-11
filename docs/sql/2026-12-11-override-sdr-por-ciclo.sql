-- 2026-12-11 — Correção manual de SDR/Closer por CICLO (atribuicao_manual_ciclo)
-- APLICADO em 11/12/2026 (blocos 1 e 2), seguido de select dash_sincronizar(true).
--
-- Por quê: atribuicao_manual vale para todos os ciclos do negócio. Para creditar
-- um agendamento de resgate (ciclo 2) sem reescrever o ciclo antigo, a correção
-- precisa ter ciclo. Prioridade em vw_deal_ciclo:
--   atribuicao_manual_ciclo  >  atribuicao_manual  >  regra (evento/posse/handoff/...)
-- sdr_fonte/closer_fonte = 'manual_ciclo' nas linhas corrigidas por ciclo.
--
-- Primeiro uso (bloco 2): 4 agendamentos de dez/2026 da Cassiana Lavall que o
-- espelho não viu (posse de 3 a 6 min antes da automação passar pro Closer) ou que
-- herdaram a Xayane do retrato de 06/08. Prova: webhooks do RD em
-- bronze.rdcrm_webhook_journal (oralunic_dw), tarefas e anotações no RD.

-- ===== 1. Tabela + view (conferência: vw_deal_ciclo idêntica com a tabela vazia)
begin;

insert into _backup_viewdefs (criado_em, nome, def)
values (now(), 'vw_deal_ciclo_pre_override_ciclo_20261211', pg_get_viewdef('vw_deal_ciclo'::regclass));

create table public.atribuicao_manual_ciclo (
  id_deal         text        not null,
  ciclo           integer     not null check (ciclo >= 1),
  sdr_override    text,
  closer_override text,
  motivo          text        not null,
  criado_por      text,
  criado_em       timestamptz not null default now(),
  primary key (id_deal, ciclo),
  check (sdr_override is not null or closer_override is not null)
);
alter table public.atribuicao_manual_ciclo enable row level security;
revoke all on public.atribuicao_manual_ciclo from anon, authenticated;
comment on table public.atribuicao_manual_ciclo is
  'Correção manual de SDR/Closer de UM ciclo do negócio. Vence atribuicao_manual (que vale para todos os ciclos) em vw_deal_ciclo. Nome = como em nome_cargo_foto.';

do $$
declare
  v text := pg_get_viewdef('vw_deal_ciclo'::regclass);
  antes text;
  depois text;
  procura text[] := array[
$q1$COALESCE(ov.sdr_override, r.sdr_ciclo,$q1$,
$q2$COALESCE(ov.closer_override, r.closer_ciclo) AS nome_closer,$q2$,
$q3$COALESCE(r.sdr_fonte,
        CASE
            WHEN ((rc.sdr_ciclo IS NOT NULL) AND (rc.sdr_ciclo IS DISTINCT FROM r.closer_ciclo)) THEN 'carry'::text
            ELSE NULL::text
        END) AS sdr_fonte,
    r.closer_fonte,$q3$,
$q4$LEFT JOIN atribuicao_manual ov ON ((ov.id_deal = d.id_deal)));$q4$];
  troca text[] := array[
$r1$COALESCE(oc.sdr_override, ov.sdr_override, r.sdr_ciclo,$r1$,
$r2$COALESCE(oc.closer_override, ov.closer_override, r.closer_ciclo) AS nome_closer,$r2$,
$r3$CASE
            WHEN (oc.sdr_override IS NOT NULL) THEN 'manual_ciclo'::text
            ELSE COALESCE(r.sdr_fonte,
            CASE
                WHEN ((rc.sdr_ciclo IS NOT NULL) AND (rc.sdr_ciclo IS DISTINCT FROM r.closer_ciclo)) THEN 'carry'::text
                ELSE NULL::text
            END)
        END AS sdr_fonte,
        CASE
            WHEN (oc.closer_override IS NOT NULL) THEN 'manual_ciclo'::text
            ELSE r.closer_fonte
        END AS closer_fonte,$r3$,
$r4$LEFT JOIN atribuicao_manual ov ON ((ov.id_deal = d.id_deal))) LEFT JOIN atribuicao_manual_ciclo oc ON (((oc.id_deal = d.id_deal) AND (oc.ciclo = d.ciclo)))$r4$];
  i int;
begin
  for i in 1..array_length(procura, 1) loop
    if (length(v) - length(replace(v, procura[i], ''))) / length(procura[i]) <> 1 then
      raise exception 'trecho % não aparece exatamente 1 vez na view', i;
    end if;
    v := replace(v, procura[i], troca[i]);
  end loop;

  select md5(string_agg(md5(row(c.*)::text), '' order by c.id_lead, c.ciclo)) into antes from vw_deal_ciclo c;
  execute 'create or replace view public.vw_deal_ciclo as ' || v;
  select md5(string_agg(md5(row(c.*)::text), '' order by c.id_lead, c.ciclo)) into depois from vw_deal_ciclo c;
  if antes is distinct from depois then
    raise exception 'vw_deal_ciclo mudou com a tabela vazia (% x %)', antes, depois;
  end if;
  raise notice 'vw_deal_ciclo idêntica: %', depois;
end $$;

commit;

-- ===== 2. Os 4 agendamentos de dez/2026 da Cassiana Lavall
insert into public.atribuicao_manual_ciclo (id_deal, ciclo, sdr_override, motivo, criado_por) values
('6b0795e1adde44001d3d92ce', 1, 'Cassiana Lavall',
 'Carlos Japiassu. Cassiana dona de 10/12 11:53:23 a 11:57:21 (webhooks do RD), agendou às 11:56; espelho só viu Xayane -> Jéssica e o handoff dava Xayane.', 'Junior via Claude, 11/12/2026'),
('6b130881d1f7e6001efc0e0c', 1, 'Cassiana Lavall',
 'Donizete - Santo André SP. Criado e agendado pela Cassiana em 04/12 15:37-15:43 (webhooks do RD); posse virou Jéssica desde sempre e o SDR ficava vazio.', 'Junior via Claude, 11/12/2026'),
('6b19adb0ae1d0f001dac0388', 1, 'Cassiana Lavall',
 'Gilberto Suguino - São Vicente SP. Criado e agendado pela Cassiana em 09/12 16:36-16:39 (webhooks do RD); posse virou Jéssica desde sempre e o SDR ficava vazio.', 'Junior via Claude, 11/12/2026'),
('6a40272af9635c00018cdac6', 2, 'Cassiana Lavall',
 'Mariana Lima | Salvador/BA, resgate (ciclo 2) feito pela Cassiana em 10/12 15:01 (anotação RESGATE PONTOS MADERO). No RD o dono ficou Rômulo; a Xayane vinha do atribuicao_legado de 06/08 (ciclo de julho). Ciclo 1 não muda.', 'Junior via Claude, 11/12/2026');
