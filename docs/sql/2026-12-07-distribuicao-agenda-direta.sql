-- Distribuição: modo agendamento direto (página da VSL do Odonto Legacy).
-- Spec: docs/superpowers/specs/2026-12-07-agenda-direta-odonto-legacy-design.md (4.3).
-- Aplicado em 07/12/2026 no Supabase de Expansão.
--
-- O que muda:
--  1. distribuicao_regra ganha `agendamento` (jsonb; nulo = regra de sempre) e
--     `time_da_marca` (nulo = a própria `marca`). A regra da página tem chave própria
--     ("Odonto Legacy · agenda direta") e usa o time da chave "Odonto Scale".
--  2. A decisão do agendamento sai em funções que só leem e não gravam nada
--     (distribuicao_agendamento_caso, _pronto, distribuicao_ja_agendou), testadas no fim
--     deste arquivo com `select`. distribuicao_processar só chama essas funções.
--  3. distribuicao_processar:
--     - regra com agendamento: criar (rodízio do time_da_marca, nunca o SDR de outro deal
--       aberto), mover ou anotar (negócio que já existe: dono não muda, não entra no
--       rodízio). Sem COF, sem tarefa da regra e sem anotação da regra: o deal_pronto leva
--       `agendamento` e a Edge Function faz o resto.
--     - regra de sempre da mesma marca_rd (só o Odonto Legacy tem regra de agendamento):
--       lead que já agendou pela página e está na Reunião Agendada SQL ou adiante não ganha
--       negócio novo; registra 'duplicado' e manda anotar no negócio que existe.
--     - todo o resto do texto da função fica igual (o bloco DO abaixo troca só trechos
--       conferidos, e falha se algum não for achado).
--  4. distribuicao_deals_abertos devolve também id_etapa, id_funil e origem_agendamento.
--     Para o negócio que a distribuição acabou de criar ou mover pela página, vale o que
--     ela fez enquanto o espelho não passou por ele (até 2 min depois).
--  5. distribuicao_fechar: negócio movido/anotado (sem SDR do rodízio) fica 'atribuido',
--     não 'fallback'.
--  6. distribuicao_publicar_regra grava as colunas novas e, quando ausentes no pedido,
--     copia da versão anterior (o editor da tela não apaga a configuração).
--
-- Testes: só leitura (sem gravar em tabela), no fim do arquivo. O caminho que grava
-- (distribuicao_processar) é conferido ponta a ponta com a marca de teste.

begin;

insert into public._backup_viewdefs (nome, criado_em, def)
select p.proname || '_pre_agenda_direta_20261207', now(), pg_get_functiondef(p.oid)
from pg_proc p join pg_namespace n on n.oid = p.pronamespace
where n.nspname = 'public'
  and p.proname in ('distribuicao_processar', 'distribuicao_deals_abertos', 'distribuicao_publicar_regra',
                    'distribuicao_regra_imutavel', 'distribuicao_fechar');

-- 1) colunas ------------------------------------------------------------------------
alter table public.distribuicao_regra
  add column if not exists agendamento jsonb,
  add column if not exists time_da_marca text;

comment on column public.distribuicao_regra.agendamento is
  'Modo agendamento direto (nulo = regra de sempre): id_etapa_destino, origem, tipo_r1, canal_conexao, closer_padrao, fonte_rd, campo_data/status/link/reserva/closer/fonte_macro (chaves cf_ da conversão), etapas_mover/etapas_anotar/funis_anotar (padrão: SDR/Closer).';
comment on column public.distribuicao_regra.time_da_marca is
  'Chave de marca cujo time recebe os negócios desta regra (nulo = a própria marca).';

-- trava de imutabilidade passa a cobrir as colunas novas (e reconversao_mesmo_sdr, que tinha ficado de fora)
create or replace function public.distribuicao_regra_imutavel()
 returns trigger
 language plpgsql
