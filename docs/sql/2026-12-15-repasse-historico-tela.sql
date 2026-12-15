-- docs/sql/2026-12-15-repasse-historico-tela.sql
--
-- Leitura do histórico para a aba Repasse (gaveta "Histórico" da unidade e "Linha do
-- tempo" do negócio). Aplicado no Supabase de Expansão em 15/12/2026
-- (migration repasse_historico_tela). Só service_role lê: o navegador passa pela Edge
-- Function ler-repasse-unidades (ações historico_unidade e historico_negocio).

-- Unidade: mudanças de campo, ponto de partida do Status e negócios que entraram/saíram.
create or replace view public.vw_repasse_historico_unidade as
select 'm' || m.id::text as id, m.id_empresa, m.mudou_ate as em, m.mudou_depois_de as desde,
       m.campo, m.valor_anterior, m.valor_novo, null::text as id_deal
from public.repasse_unidade_mudanca m
union all
-- 1ª leitura do dashboard: o que a empresa já tinha quando o histórico começou
select 's' || h.id::text, h.id_empresa, h.detectado_em, null, 'inicio', null, h.status_novo, null
from public.repasse_unidade_status_hist h
where h.status_anterior is null and h.mudou_em is null
union all
select 'n' || n.id::text || 'e', n.empresa_nova, n.mudou_ate, n.mudou_depois_de, 'negocio_entrou',
       null, nullif(btrim(s.payload->>'_nome_negociacao'), ''), n.id_deal
from public.repasse_unidade_negocio_mudanca n
left join public.deal_snapshot s on s.id_deal = n.id_deal
where n.empresa_nova is not null and n.tipo in ('novo', 'trocou_empresa', 'voltou')
union all
select 'n' || n.id::text || 's', n.empresa_anterior, n.mudou_ate, n.mudou_depois_de, 'negocio_saiu',
       nullif(btrim(s.payload->>'_nome_negociacao'), ''), null, n.id_deal
from public.repasse_unidade_negocio_mudanca n
left join public.deal_snapshot s on s.id_deal = n.id_deal
where n.empresa_anterior is not null and n.tipo in ('trocou_empresa', 'removido');

comment on view public.vw_repasse_historico_unidade is
  'Histórico de uma unidade de repasse (desde 15/12/2026). Lida só pela Edge Function ler-repasse-unidades.';

-- Negócio do funil Repasse: todos os eventos (mesmo event sourcing de Vendas) + troca de unidade.
create or replace view public.vw_repasse_historico_negocio as
select 'e' || e.id_evento::text as id, e.id_deal, e.data_evento as em, e.tipo_evento as tipo,
       e.nome_etapa as etapa, e.nome_etapa_anterior as etapa_anterior, e.nome_funil as funil,
       e.responsavel, e.valor_anterior, e.valor_novo, e.motivo_perda, e.anotacao_perda
from eventos_ativos.deal_eventos e
where e.id_deal in (select s.id_deal from public.deal_snapshot s
                    where s.id_funil = '6a8ef358b82ba00020654de4' and s.deleted_at is null)
union all
select 'v' || m.id::text, m.id_deal, m.mudou_ate, 'unidade_' || m.tipo, null, null, null, null,
       coalesce(ua.unidade, ua.nome), coalesce(un.unidade, un.nome), null, null
from public.repasse_unidade_negocio_mudanca m
left join public.repasse_unidade ua on ua.id_empresa = m.empresa_anterior
left join public.repasse_unidade un on un.id_empresa = m.empresa_nova;

comment on view public.vw_repasse_historico_negocio is
  'Linha do tempo de um negócio do funil Repasse: eventos de deal_eventos (ativos) + troca de unidade. Lida só pela Edge Function ler-repasse-unidades.';

revoke all on public.vw_repasse_historico_unidade, public.vw_repasse_historico_negocio from public, anon, authenticated;
grant select on public.vw_repasse_historico_unidade, public.vw_repasse_historico_negocio to service_role;
