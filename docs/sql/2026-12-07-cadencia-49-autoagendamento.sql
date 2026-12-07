-- Cadência 49 (Tentativa de contato · Odonto Legacy) deixa de fora os negócios
-- criados pela página de agendamento (agenda direta Odonto Legacy).
-- Aplicado em 07/12/2026 no Supabase de Expansão.
--
-- Por que pela FONTE do negócio, e não pelo campo "Origem do Agendamento":
-- a 1ª tentativa foi a condição `Origem do Agendamento not_equals
-- Autoagendamento (página)` (id 239). O Ingresso da cadência (n8n, motor antigo,
-- cadencia.motor_condicoes_v2() = false) trata campo personalizado VAZIO como
-- falha da condição: um negócio de teste com o campo vazio ficou fora da
-- cadência, e quase todo negócio novo nasce com o campo vazio. A condição 239
-- foi apagada às 19:48:59 UTC, 13 min depois de criada; nenhum negócio real da
-- Odonto Legacy chegou nessa janela.
--
-- A fonte do negócio (source_id) é campo nativo do RD e o Ingresso já trata
-- fonte vazia como "diferente": é a mesma regra da cadência 47 (piloto Clara,
-- condição 238), e 33 negócios sem fonte entraram na 47 depois dela.
--
-- Fonte criada no RD (POST /deal_sources): "Autoagendamento (página)",
-- id 6b170f67a04d61001f4a9fe7. A distribuição manda essa fonte no POST /deals
-- dos negócios criados pela página: `"deal_source": {"_id": "..."}` no topo do
-- corpo, ao lado de "deal" (conferido: o negócio de teste D nasceu com ela).

insert into public.cadencia_condicoes (cadencia_id, campo, operador, valor, origem_campo, grupo)
values (49, 'Fonte do autoagendamento pela página (fica fora)', 'not_equals',
        '6b170f67a04d61001f4a9fe7', 'source_id', 0);
-- id 240

-- Conferência (07/12/2026, negócios de teste no funil SDR, Novo MQL, Marca Odonto Legacy):
--   D  6b170f82d369bc001f5f9c6d  com a fonte nova   -> não entrou na 49
--   E  6b170f82963957001d52297f  sem fonte          -> entrou na 49
select e.deal_id, e.deal_name, e.status, e.entrou_em
from public.cadencia_execucoes e
where e.cadencia_id = 49
  and e.deal_id in ('6b170f82d369bc001f5f9c6d', '6b170f82963957001d52297f');