as $function$
begin
  if tg_op = 'DELETE' then
    raise exception 'distribuicao_regra é append-only: não apague versões';
  end if;
  if old.vigente_ate is not null then
    raise exception 'versão % da marca % já encerrada: publique uma versão nova', old.versao, old.marca;
  end if;
  if row(new.id, new.marca, new.marca_rd, new.versao, new.vigente_de, new.modo, new.evento_identificador, new.id_funil, new.id_etapa,
         new.campaign_id, new.barreira_campo, new.barreira_valores_barrados, new.responsavel_padrao_user_id, new.nome_formato,
         new.campos_extra, new.time_proprio, new.criado_por, new.criado_em, new.motivo, new.conversao_cof, new.nota_deal, new.tarefa,
         new.reconversao_mesmo_sdr, new.agendamento, new.time_da_marca)
     is distinct from
     row(old.id, old.marca, old.marca_rd, old.versao, old.vigente_de, old.modo, old.evento_identificador, old.id_funil, old.id_etapa,
         old.campaign_id, old.barreira_campo, old.barreira_valores_barrados, old.responsavel_padrao_user_id, old.nome_formato,
         old.campos_extra, old.time_proprio, old.criado_por, old.criado_em, old.motivo, old.conversao_cof, old.nota_deal, old.tarefa,
         old.reconversao_mesmo_sdr, old.agendamento, old.time_da_marca) then
    raise exception 'distribuicao_regra é imutável: só vigente_ate pode mudar (publique uma versão nova)';
  end if;
  return new;
end $function$;

-- 2) publicar ----------------------------------------------------------------------
create or replace function public.distribuicao_publicar_regra(p jsonb, p_autor text)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  v_marca text := p->>'marca';
  v_versao int;
  v_id bigint;
  v_outra text;
  k text;
  v_ag jsonb;
begin
  foreach k in array array['marca','marca_rd','modo','evento_identificador','id_funil','id_etapa','responsavel_padrao_user_id'] loop
    if nullif(btrim(coalesce(p->>k, '')), '') is null then
      raise exception 'campo obrigatório ausente: %', k;
    end if;
  end loop;
  if (p->>'modo') not in ('desligado','sombra','ativo') then
    raise exception 'modo inválido: %', p->>'modo';
  end if;
  if nullif(btrim(coalesce(p->>'conversao_cof', '')), '') is not null and (p->>'conversao_cof') !~ '^[A-Za-z0-9_-]{3,100}$' then
    raise exception 'conversao_cof inválida (use letras, números, _ ou -): %', p->>'conversao_cof';
  end if;

  perform pg_advisory_xact_lock(hashtext('distribuicao:' || v_marca));

  select marca into v_outra from public.distribuicao_regra
   where evento_identificador = p->>'evento_identificador' and vigente_ate is null and marca <> v_marca limit 1;
  if v_outra is not null then
    raise exception 'evento % já é usado pela regra vigente da marca %', p->>'evento_identificador', v_outra;
  end if;

  select coalesce(max(versao), 0) + 1 into v_versao from public.distribuicao_regra where marca = v_marca;
  if v_versao > 1 and nullif(btrim(coalesce(p->>'motivo', '')), '') is null then
    raise exception 'motivo é obrigatório para publicar uma versão nova da regra';
  end if;

  -- agendamento: ausente no pedido = mantém o da versão anterior; presente e não objeto = desliga
  if p ? 'agendamento' then
    v_ag := case when jsonb_typeof(p->'agendamento') = 'object' then p->'agendamento' end;
  else
    select r.agendamento into v_ag from public.distribuicao_regra r where r.marca = v_marca and r.versao = v_versao - 1;
  end if;
  if v_ag is not null then
    foreach k in array array['id_etapa_destino', 'origem', 'closer_padrao'] loop
      if nullif(btrim(coalesce(v_ag->>k, '')), '') is null then
        raise exception 'agendamento sem %', k;
      end if;
    end loop;
  end if;

  update public.distribuicao_regra set vigente_ate = now() where marca = v_marca and vigente_ate is null;

  insert into public.distribuicao_regra
    (marca, marca_rd, versao, vigente_de, modo, evento_identificador, id_funil, id_etapa, campaign_id,
     barreira_campo, barreira_valores_barrados, responsavel_padrao_user_id, nome_formato, campos_extra, time_proprio,
     criado_por, motivo, conversao_cof, nota_deal, tarefa, reconversao_mesmo_sdr, agendamento, time_da_marca)
  values
    (v_marca, p->>'marca_rd', v_versao, now(), p->>'modo', p->>'evento_identificador', p->>'id_funil', p->>'id_etapa', nullif(p->>'campaign_id', ''),
     nullif(p->>'barreira_campo', ''),
     coalesce((select array_agg(x) from jsonb_array_elements_text(coalesce(p->'barreira_valores_barrados', '[]'::jsonb)) x), '{}'::text[]),
     p->>'responsavel_padrao_user_id', nullif(p->>'nome_formato', ''),
     coalesce(p->'campos_extra', '{}'::jsonb),
     case when jsonb_typeof(p->'time_proprio') = 'array' and jsonb_array_length(p->'time_proprio') > 0 then p->'time_proprio' else null end,
     p_autor, nullif(p->>'motivo', ''), nullif(btrim(coalesce(p->>'conversao_cof', '')), ''),
     nullif(btrim(coalesce(p->>'nota_deal', '')), ''),
     case when jsonb_typeof(p->'tarefa') = 'object' and nullif(btrim(coalesce(p->'tarefa'->>'assunto', '')), '') is not null then p->'tarefa' else null end,
     coalesce((p->>'reconversao_mesmo_sdr')::boolean,
              (select r.reconversao_mesmo_sdr from public.distribuicao_regra r where r.marca = v_marca and r.versao = v_versao - 1), true),
     v_ag,
     case when p ? 'time_da_marca' then nullif(btrim(coalesce(p->>'time_da_marca', '')), '')
          else (select r.time_da_marca from public.distribuicao_regra r where r.marca = v_marca and r.versao = v_versao - 1) end)
  returning id into v_id;

  return jsonb_build_object('regra_id', v_id, 'versao', v_versao);
