-- 2026-12-07 — Origem do Agendamento e crédito do SDR no autoagendamento.
-- Desenho: docs/superpowers/specs/2026-12-07-agenda-direta-odonto-legacy-design.md (4.5).
--
-- Regra (Junior, 07/12): quando o lead agenda sozinho (Origem do Agendamento =
-- "Autoagendamento (página)", "Bot WhatsApp" ou "Consultor IA") em 01/12/2026 ou
-- depois, o SDR perde o crédito de tudo que acontece daquele instante em diante
-- no ciclo (SQL, Diagnóstico, SAL, venda...). O que veio antes (ex.: o MQL de um
-- lead que a SDR já trabalhava) continua dela. Quando a própria página criou o
-- negócio, o corte é o início do ciclo. E o SQL desse ciclo conta na entrada na
-- Reunião Agendada SQL do SDR; a passagem para a do Closer que só confirma não
-- conta de novo. Nada antes de 01/12/2026 muda.
--
-- O banco calcula o instante do corte por ciclo (vw_ciclo_autoagendamento); o
-- front só lê: vw_funil_vendas.sdr_sem_credito_desde e, por evento,
-- vw_funil_etapas_v2.credita_sdr / sql_conta.
--
-- Colunas novas vão no FIM das views (CREATE OR REPLACE só aceita assim) e em
-- dash_colunas(), na MESMA transação do dash_sincronizar(true).

begin;

-- 1) Event sourcing passa a registrar mudança do campo (tipo mudanca_origem_agendamento).
insert into public.event_fields_config
  (nome_campo, tipo_evento, caminho_json, ativo, modo_processamento, label_no_payload, descricao)
select 'Origem do Agendamento', 'mudanca_origem_agendamento', 'payload.Origem do Agendamento', true, 'config',
       'Origem do Agendamento',
       'Quem agendou a R1 (SDR manual, Autoagendamento (página), ...). Base do corte de crédito do SDR no autoagendamento (07/12/2026).'
where not exists (select 1 from public.event_fields_config where tipo_evento = 'mudanca_origem_agendamento');

-- 2) Backups das definições.
insert into public._backup_viewdefs (nome, criado_em, def)
values ('vw_funil_vendas_pre_origem_agendamento_20261207', now(), pg_get_viewdef('public.vw_funil_vendas'::regclass, true)),
       ('vw_funil_etapas_v2_pre_origem_agendamento_20261207', now(), pg_get_viewdef('public.vw_funil_etapas_v2'::regclass, true));

-- 3) Instante do corte por ciclo.
--    fonte_corte:
--      pagina_criou — a distribuição criou o negócio pela página (acao = 'criar'):
--                     corte = início do ciclo (guardado 1 min antes, para o MQL da criação cair depois);
--      evento       — o campo mudou para uma origem sem crédito (último evento):
--                     corte = esse instante, ou a entrada na SQL do SDR até 5 min antes/depois,
--                     se vier antes (o PUT da página muda etapa e campo juntos);
--      sql_sdr      — valor já existia sem evento (bot, ou antes do rastreio):
--                     corte = 1ª entrada na SQL do SDR no ciclo atual.
--    Só entra ciclo cujo corte real é em 01/12/2026 00:00 (Brasília) ou depois.
create or replace view public.vw_ciclo_autoagendamento as
with cand as (
  select s.id_deal, s.payload ->> 'Origem do Agendamento' as origem
  from public.deal_snapshot s
  where s.deleted_at is null
    and s.payload ->> 'Origem do Agendamento' in ('Autoagendamento (página)', 'Bot WhatsApp', 'Consultor IA')
), ciclos as (
  select m.id_lead as id_deal, m.ciclo, m.data_criacao_negociacao as ini,
         lead(m.data_criacao_negociacao) over (partition by m.id_lead order by m.ciclo) as fim
  from public.vw_deal_ciclo_enriquecido m
  join cand c on c.id_deal = m.id_lead
), sql_sdr as (
  select e.id_deal, e.data_evento
  from eventos_ativos.deal_eventos e
  join cand c on c.id_deal = e.id_deal
  where e.tipo_evento = 'mudanca_etapa' and e.id_etapa = '69380917e00ed10014daaa68'
), pagina as (
  select distinct on (a.id_deal) a.id_deal, a.recebido_em
  from public.distribuicao_atribuicao a
  join cand c on c.id_deal = a.id_deal
  where a.deal_pronto -> 'agendamento' ->> 'acao' = 'criar'
  order by a.id_deal, a.recebido_em desc
), evento as (
  select distinct on (e.id_deal) e.id_deal, e.data_evento
  from eventos_ativos.deal_eventos e
  join cand c on c.id_deal = e.id_deal
  where e.tipo_evento = 'mudanca_origem_agendamento'
    and e.valor_novo in ('Autoagendamento (página)', 'Bot WhatsApp', 'Consultor IA')
  order by e.id_deal, e.data_evento desc
), base as (
  select c.id_deal, c.origem,
         case when p.id_deal is not null then 'pagina_criou'
              when ev.id_deal is not null then 'evento'
              else 'sql_sdr' end as fonte_corte,
         coalesce(p.recebido_em, ev.data_evento) as instante
  from cand c
  left join pagina p on p.id_deal = c.id_deal
  left join evento ev on ev.id_deal = c.id_deal
), no_ciclo as (
  select b.*, k.ciclo, k.ini, k.fim
  from base b
  join lateral (
    select k.* from ciclos k
    where k.id_deal = b.id_deal
      and (b.fonte_corte = 'sql_sdr' or k.ini <= b.instante + interval '10 minutes' or k.ciclo = 1)
    order by (b.fonte_corte <> 'sql_sdr' and k.ini > b.instante + interval '10 minutes'), k.ciclo desc
    limit 1
  ) k on true
), corte as (
  select n.*,
         case n.fonte_corte
           when 'pagina_criou' then n.ini
           when 'evento' then least(n.instante,
                  coalesce((select min(q.data_evento) from sql_sdr q
                            where q.id_deal = n.id_deal
                              and q.data_evento between n.instante - interval '5 minutes' and n.instante + interval '5 minutes'),
                           n.instante))
           else (select min(q.data_evento) from sql_sdr q
                 where q.id_deal = n.id_deal and q.data_evento >= n.ini and (n.fim is null or q.data_evento < n.fim))
         end as corte_real
  from no_ciclo n
)
select c.id_deal,
       c.ciclo,
       case when c.fonte_corte = 'pagina_criou' then c.corte_real - interval '1 minute' else c.corte_real end as corte_sdr,
       c.origem,
       c.fonte_corte,
       (select min(q.data_evento) from sql_sdr q
         where q.id_deal = c.id_deal
           and q.data_evento >= case when c.fonte_corte = 'pagina_criou' then c.corte_real - interval '1 minute' else c.corte_real end
           and (c.fim is null or q.data_evento < c.fim)) as primeira_sql_sdr
