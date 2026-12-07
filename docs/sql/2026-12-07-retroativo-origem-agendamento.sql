-- 2026-12-07 — Retroativo do campo "Origem do Agendamento" no RD.
-- Desenho: docs/superpowers/specs/2026-12-07-agenda-direta-odonto-legacy-design.md (4.6).
--
-- 1) Tabela-plano: um negócio por linha, com o valor da Origem e os campos obrigatórios
--    vazios da etapa atual (senão o RD recusa o PUT). Quem já tem Origem fica de fora.
-- 2) A coluna fonte_macro de vw_funil_vendas continua "Sem Classificação" para quem
--    ganhar Fonte Macro = "Não identificado" só por causa do retroativo (4.5.4).
-- A gravação no RD é feita pela Edge Function preencher-campos-rd, numa noite, com o
-- disjuntor do roteador desligado (ver o plano, Task 8).

create table if not exists public._origem_agendamento_20261207 (
  id text primary key,                 -- id do negócio no RD
  valor text not null,                 -- Origem do Agendamento
  regra text not null,                 -- sdr_manual | closer_direto | nao_identificado
  campos jsonb not null,               -- { "<custom_field_id>": "<valor>" }, sempre com a Origem
  fonte_preenchida boolean not null default false,
  so_no_banco boolean not null default false,  -- precisaria de campo obrigatório que não sabemos preencher
  faltando text[],                     -- rótulos desses campos (so_no_banco)
  etapa_atual text,
  status text,
  motivo_antes text,
  motivo_depois text,
  aplicado_em timestamptz,
  http int,
  resultado text,
  criado_em timestamptz not null default now()
);
alter table public._origem_agendamento_20261207 enable row level security;
comment on table public._origem_agendamento_20261207 is
  'Plano do retroativo de Origem do Agendamento (07/12/2026). Ver docs/sql/2026-12-07-retroativo-origem-agendamento.sql.';

with r as (select content::jsonb j from net._http_response where id = 60246),   -- GET /custom_fields de 07/12
cf as (
  select e from r, jsonb_array_elements(case when jsonb_typeof(j) = 'array' then j else coalesce(j->'custom_fields', j->'data') end) e
  where coalesce(e->>'for', 'deal') = 'deal'
),
obrig as (   -- campo × etapa em que é obrigatório (etapa nula = sempre)
  select e->>'_id' as campo, e->>'label' as rotulo, regra->>'value' as etapa, coalesce((regra->>'always')::boolean, false) as sempre
  from cf, jsonb_array_elements(coalesce(e->'required_rules', '[]'::jsonb)) regra
  where e->>'required' = 'true'
),
opcoes_closer as (
  select jsonb_array_elements_text(e->'opts') as nome from cf where e->>'_id' = '69e242a4cf6bc60013948e4e'
),
univ as (
  select s.id_deal, s.id_etapa, s.status, s.payload
  from public.deal_snapshot s
  where s.deleted_at is null
    and nullif(btrim(s.payload->>'Origem do Agendamento'), '') is null
    and (
      exists (select 1 from public.vw_funil_vendas v where v.id_lead = s.id_deal and v.data_agendamento_reuniao_sql is not null)
      or s.id_etapa in (
        '69380917e00ed10014daaa68', '6938240e1ae9c10015956c34',   -- SDR: SQL, No Show
        '6a4678e8851c6e001fd1e6c8', '6a467900c50bb4001d1e9eb2',   -- Prospecção Ativa: SQL, No Show
        '6a99b99218a2bb002df8ec61',                               -- Scale Partner: SQL
        '69b1badfe1def700137f1b89', '69380937219fc3001702b9b7', '69380937219fc3001702b9b8',
        '69380937219fc3001702b9b9', '69380937219fc3001702b9ba', '69380937219fc3001702b9bb')  -- Closer
    )
),
valor as (
  select u.*,
    case
      -- SDR do dashboard (vw_funil_vendas): os ciclos fora dele trazem Closers/gestores como "SDR" (98 em 07/12)
      when exists (select 1 from public.vw_funil_vendas c where c.id_lead = u.id_deal and nullif(btrim(c.nome_sdr), '') is not null)
        then 'sdr_manual'
      when (select e.id_funil = '69380937219fc3001702b9b5' and e.data_evento >= '2026-08-01 03:00:00+00'
              from eventos_ativos.deal_eventos e
             where e.id_deal = u.id_deal and e.tipo_evento = 'mudanca_etapa'
             order by e.data_evento, e.id_evento limit 1)
        then 'closer_direto'
      else 'nao_identificado'
    end as regra,
    (select c.nome_closer from public.vw_deal_ciclo_enriquecido c where c.id_lead = u.id_deal order by c.ciclo desc limit 1) as nome_closer
  from univ u
),
faltam as (   -- obrigatórios da etapa atual que estão vazios no negócio
  select v.id_deal, o.campo, o.rotulo
  from valor v
  join obrig o on o.sempre or o.etapa = v.id_etapa
  where nullif(btrim(v.payload->>o.rotulo), '') is null
  group by 1, 2, 3
),
preench as (
  select f.id_deal, f.campo, f.rotulo,
    case f.campo
      when '6af3226d307c22002371c944' then 'Individual'
      when '6a8c4f1b06873300248bbff5' then 'Não identificado'
      when '699f1fb06dd7650019c8a725' then 'Não identificado'
      when '699f1fbcea4328001396ecba' then 'Não identificado'
      when '69e242a4cf6bc60013948e4e' then coalesce((select oc.nome from opcoes_closer oc join valor v on v.id_deal = f.id_deal where oc.nome = btrim(v.nome_closer)), 'Não identificado')
    end as valor
  from faltam f
)
insert into public._origem_agendamento_20261207 (id, valor, regra, campos, fonte_preenchida, so_no_banco, faltando, etapa_atual, status)
select v.id_deal,
  case v.regra when 'sdr_manual' then 'SDR manual' when 'closer_direto' then 'Closer direto' else 'Não identificado' end,
  v.regra,
  jsonb_build_object('6a4b9eefa44fd20024133ede',
      case v.regra when 'sdr_manual' then 'SDR manual' when 'closer_direto' then 'Closer direto' else 'Não identificado' end)
    || coalesce((select jsonb_object_agg(p.campo, p.valor) from preench p where p.id_deal = v.id_deal and p.valor is not null), '{}'::jsonb),
  exists (select 1 from preench p where p.id_deal = v.id_deal and p.campo = '6a8c4f1b06873300248bbff5'),
  exists (select 1 from preench p where p.id_deal = v.id_deal and p.valor is null),
  (select array_agg(p.rotulo order by p.rotulo) from preench p where p.id_deal = v.id_deal and p.valor is null),
  v.id_etapa, v.status