end $function$;

-- 3) negócios abertos do lead ------------------------------------------------------
create or replace function public.distribuicao_deals_abertos(p_email text, p_telefone text)
 returns jsonb
 language sql
 stable security definer
 set search_path to 'public'
as $function$
  with alvo as (
    select nullif(lower(btrim(p_email)), '') as email, public.distribuicao_tel_chave(p_telefone) as tel
  ), achados as (
    select c.id_deal, true as por_email, false as por_tel
    from alvo a join public.deal_contatos c on lower(btrim(c.email)) = a.email
    union all
    select c.id_deal, false, true
    from alvo a join public.deal_contatos c on public.distribuicao_tel_chave(c.telefone) = a.tel
    union all
    select x.id_deal, true, false
    from alvo a join public.distribuicao_atribuicao x on x.lead_email = a.email
    where x.id_deal is not null and x.resultado in ('atribuido', 'fallback')
      and not exists (select 1 from public.deal_snapshot s where s.id_deal = x.id_deal)
  ), base as (
    select id_deal, bool_or(por_email) as por_email, bool_or(por_tel) as por_tel from achados group by id_deal
  ), det as (
    select b.id_deal, b.por_email, b.por_tel,
      coalesce(nullif(s.payload->>'_nome_negociacao', ''), at.deal_pronto->>'name') as nome,
      coalesce(s.marca, at.deal_pronto->>'marca_rd') as marca,
      coalesce(s.nome_funil, fe.pipeline_nome) as funil,
      coalesce(s.nome_etapa, fe.stage_nome) as etapa,
      coalesce(s.responsavel, at.nome_sdr) as responsavel,
      coalesce((s.payload->>'_created_at')::timestamptz, at.recebido_em) as criado,
      coalesce(mv.nome_sdr, at.nome_sdr,
               case when ncf.cargo in ('SDR', 'SDR/Closer') then s.responsavel end) as nome_sdr,
      -- 07/12/2026: etapa, funil e origem do agendamento (agenda direta)
      case when ag.etapa is not null then ag.etapa else coalesce(s.id_etapa, at.deal_pronto->>'deal_stage_id') end as id_etapa,
      case when ag.etapa is not null then fa.pipeline_id else coalesce(s.id_funil, fe.pipeline_id) end as id_funil,
      case when ag.etapa is not null then ag.origem else nullif(btrim(s.payload->>'Origem do Agendamento'), '') end as origem_agendamento
    from base b
    left join public.deal_snapshot s on s.id_deal = b.id_deal
    left join lateral (select * from public.distribuicao_atribuicao x where x.id_deal = b.id_deal order by x.id desc limit 1) at on true
    left join public.rd_funis_etapas fe on fe.stage_id = at.deal_pronto->>'deal_stage_id'
    -- o que a distribuição acabou de fazer pela página vale até o espelho passar pelo negócio
    left join lateral (
      select at.deal_pronto->'agendamento'->>'id_etapa_destino' as etapa, at.deal_pronto->'agendamento'->>'origem' as origem
      where at.deal_pronto->'agendamento'->>'acao' in ('criar', 'mover')
        and at.resultado in ('atribuido', 'fallback') and at.extras_erro is null
        and (s.data_atualizacao is null or s.data_atualizacao < at.recebido_em + interval '2 minutes')
    ) ag on true
    left join public.rd_funis_etapas fa on fa.stage_id = ag.etapa
    left join lateral (select m.nome_sdr from public.mv_deal_ciclo_enriquecido m where m.id_lead = b.id_deal and m.eh_ciclo_atual limit 1) mv on true
    left join public.nome_cargo_foto ncf on ncf.nome = s.responsavel
    where (s.id_deal is null and at.id_deal is not null)
       or (s.status in ('open', 'ongoing') and s.deleted_at is null)
  )
  select coalesce(jsonb_agg(to_jsonb(det) order by criado desc nulls last), '[]'::jsonb) from det