from corte c
where c.corte_real >= '2026-12-01 03:00:00+00';

comment on view public.vw_ciclo_autoagendamento is
  'Ciclos em que o lead agendou sozinho (Origem do Agendamento sem crédito de SDR) a partir de 01/12/2026: instante do corte do crédito do SDR. Ver docs/sql/2026-12-07-origem-agendamento.sql.';

-- 4) vw_funil_vendas: data do SQL no agendamento + 2 colunas no fim.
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
    d.fonte_macro,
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
    NULLIF(btrim(s.payload ->> 'Origem do Agendamento'::text), ''::text) AS origem_agendamento,
    ca.corte_sdr AS sdr_sem_credito_desde
   FROM vw_deal_ciclo_enriquecido d
     LEFT JOIN vw_deal_origem_comercial o ON o.id_deal = d.id_lead
     LEFT JOIN deal_snapshot s ON s.id_deal = d.id_lead
     LEFT JOIN vw_deal_ciclo_enriquecido pa ON pa.id_lead = d.id_lead AND pa.ciclo = (d.ciclo - 1)
     LEFT JOIN vw_ciclo_autoagendamento ca ON ca.id_deal = d.id_lead AND ca.ciclo = d.ciclo
  WHERE ((d.nome_funil = ANY (ARRAY['SDR'::text, 'Closer'::text, 'Prospecção Ativa'::text, 'Odonto Scale'::text, 'Odonto Legacy'::text])) OR d.id_funil = '6a99b60d62f84e00234789da'::text OR (EXISTS ( SELECT 1
           FROM dashboard_funil_teste_marca ft
          WHERE ft.id_funil = d.id_funil AND ft.marca = d.marca AND ft.ativo))) AND (d.marca IS NOT NULL AND d.marca <> ''::text OR s.id_funil = '68b84341646c55001ed64e4f'::text) AND d.status_atual IS DISTINCT FROM 'Excluído'::text AND s.deleted_at IS NULL AND (d.nome_negociacao IS NULL OR lower(d.nome_negociacao) !~~ '%test%'::text) AND NOT (EXISTS ( SELECT 1
           FROM dashboard_deal_oculto oc
          WHERE oc.id_deal = d.id_lead AND oc.liberado_em IS NULL));