from valor v
on conflict (id) do nothing;

-- 3) Fonte do retroativo continua "Sem Classificação" no dashboard (4.5.4) e a coluna
--    origem_agendamento usa o valor do plano enquanto o campo do RD estiver vazio
--    (os "só no banco" e eventuais recusas do RD).

-- 3) Aplicado em 07/12/2026 (mesma transação, com dash_sincronizar(true)):
begin;
insert into public._backup_viewdefs (nome, criado_em, def)
values ('vw_funil_vendas_pre_fonte_retroativo_20261207', now(), pg_get_viewdef('public.vw_funil_vendas'::regclass, true));

create or replace view public.vw_funil_vendas as
 SELECT d.id_lead,
    d.ciclo,
    d.eh_reciclagem,
    d.eh_ciclo_atual,
    COALESCE(NULLIF(s.marca, ''::text), NULLIF(d.marca, ''::text),
        CASE
            WHEN s.id_funil = '68b84341646c55001ed64e4f'::text THEN 'Odonto Legacy'::text
            ELSE NULL::text
        END) AS marca,
    d.nome_funil,
    d.etapa_funil,
        CASE
            WHEN d.status_atual = 'Ganho'::text AND (EXISTS ( SELECT 1
               FROM dashboard_funil_teste_marca ftg
              WHERE ftg.id_funil = d.id_funil)) THEN 'Encerrado (teste)'::text
            ELSE d.status_atual
        END AS status_atual,
    d.nome_sdr,
    d.nome_closer,
        CASE
            WHEN ra.fonte_preenchida AND lower(btrim(d.fonte_macro)) = 'não identificado'::text THEN 'Sem Classificação'::text
            ELSE d.fonte_macro
        END AS fonte_macro,
    d.sub_fonte,
    d.utm_source,
    d.utm_medium,
    d.utm_campaign,
        CASE
            WHEN d.status_atual = 'Ganho'::text AND (EXISTS ( SELECT 1
               FROM dashboard_funil_teste_marca ftg
              WHERE ftg.id_funil = d.id_funil)) THEN NULL::numeric
            ELSE d.valor_contrato
        END AS valor_contrato,
    d.quantidade_unidades,
    d.motivo_perda,
    d.data_criacao_negociacao,
    d.data_criacao_original,
    d.data_novo_mql,
    d.data_tentando_contato,
    d.data_contato_efetivo,
    d.data_interesse_reuniao,
    d.data_conexao,
        CASE
            WHEN ca.corte_sdr IS NULL THEN d.data_agendamento_reuniao_sql
            ELSE LEAST(d.data_agendamento_reuniao_sql, ca.primeira_sql_sdr)
        END AS data_agendamento_reuniao_sql,
    d.data_reuniao_realizada,
    d.data_no_show,
    d.data_sal,
    d.data_oportunidade,
    d.data_comite,
    d.data_pre_contrato,
        CASE
            WHEN d.status_atual = 'Ganho'::text AND (EXISTS ( SELECT 1
               FROM dashboard_funil_teste_marca ftg
              WHERE ftg.id_funil = d.id_funil)) THEN NULL::timestamp with time zone
            WHEN d.data_venda IS NULL AND d.status_atual = 'Ganho'::text AND d.eh_ciclo_atual AND NULLIF(btrim(s.payload ->> '_closed_at'::text), ''::text)::timestamp with time zone > d.data_criacao_negociacao THEN NULLIF(btrim(s.payload ->> '_closed_at'::text), ''::text)::timestamp with time zone
            ELSE d.data_venda
        END AS data_venda,
        CASE
            WHEN d.data_perdido IS NULL AND d.status_atual = 'Perdido'::text AND d.eh_ciclo_atual AND NULLIF(btrim(s.payload ->> '_closed_at'::text), ''::text)::timestamp with time zone > d.data_criacao_negociacao THEN NULLIF(btrim(s.payload ->> '_closed_at'::text), ''::text)::timestamp with time zone
            ELSE d.data_perdido
        END AS data_perdido,
    d.nome_negociacao,
    COALESCE(o.origem_comercial, 'Inbound'::text) AS origem_comercial,
    NULLIF(btrim(s.payload ->> 'Sub-Fonte'::text), ''::text) AS sub_fonte_crm,
    s.id_etapa AS id_etapa_atual,
    COALESCE(NULLIF(NULLIF(regexp_replace(COALESCE(s.payload ->> '_valor_contrato'::text, ''::text), '[^0-9.]'::text, ''::text, 'g'::text), ''::text)::numeric, 0::numeric), d.valor_contrato) AS valor_produto,
        CASE
            WHEN upper(btrim(COALESCE(s.payload ->> 'Tipo de R1'::text, ''::text))) = 'LIVE'::text THEN 'LIVE'::text
            ELSE 'Individual'::text
        END AS tipo_r1,
    pa.data_perdido AS data_perda_anterior,
    d.ciclo > 1 AND (pa.data_perdido IS NULL OR d.data_criacao_negociacao IS NULL OR (d.data_criacao_negociacao AT TIME ZONE 'America/Sao_Paulo'::text)::date > (pa.data_perdido AT TIME ZONE 'America/Sao_Paulo'::text)::date) AS eh_resgate,
    COALESCE(NULLIF(btrim(s.payload ->> 'Origem do Agendamento'::text), ''::text), ra.valor) AS origem_agendamento,
    ca.corte_sdr AS sdr_sem_credito_desde
   FROM vw_deal_ciclo_enriquecido d
     LEFT JOIN vw_deal_origem_comercial o ON o.id_deal = d.id_lead
     LEFT JOIN deal_snapshot s ON s.id_deal = d.id_lead
     LEFT JOIN vw_deal_ciclo_enriquecido pa ON pa.id_lead = d.id_lead AND pa.ciclo = (d.ciclo - 1)
     LEFT JOIN vw_ciclo_autoagendamento ca ON ca.id_deal = d.id_lead AND ca.ciclo = d.ciclo
     LEFT JOIN _origem_agendamento_20261207 ra ON ra.id = d.id_lead
  WHERE ((d.nome_funil = ANY (ARRAY['SDR'::text, 'Closer'::text, 'Prospecção Ativa'::text, 'Odonto Scale'::text, 'Odonto Legacy'::text])) OR d.id_funil = '6a99b60d62f84e00234789da'::text OR (EXISTS ( SELECT 1
           FROM dashboard_funil_teste_marca ft
          WHERE ft.id_funil = d.id_funil AND ft.marca = d.marca AND ft.ativo))) AND (d.marca IS NOT NULL AND d.marca <> ''::text OR s.id_funil = '68b84341646c55001ed64e4f'::text) AND d.status_atual IS DISTINCT FROM 'Excluído'::text AND s.deleted_at IS NULL AND (d.nome_negociacao IS NULL OR lower(d.nome_negociacao) !~~ '%test%'::text) AND NOT (EXISTS ( SELECT 1
           FROM dashboard_deal_oculto oc
          WHERE oc.id_deal = d.id_lead AND oc.liberado_em IS NULL));

select public.dash_sincronizar(true);
commit;