$function$;

-- 4) decisão do agendamento (só leitura) ---------------------------------------------
-- Caso de 4.3 a partir dos negócios abertos do lead (mais recente primeiro):
--   negócio da marca na SQL do SDR ou no funil do Closer      -> anotar
--   negócio da marca no SDR antes da SQL ou no No Show         -> mover
--   nenhum dos dois (sem negócio, outra marca, outro funil)    -> criar
-- Com dois negócios da marca, anotar vence mover (o lead já tem reunião).
create or replace function public.distribuicao_agendamento_caso(p_deals jsonb, p_marca_rd text, p_cfg jsonb default '{}'::jsonb)
 returns jsonb
 language sql
 immutable
as $function$
  with cfg as (
    select
      coalesce((select array_agg(x) from jsonb_array_elements_text(p_cfg->'etapas_mover') x),
               array['69380917e00ed10014daaa64', '69380917e00ed10014daaa65', '69380917e00ed10014daaa66',
                     '6a29ca1adb44a7001fd4893c', '6a3036b47638b0001eedc614', '6938240e1ae9c10015956c34']) as mover,
      coalesce((select array_agg(x) from jsonb_array_elements_text(p_cfg->'etapas_anotar') x),
               array['69380917e00ed10014daaa68']) as anotar_etapas,
      coalesce((select array_agg(x) from jsonb_array_elements_text(p_cfg->'funis_anotar') x),
               array['69380937219fc3001702b9b5']) as anotar_funis
  ), d as (
    select t.e, t.ord,
      case when t.e->>'id_etapa' = any(c.anotar_etapas) or t.e->>'id_funil' = any(c.anotar_funis) then 'anotar'
           when t.e->>'id_etapa' = any(c.mover) then 'mover' end as acao
    from jsonb_array_elements(coalesce(p_deals, '[]'::jsonb)) with ordinality as t(e, ord)
    cross join cfg c
    where lower(btrim(coalesce(t.e->>'marca', ''))) = lower(btrim(coalesce(p_marca_rd, '')))
  )
  select coalesce(
    (select jsonb_build_object('acao', d.acao, 'id_deal_existente', d.e->>'id_deal', 'responsavel', d.e->>'responsavel',
                               'id_funil', d.e->>'id_funil')
       from d where d.acao is not null
      order by (d.acao = 'anotar') desc, d.ord
      limit 1),
    jsonb_build_object('acao', 'criar', 'id_deal_existente', null, 'responsavel', null))
$function$;

-- Negócio da marca que o lead já agendou pela página e está agendado (SQL do SDR, funil do
-- Closer): id do negócio, ou null. Usado pela regra de sempre da mesma marca_rd.
create or replace function public.distribuicao_ja_agendou(p_deals jsonb, p_marca_rd text, p_cfg jsonb default '{}'::jsonb)
 returns text
 language sql
 immutable
as $function$
  select case when c->>'acao' = 'anotar' then c->>'id_deal_existente' end
  from (
    select public.distribuicao_agendamento_caso(
      (select coalesce(jsonb_agg(e), '[]'::jsonb) from jsonb_array_elements(coalesce(p_deals, '[]'::jsonb)) e
        where e->>'origem_agendamento' = coalesce(p_cfg->>'origem', 'Autoagendamento (página)')),
      p_marca_rd, p_cfg) as c
  ) x
$function$;

-- AgendamentoPronto (tipo em supabase/functions/distribuir-lead/rd.ts): o que a Edge Function
-- precisa para criar/mover/anotar. Fixos da configuração; reunião, status, link, ID e Closer da
-- conversão (campo_* = chave cf_ do payload do RD Marketing).
create or replace function public.distribuicao_agendamento_pronto(p_cfg jsonb, p_contact jsonb, p_caso jsonb)
 returns jsonb
 language sql
 immutable