-- 5) vw_funil_etapas_v2: crédito do SDR e SQL do agendamento por evento (2 colunas no fim).
create or replace view public.vw_funil_etapas_v2 as
 SELECT v.id_evento,
    v.id_deal,
    v.tipo_evento,
    v.id_funil,
    v.nome_funil,
    v.id_etapa,
    v.nome_etapa,
    v.nome_etapa_anterior,
    v.etapa_canonica,
    v.ordem_funil,
    v.camada,
    v.etapa_canonica_anterior,
    v.ordem_funil_anterior,
    v.marca,
    v.responsavel_bruto,
    v.responsavel,
    v.papel_responsavel,
    v.fonte_atribuicao,
    v.atribuicao_confiavel,
    v.motivo_perda,
    v.anotacao_perda,
    v.tem_anotacao_perda,
    v.valor_anterior,
    v.valor_novo,
    v.data_evento,
    v.dia,
    v.mes,
    v.origem,
    v.ciclo,
    v.nome_contato,
    v.email,
    v.telefone,
    row_number() OVER (PARTITION BY v.id_deal, v.etapa_canonica, v.mes ORDER BY v.data_evento, v.ordem_funil, v.id_evento) AS rn_deal_etapa_mes,
    row_number() OVER (PARTITION BY v.id_deal, v.etapa_canonica, v.nome_funil, v.mes ORDER BY v.data_evento, v.ordem_funil, v.id_evento) AS rn_deal_etapa_funil_mes,
    row_number() OVER (PARTITION BY v.id_deal, v.etapa_canonica, v.ciclo ORDER BY v.data_evento, v.ordem_funil, v.id_evento) AS rn_deal_etapa_ciclo,
    row_number() OVER (PARTITION BY v.id_deal ORDER BY v.data_evento, v.ordem_funil, v.id_evento) AS seq_no_deal,
    COALESCE(o.origem_comercial, 'Inbound'::text) AS origem_comercial,
    COALESCE(NULLIF(ds.marca, ''::text),
        CASE
            WHEN ds.id_funil = '68b84341646c55001ed64e4f'::text THEN 'Odonto Legacy'::text
            ELSE NULL::text
        END) AS marca_deal,
    (ca.corte_sdr IS NULL OR v.data_evento < ca.corte_sdr) AS credita_sdr,
        CASE
            WHEN ca.corte_sdr IS NULL OR v.data_evento < ca.corte_sdr THEN NULL::boolean
            WHEN v.id_etapa = '69380917e00ed10014daaa68'::text THEN true
            WHEN v.id_etapa = '69b1badfe1def700137f1b89'::text
             AND lag(v.id_etapa) OVER (PARTITION BY v.id_deal, v.ciclo ORDER BY v.data_evento, v.ordem_funil, v.id_evento) = '69380917e00ed10014daaa68'::text THEN false
            ELSE NULL::boolean
        END AS sql_conta
   FROM vw_deal_eventos_ciclo v
     LEFT JOIN vw_deal_origem_comercial o ON o.id_deal = v.id_deal
     LEFT JOIN deal_snapshot ds ON ds.id_deal = v.id_deal
     LEFT JOIN vw_ciclo_autoagendamento ca ON ca.id_deal = v.id_deal AND ca.ciclo = v.ciclo
  WHERE v.tipo_evento = 'mudanca_etapa'::text AND NOT v.eh_eco_retomada AND v.etapa_canonica IS NOT NULL AND ds.deleted_at IS NULL AND NOT (EXISTS ( SELECT 1
           FROM dashboard_deal_oculto oc
          WHERE oc.id_deal = v.id_deal AND oc.liberado_em IS NULL));

-- 6) Colunas da base ao vivo (mesma transação do dash_sincronizar).
create or replace function public.dash_colunas(p_base text)
 returns text[]
 language sql
 immutable
 set search_path to 'public'
as $function$
  select case p_base
    when 'vendas' then array[
      'id_lead', 'ciclo', 'eh_reciclagem', 'eh_ciclo_atual',
      'marca', 'nome_funil', 'etapa_funil', 'id_etapa_atual', 'status_atual',
      'nome_sdr', 'nome_closer', 'nome_negociacao',
      'fonte_macro', 'sub_fonte', 'sub_fonte_crm', 'utm_source', 'utm_medium', 'utm_campaign',
      'valor_contrato', 'quantidade_unidades', 'valor_produto', 'motivo_perda',
      'data_criacao_negociacao', 'data_criacao_original',
      'data_novo_mql', 'data_tentando_contato', 'data_contato_efetivo',
      'data_interesse_reuniao', 'data_conexao',
      'data_agendamento_reuniao_sql', 'data_reuniao_realizada', 'data_no_show',
      'data_sal', 'data_oportunidade', 'data_comite', 'data_pre_contrato',
      'data_venda', 'data_perdido', 'origem_comercial', 'tipo_r1',
      'data_perda_anterior', 'eh_resgate', 'origem_agendamento', 'sdr_sem_credito_desde']
    when 'etapas' then array[
      'id_evento', 'id_deal', 'dia', 'etapa_canonica', 'id_etapa', 'nome_funil',
      'ciclo', 'rn_deal_etapa_mes', 'marca_deal', 'origem_comercial', 'credita_sdr', 'sql_conta']
  end
$function$;

select public.dash_sincronizar(true);

commit;

-- Conferências (só leitura), comparar com a medição de antes:
--   ciclos < 12/2026: md5(id_lead|ciclo|nome_sdr|data_agendamento_reuniao_sql) idêntico,
--     exceto ciclos que aparecem em vw_ciclo_autoagendamento (diferença só em data_agendamento);
--   vw_funil_etapas_v2: mesmo número de linhas e mesmo md5(id_evento|ciclo);
--   sql_conta / credita_sdr = false só em ciclos de vw_ciclo_autoagendamento;
--   no máximo 1 linha por negócio em vw_ciclo_autoagendamento;
--   select ultimo_erro from dash_estado → nulo.