as $function$
  select jsonb_build_object(
    'acao', coalesce(p_caso->>'acao', 'criar'),
    'id_deal_existente', p_caso->>'id_deal_existente',
    'id_etapa_destino', p_cfg->>'id_etapa_destino',
    'origem', p_cfg->>'origem',
    'tipo_r1', coalesce(p_cfg->>'tipo_r1', 'Individual'),
    'canal_conexao', p_cfg->>'canal_conexao',
    'fonte_rd', p_cfg->>'fonte_rd',
    'reuniao', nullif(btrim(p_contact->>(p_cfg->>'campo_data')), ''),
    'status', coalesce(nullif(btrim(p_contact->>(p_cfg->>'campo_status')), ''), 'Programado'),
    'link', nullif(btrim(p_contact->>(p_cfg->>'campo_link')), ''),
    'reserva_id', nullif(btrim(p_contact->>(p_cfg->>'campo_reserva')), ''),
    'closer', coalesce(nullif(btrim(p_contact->>(p_cfg->>'campo_closer')), ''), p_cfg->>'closer_padrao'),
    'cidade', nullif(btrim(p_contact->>'city'), ''),
    'estado', nullif(btrim(coalesce(p_contact->>'state', p_contact->>'cf_estado')), ''),
    'fonte_macro', nullif(btrim(p_contact->>(p_cfg->>'campo_fonte_macro')), ''),
    -- funil em que o espelho viu o negócio: a Edge Function confere no RD antes de mover (revisarAcao)
    'funil_esperado', p_caso->>'id_funil')
$function$;

revoke all on function public.distribuicao_agendamento_caso(jsonb, text, jsonb) from public, anon, authenticated;
revoke all on function public.distribuicao_ja_agendou(jsonb, text, jsonb) from public, anon, authenticated;
revoke all on function public.distribuicao_agendamento_pronto(jsonb, jsonb, jsonb) from public, anon, authenticated;

-- 5) fechar ------------------------------------------------------------------------
create or replace function public.distribuicao_fechar(p_id bigint, p_id_deal text, p_erro text, p_tentativas integer)
 returns void
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
begin
  if p_id_deal is not null then
    update public.distribuicao_atribuicao
       set id_deal = p_id_deal, erro_rd = null, tentativas = coalesce(p_tentativas, tentativas),
           -- negócio movido/anotado pela página não tem SDR do rodízio e não é responsável padrão
           resultado = case when nome_sdr is null and coalesce(deal_pronto->'agendamento'->>'acao', 'criar') = 'criar'
                            then 'fallback' else 'atribuido' end
     where id = p_id;
  else
    update public.distribuicao_atribuicao
       set erro_rd = p_erro, tentativas = coalesce(p_tentativas, tentativas), resultado = 'erro'
     where id = p_id;
  end if;
end $function$;

-- 6) processar: troca só os trechos abaixo; cada um tem de existir exatamente uma vez ----
do $do$
declare
  v_def text := pg_get_functiondef('public.distribuicao_processar(jsonb,timestamptz)'::regprocedure);
  v_trocas text[][] := array[
    -- (a) variáveis novas
    array[$a$  v_bloqueio   jsonb;
begin$a$, $a$  v_bloqueio   jsonb;
  v_caso       jsonb;
  v_agenda     public.distribuicao_regra;
  v_ja         text;
begin$a$],
    -- (b) regra de agendamento nunca manda o negócio novo para o SDR de outro deal aberto
    array[$b$  if not coalesce(v_regra.reconversao_mesmo_sdr, true) and v_rec_nome is not null then$b$,
          $b$  if (not coalesce(v_regra.reconversao_mesmo_sdr, true) or v_regra.agendamento is not null) and v_rec_nome is not null then$b$],
    -- (c) caso do agendamento / lead que já agendou; time de outra chave
    array[$c$  v_time := public.distribuicao_time_da_marca(v_regra.marca, p_recebido_em);$c$,
          $c$  -- Agendamento direto (07/12/2026): docs/sql/2026-12-07-distribuicao-agenda-direta.sql
  if v_regra.agendamento is not null then
    v_caso := public.distribuicao_agendamento_caso(v_abertos, v_regra.marca_rd, v_regra.agendamento);
  else
    select * into v_agenda from public.distribuicao_regra r
     where r.vigente_ate is null and r.agendamento is not null and r.id <> v_regra.id
       and lower(btrim(r.marca_rd)) = lower(btrim(v_regra.marca_rd))
     order by r.id desc limit 1;
    if found then
      v_ja := public.distribuicao_ja_agendou(v_abertos, v_regra.marca_rd, v_agenda.agendamento);
      if v_ja is not null then
        insert into public.distribuicao_atribuicao (recebido_em, marca, evento_identificador, regra_id, lead_email, lead_uuid, lead_nome, payload, resultado, motivo, deal_pronto, reconversao)
        values (p_recebido_em, v_regra.marca, v_evento, v_regra.id, v_email, v_contact->>'uuid', v_contact->>'name', p_payload,
                'duplicado', 'lead já agendou pela página (deal ' || v_ja || ')',
                jsonb_build_object('nota_em', v_ja, 'nota',
                  'O lead converteu de novo (' || v_evento || ') depois de agendar a R1 pela página. Não foi criado outro negócio: conferir com ele por aqui.'),
                v_reconv)
        returning id into v_id;
        return jsonb_build_object('atribuicao_id', v_id, 'resultado', 'duplicado', 'motivo', 'lead já agendou pela página (deal ' || v_ja || ')',
                                  'marca', v_regra.marca, 'regra_id', v_regra.id, 'modo', v_regra.modo, 'nota_em', v_ja);
      end if;
    end if;
  end if;

  v_time := public.distribuicao_time_da_marca(coalesce(v_regra.time_da_marca, v_regra.marca), p_recebido_em);$c$],
    -- (d) mover/anotar: negócio que já existe, dono não muda, fora do rodízio
    array[$d$  if v_rec_nome is not null then
    v_nome := v_rec_nome;$d$,
          $d$  if v_caso->>'acao' in ('mover', 'anotar') then
    select n.user_id into v_user from public.nome_cargo_foto n
     where n.nome = v_caso->>'responsavel' and n.user_id is not null limit 1;
    v_nome := null;
    v_resultado := case when v_regra.modo = 'sombra' then 'simulado' else 'atribuido' end;
    v_motivo := case v_caso->>'acao'
      when 'mover' then 'agendou pela página: move o deal ' || (v_caso->>'id_deal_existente') || ' para a Reunião Agendada SQL'
      else 'agendou pela página: o deal ' || (v_caso->>'id_deal_existente') || ' já estava agendado, só anota' end;
    v_cont_out := '{}'::jsonb;
  elsif v_rec_nome is not null then
    v_nome := v_rec_nome;$d$],
    -- (e) deal_pronto da regra de agendamento: sem COF, sem tarefa e sem anotação da regra
    array[$e$  insert into public.distribuicao_atribuicao
    (recebido_em$e$,
          $e$  if v_regra.agendamento is not null then
    v_deal := v_deal || jsonb_build_object('conversao_cof', null, 'tarefa', null, 'nota', null,
      'agendamento', public.distribuicao_agendamento_pronto(v_regra.agendamento, v_contact, v_caso));
  end if;

  insert into public.distribuicao_atribuicao
    (recebido_em$e$]
  ];
  i int;
  v_n int;
begin
  for i in 1 .. array_length(v_trocas, 1) loop
    v_n := (length(v_def) - length(replace(v_def, v_trocas[i][1], ''))) / length(v_trocas[i][1]);
    if v_n <> 1 then
      raise exception 'distribuicao_processar: trecho % achado % vezes (esperado 1)', i, v_n;
    end if;
    v_def := replace(v_def, v_trocas[i][1], v_trocas[i][2]);
  end loop;
  execute v_def;
end $do$;

commit;

-- 8) reabrir (aplicado em seguida, migration distribuicao_agenda_direta_reabrir) ---------
-- Agendamento em que o PUT da etapa falhou: o negócio existe (id_deal), ficou onde estava e
-- extras_erro começa com "etapa:". O Reprocessar refaz como "mover" sobre esse negócio
-- (agendaDireta.ts para no erro da etapa, sem anotação nem tarefas, então refazer não duplica).
create or replace function public.distribuicao_reabrir(p_id bigint)
 returns jsonb
 language plpgsql
 security definer
 set search_path to 'public'
as $function$
declare
  a public.distribuicao_atribuicao;
  v_deal jsonb;
begin
  select * into a from public.distribuicao_atribuicao where id = p_id;
  if not found then raise exception 'registro % não existe', p_id; end if;
  if not (a.resultado = 'erro'
          or (a.resultado in ('atribuido','fallback') and a.id_deal is null)
          or (a.deal_pronto ? 'agendamento' and a.id_deal is not null and a.extras_erro like 'etapa:%')) then
    raise exception 'registro % não está em erro nem preso sem deal (%, deal %)', p_id, a.resultado, coalesce(a.id_deal, '-');
  end if;
  v_deal := a.deal_pronto;
  if v_deal ? 'agendamento' and a.id_deal is not null then
    v_deal := jsonb_set(v_deal, '{agendamento}', (v_deal->'agendamento') || jsonb_build_object(
      'acao', case when v_deal->'agendamento'->>'acao' = 'anotar' then 'anotar' else 'mover' end,
      'id_deal_existente', a.id_deal));
  end if;
  return jsonb_build_object('atribuicao_id', a.id, 'marca', a.marca, 'regra_id', a.regra_id, 'nome_sdr', a.nome_sdr, 'user_id', a.user_id,
                            'tentativas', a.tentativas, 'payload', a.payload, 'deal', v_deal);
end $function$;

-- 7) testes (só leitura) -------------------------------------------------------------
-- Todas as linhas têm de sair com ok = true (23 em 07/12/2026, depois da migration
-- distribuicao_agenda_direta_funil_esperado, que pôs o funil visto no espelho no agendamento).
with
sdr_novo   as (select '{"id_deal":"d-novo","marca":"Odonto Legacy","id_funil":"69380917e00ed10014daaa62","id_etapa":"69380917e00ed10014daaa64","responsavel":"Sarah Padilha"}'::jsonb j),
sdr_noshow as (select '{"id_deal":"d-ns","marca":"Odonto Legacy","id_funil":"69380917e00ed10014daaa62","id_etapa":"6938240e1ae9c10015956c34","responsavel":"Sarah Padilha"}'::jsonb j),
sdr_sql    as (select '{"id_deal":"d-sql","marca":"Odonto Legacy","id_funil":"69380917e00ed10014daaa62","id_etapa":"69380917e00ed10014daaa68","responsavel":"Sarah Padilha","origem_agendamento":"Autoagendamento (página)"}'::jsonb j),
closer     as (select '{"id_deal":"d-clo","marca":"Odonto Legacy","id_funil":"69380937219fc3001702b9b5","id_etapa":"qualquer","responsavel":"Thaina Freitas","origem_agendamento":"SDR manual"}'::jsonb j),
pa         as (select '{"id_deal":"d-pa","marca":"Odonto Legacy","id_funil":"outro-funil","id_etapa":"x","responsavel":"Vanessa"}'::jsonb j),
outra      as (select '{"id_deal":"d-out","marca":"Eletrovias","id_funil":"69380917e00ed10014daaa62","id_etapa":"69380917e00ed10014daaa65","responsavel":"Xayane"}'::jsonb j),
casos(teste, obtido, esperado) as (
  select 'sem negócio aberto: criar', public.distribuicao_agendamento_caso('[]', 'Odonto Legacy')->>'acao', 'criar'
  union all select 'Legacy no Novo MQL do SDR: mover', public.distribuicao_agendamento_caso((select jsonb_build_array(j) from sdr_novo), 'Odonto Legacy')->>'acao', 'mover'
  union all select 'mover leva o id do negócio', public.distribuicao_agendamento_caso((select jsonb_build_array(j) from sdr_novo), 'Odonto Legacy')->>'id_deal_existente', 'd-novo'
  union all select 'Legacy no No Show: mover', public.distribuicao_agendamento_caso((select jsonb_build_array(j) from sdr_noshow), 'Odonto Legacy')->>'acao', 'mover'
  union all select 'Legacy na SQL do SDR: anotar', public.distribuicao_agendamento_caso((select jsonb_build_array(j) from sdr_sql), 'Odonto Legacy')->>'acao', 'anotar'
  union all select 'Legacy no funil do Closer: anotar', public.distribuicao_agendamento_caso((select jsonb_build_array(j) from closer), 'Odonto Legacy')->>'acao', 'anotar'
  union all select 'Legacy fora do SDR/Closer: criar', public.distribuicao_agendamento_caso((select jsonb_build_array(j) from pa), 'Odonto Legacy')->>'acao', 'criar'
  union all select 'só outra marca: criar', public.distribuicao_agendamento_caso((select jsonb_build_array(j) from outra), 'Odonto Legacy')->>'acao', 'criar'
  union all select 'mover e anotar juntos: anotar', public.distribuicao_agendamento_caso((select jsonb_build_array(a.j, b.j) from sdr_novo a, sdr_sql b), 'Odonto Legacy')->>'id_deal_existente', 'd-sql'
  union all select 'marca sem diferença de caixa', public.distribuicao_agendamento_caso((select jsonb_build_array(j) from sdr_novo), ' odonto legacy ')->>'acao', 'mover'
  union all select 'etapas configuráveis (funil de teste)', public.distribuicao_agendamento_caso(
      '[{"id_deal":"t1","marca":"Teste","id_funil":"6abf2318dca0200020ff065d","id_etapa":"6abf2318dca0200020ff065f"}]', 'Teste',
      '{"etapas_mover":["6abf2318dca0200020ff065f"],"etapas_anotar":["6abf237651c2d6002056f0b2"],"funis_anotar":[]}')->>'acao', 'mover'
  union all select 'já agendou pela página e está na SQL', public.distribuicao_ja_agendou((select jsonb_build_array(j) from sdr_sql), 'Odonto Legacy'), 'd-sql'
  union all select 'agendado pelo SDR não conta como página', coalesce(public.distribuicao_ja_agendou((select jsonb_build_array(j) from closer), 'Odonto Legacy'), 'null'), 'null'
  union all select 'página mas ainda antes da SQL não conta', coalesce(public.distribuicao_ja_agendou((select jsonb_build_array(j || '{"origem_agendamento":"Autoagendamento (página)"}') from sdr_novo), 'Odonto Legacy'), 'null'), 'null'
  union all select 'sem negócio: não agendou', coalesce(public.distribuicao_ja_agendou('[]', 'Odonto Legacy'), 'null'), 'null'
),
cfg as (select '{"id_etapa_destino":"69380917e00ed10014daaa68","origem":"Autoagendamento (página)","tipo_r1":"Individual","canal_conexao":"Página de agendamento","closer_padrao":"Thaina Freitas","fonte_rd":"6b170f67a04d61001f4a9fe7","campo_data":"cf_data_r1","campo_status":"cf_status_r1","campo_link":"cf_link_r1","campo_reserva":"cf_reserva","campo_closer":"cf_closer"}'::jsonb c),
cheio as (select public.distribuicao_agendamento_pronto((select c from cfg),
  '{"cf_data_r1":"2026-12-09T14:00:00-03:00","cf_link_r1":"https://meet/x","cf_reserva":"r1","cf_closer":"Douglas","city":"Manaus","state":"AM"}',
  '{"acao":"mover","id_deal_existente":"d-novo"}') p),
vazio as (select public.distribuicao_agendamento_pronto((select c from cfg), '{}', null) p),
prontos(teste, obtido, esperado) as (
  select 'pronto: ação e negócio', (select p->>'acao' || '|' || (p->>'id_deal_existente') from cheio), 'mover|d-novo'
  union all select 'pronto: reunião, link, ID e Closer da conversão', (select concat_ws('|', p->>'reuniao', p->>'link', p->>'reserva_id', p->>'closer') from cheio), '2026-12-09T14:00:00-03:00|https://meet/x|r1|Douglas'
  union all select 'pronto: status padrão Programado', (select p->>'status' from cheio), 'Programado'
  union all select 'pronto: fixos da regra', (select concat_ws('|', p->>'id_etapa_destino', p->>'origem', p->>'tipo_r1', p->>'canal_conexao', p->>'fonte_rd') from cheio), '69380917e00ed10014daaa68|Autoagendamento (página)|Individual|Página de agendamento|6b170f67a04d61001f4a9fe7'
  union all select 'pronto: cidade e estado da conversão', (select concat_ws('|', p->>'cidade', p->>'estado') from cheio), 'Manaus|AM'
  union all select 'pronto vazio: criar, Closer padrão, sem data', (select concat_ws('|', p->>'acao', p->>'closer', coalesce(p->>'reuniao', 'null')) from vazio), 'criar|Thaina Freitas|null'
  union all select 'mover leva o funil visto no espelho', public.distribuicao_agendamento_pronto((select c from cfg), '{}', public.distribuicao_agendamento_caso((select jsonb_build_array(j) from sdr_novo), 'Odonto Legacy'))->>'funil_esperado', '69380917e00ed10014daaa62'
  union all select 'criar não tem funil esperado', coalesce((select p->>'funil_esperado' from vazio), 'null'), 'null'
)
select teste, obtido, esperado, obtido is not distinct from esperado as ok from casos
union all
select teste, obtido, esperado, obtido is not distinct from esperado from prontos;
