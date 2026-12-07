# Agenda direta do Odonto Legacy e Origem do Agendamento — desenho

Data: 07/12/2026. Pedido e decisões: Junior (Expansão). Escrito pelo Claude Code.

## 1. O que é e por quê

A página https://legacy.oralunic.com.br/odonto-legacy/agendamento mostra a VSL do Odonto Legacy e
deixa o lead marcar a R1 direto na agenda da Closer da marca, a Thaina Freitas. A página já funciona
e o lead já chega ao RD Marketing com a conversão `agendadiretalegacy_multistep`, mas **nenhum
negócio é criado no RD CRM**: hoje a distribuição registra essa conversão como "sem regra"
(`distribuicao_evento_ignorado`, 1 ocorrência em 07/12, o lead de teste).

O que se quer:

1. Todo agendamento pela página vira negócio no RD CRM, com a SDR da marca (hoje a Sarah Padilha)
   confirmando a reunião antes de passá-la para a Closer.
2. O agendamento aparece nos números gerais (SQL), mas **não conta para o SDR**: quem agendou foi o
   próprio lead.
3. O Brunno consegue separar no dashboard os agendamentos por origem (SDR manual, Autoagendamento
   etc.). Para isso o campo do RD "Origem do Agendamento" passa a ser obrigatório a partir do
   agendamento, com preenchimento retroativo de todos os negócios que já agendaram.

### Objetivos

- Negócio criado (ou o negócio aberto movido) em segundos depois do agendamento, no funil do SDR,
  passando por Novo MQL e parando na Reunião Agendada SQL do SDR, com a data da R1 e a Closer.
- Tarefas de confirmação para a SDR, com data calculada pelo horário da reunião.
- Campo "Origem do Agendamento" preenchido em todo negócio que agendou, de agora em diante e para trás.
- Dashboard: filtro por origem do agendamento; regra "autoagendamento não conta para o SDR e conta
  SQL no agendamento", valendo a partir de 01/12/2026.

### Não-objetivos

- Cancelar ou remarcar pela página: a página não tem essa opção (conferido no código em 07/12). Se
  um dia tiver, a conversão já está preparada para trazer o status (ver 4.2).
- Mudar a agenda da Thaina, o MeetRox ou a página: são do Marketing (Gabriel).
- Separar o autoagendamento do bot das outras marcas do autoagendamento da VSL: os dois usam a
  mesma opção, "Autoagendamento (página)" (decisão do Junior).

### Anti-objetivos (falharia mesmo funcionando)

- **Mexer em número de mês fechado.** Nada antes de 01/12/2026 pode mudar no dashboard: nem SDR,
  nem SQL, nem Fonte, nem Corrida.
- Lead que agendou receber o WhatsApp de "tentativa de contato" (cadência 49) como se ninguém
  tivesse falado com ele.
- Criar um segundo negócio para quem já tem negócio aberto do Odonto Legacy em etapa inicial.
- Trocar o dono de negócio no RD sem querer durante o retroativo.

## 2. Restrições que já custaram caro (valem para tudo aqui)

- O RD valida **todos os campos obrigatórios da etapa em qualquer `PUT /deals/:id`**, inclusive em
  negócio perdido (422 `deal_required_custom_fields`). Etapa com questionário obrigatório recusa o
  PUT ao **mover** para ela (`REQUIRED_QUESTIONNAIRE_UNANSWERED`).
- Cada PUT gera webhook. O roteador do n8n dispara: Ingresso na cadência (negócio aberto em etapa de
  cadência), "Altera Closer" (Reunião Agendada SQL do Closer: dono = campo "Closer responsável") e
  "Altera SDR histórico" (No Show do SDR). As duas últimas não conferem se o negócio está aberto.
  Operação em massa = disjuntor desligado (`webhook_controle.habilitado = false`), janela 20h–05h,
  `webhook_religar()` depois.
- `POST /deals` com `contacts[]` sempre cria contato novo: a distribuição já resolve isso
  (`contato.ts`), reaproveitar.
- O RD não aceita PUT em `custom_fields` via `pg_net` (`_method=put` dá 404): criar opção de campo é
  pela Edge Function `ajustar-marca-rd` (`?acao=campo&campo=...`).
- Tool `execute_sql` do MCP estoura em ~30 s: lotes via `pg_cron` + `pg_net`, nunca `pg_sleep`.
- O código da `distribuir-lead` no repositório tem mudanças **não commitadas** desde 19/10
  (`index.ts`, `rd.ts`, `contato.ts`), e o branch local `feat/distribuicao-leads` está atrás do
  `origin/main` (ex.: `metrics.ts` do `main` já tem o corte do Odonto Legacy em 24/10). Partir do
  `main`; antes de mexer na função, conferir que o arquivo local é igual ao publicado
  (`get_edge_function`) e commitar essa base.

## 3. Abordagens

- **A. Regra nova na distribuição que já existe (escolhida).** A conversão já chega na
  `distribuir-lead`. Ganha uma regra própria, em "modo agendamento". Aproveita bloqueio de reenvio
  (10 min), caixa reserva contra queda da API, reconhecimento de negócio aberto por e-mail/telefone,
  contato que já existe no RD, bloqueio de leads, registro na aba Distribuição de Leads e Reprocessar.
  Custo: mexe na função que cria o lead de todas as marcas; o modo novo fica isolado por um campo da
  regra e é testado no funil de teste antes.
- B. Função nova só para o agendamento direto, alimentada pelo mesmo evento. Isolada, mas repetiria
  reconhecimento de negócio aberto, contato e registro, e a aba de distribuição não mostraria esses
  leads. Descartada.
- C. No n8n da própria página (webhook `agenda-direta` em n8n.wescale.com.br). Recebe o agendamento
  na hora, mas é a instância da We Scale, que não dá para ver nem testar daqui, fica sem registro no
  banco e repetiria toda a lógica. Descartada.

## 4. Desenho

### 4.1 Configuração do RD CRM

Já feito em 07/12:
- Campo "Origem do Agendamento" (`6a4b9eefa44fd20024133ede`, opção, oculto, não obrigatório) ganhou
  as opções **"Closer direto"** e **"Não identificado"**. Opções agora: Autoagendamento (página),
  SDR manual, Bot WhatsApp, Consultor IA, Closer direto, Não identificado.

A fazer por quem constrói:
- Opção **"Página de agendamento"** no campo "Canal de Conexão" (`69cd30d825c4ee001712b661`),
  obrigatório na Reunião Agendada SQL do SDR (adicionar `canal_conexao` em `CAMPOS` da
  `ajustar-marca-rd`).

A fazer pelo Junior, na tela do RD, **só depois do retroativo (4.6)**:
- Deixar "Origem do Agendamento" visível e obrigatório nas etapas de agendamento e seguintes:
  Reunião Agendada SQL e No Show do SDR (`69380917e00ed10014daaa68`, `6938240e1ae9c10015956c34`),
  Reunião Agendada SQL e No Show da Prospecção Ativa (`6a4678e8851c6e001fd1e6c8`,
  `6a467900c50bb4001d1e9eb2`), Reunião Agendada SQL do Scale Partner (`6a99b99218a2bb002df8ec61`)
  e todas as etapas do funil do Closer (`69b1badfe1def700137f1b89`, `69380937219fc3001702b9b7`…`bb`).
  Se ele escolher outro conjunto, o universo do retroativo muda junto.
- Avisar o time: ao agendar, o SDR marca "SDR manual".

Campos do CRM usados (ids em `net._http_response` 60246 ou `GET /custom_fields`): Data da R1
(`69bc10c81637fb001a9cdf50`, data sem hora), Status da R1 (`69777547b3bf45001542af63`), Closer
responsável (`69e242a4cf6bc60013948e4e`), Tipo de R1 (`6af3226d307c22002371c944`), Canal de Conexão,
Fonte Macro (`6a8c4f1b06873300248bbff5`), Cidade/Estado (`699f1fb0…a725`, `699f1fbc…ecba`).
**Não há campo de hora nem de link da R1 no CRM**: hora e link vão na anotação do negócio.

### 4.2 O que a conversão traz (pedido ao Gabriel em 07/12)

A página pede só nome, e-mail e telefone. Ela usa três webhooks do n8n da We Scale:
`thaina-disponibilidade`, `thaina-confirmar-reserva` (reserva na agenda e devolve `reserva_id`) e
`agenda-direta` (manda a conversão). Pedido ao Gabriel, campos do RD Marketing:

- Existentes: Cidade/Estado padrão (`city`/`state`), Marca (`cf_marca_new_0` = Odonto Legacy), Fonte
  Macro (`cf_fonte_macro_0` = Inbound), `cf_utm_*`, click ids (`cf_gclic`, `cf_gbraid`, `cf_wbraid`,
  `cf_fbclid`, `cf_fbc`, `cf_fbp`), `cf_form_name`, e, se perguntar perfil, `cf_voce_e_dentista` e
  `cf_qual_sua_relacao_com_clinicas_odontologicas_hoje`.
- A criar (texto): **Data e hora da R1** (ISO com fuso, ex. `2026-12-09T14:00:00-03:00`), **ID do
  agendamento** (= `reserva_id`), **Status da R1** (Programado/Reagendado/Cancelado), **Link da R1**,
  **Closer responsável** ("Thaina Freitas").

No payload legado da distribuição os campos chegam como `cf_<slug do rótulo>` (`normalizarPayloads`),
ex. `cf_data_e_hora_da_r1`. **Os nomes exatos só existem quando o Gabriel criar**: o construtor lê
os rótulos reais na primeira conversão nova e mapeia na regra (não fixar no código).

### 4.3 Distribuição: regra do agendamento direto

**Regra nova** para o evento `agendadiretalegacy_multistep`, publicada por `distribuicao_publicar_regra`
(versionada como as outras). Como há 1 regra vigente por chave `marca`, ela usa uma chave própria
(ex. "Odonto Legacy · agenda direta"), com `marca_rd` = "Odonto Legacy", funil SDR
(`69380917e00ed10014daaa62`) e etapa Novo MQL (`69380917e00ed10014daaa64`).

- **Quem confirma**: a SDR do time do Odonto Legacy na meta do mês (hoje a Sarah). A regra precisa
  apontar para o time de outra chave (`Odonto Scale`), não para o próprio, para acompanhar a meta
  sozinha; jeito de fazer fica com o construtor (ex. coluna `time_da_marca`).
  `reconversao_mesmo_sdr = false` para negócio novo (lead com negócio aberto em outra marca não leva
  o agendamento do Legacy para o SDR da outra marca).
- **Sem COF** (`conversao_cof` nulo: sem e-mail D0) e **sem a tarefa "Novo Lead"**.
- **Modo agendamento**: configuração na própria regra (ex. coluna jsonb `agendamento`), com etapa de
  destino (Reunião Agendada SQL do SDR), valores fixos (Origem = Autoagendamento (página), Tipo de
  R1 = Individual, Canal de Conexão = Página de agendamento, Closer padrão = Thaina Freitas) e o mapa
  de campos da conversão. Regra das outras marcas não muda em nada.
  Atenção: o editor da aba Distribuição de Leads publica a regra inteira; ele precisa preservar essa
  configuração (ou mostrar a regra como só leitura) para ninguém apagá-la editando outro campo.

**Fluxo por caso** (negócio aberto = `distribuicao_deals_abertos` por e-mail ou telefone):

| Caso | O que acontece |
|---|---|
| Sem negócio aberto do Odonto Legacy | Cria em Novo MQL (com Origem já preenchida, ver 4.4) e em seguida move para a Reunião Agendada SQL do SDR. Dono = SDR do Legacy |
| Negócio aberto do Legacy no SDR antes do agendamento (Novo MQL, Tentando Contato, Contato Efetivo, Interesse Reunião, Conexão) ou no No Show | Move esse negócio para a Reunião Agendada SQL do SDR. Dono não muda. Não cria outro. A cadência 49 em andamento é encerrada pela Limpeza (etapa fora da cadência) |
| Negócio aberto do Legacy já na Reunião Agendada SQL (SDR ou Closer) ou adiante | Não move nem cria. Atualiza Data/Status da R1 e cria anotação + 1 tarefa para o dono conferir ("lead agendou de novo pela página para dd/mm hh:mm") |
| Negócio aberto do Legacy fora do funil SDR/Closer (Prospecção Ativa, Repasse, Scale Partner, funil antigo do Legacy) | Não move (seria troca de funil, com evento lateral e, na Prospecção Ativa, origem comercial contaminada). Cria negócio novo do Legacy, como o 1º caso, com a anotação de reconversão |
| Negócio aberto só de outra marca | Cria negócio novo do Legacy (como o 1º caso) e põe a anotação de reconversão que a distribuição já faz |
| Conversão sem data da R1 (Gabriel ainda não mandou, ou falhou) | Cria/move igual, sem as tarefas de WhatsApp, só a ligação, e avisa no Teams |

Campos gravados no negócio (novo ou movido): Origem do Agendamento = Autoagendamento (página)
**sempre** (agendou pela página = autoagendamento, mesmo que o negócio já tivesse "SDR manual" de um
agendamento anterior; quem não regrava o campo é o SDR: remarcação depois de No Show mantém o valor),
Data da R1 (dia), Status da R1 = Programado (ou o status da conversão), Closer responsável (da
conversão, senão Thaina Freitas), Tipo de R1 = Individual, Canal de Conexão = Página de agendamento,
e os obrigatórios da etapa que estiverem vazios (Cidade/Estado/Fonte Macro: valor da conversão,
senão "Não identificado"). Se o PUT de mudança de etapa voltar 422, o negócio fica onde está,
o registro marca erro de extras e o Teams avisa (Reprocessar refaz).

Anotação no negócio: "Agendou a R1 pela página da VSL para dd/mm às hh:mm com <Closer>. Link: … .
ID do agendamento: … . Confirmar com o lead."

**Tarefas de confirmação** (dono do negócio; prazos em Brasília):
- Ligação de confirmação: 1 hora depois do agendamento, dentro do horário comercial; fora dele, às 9h
  do próximo dia útil (o horário comercial exato fica com o construtor, alinhado às tarefas que a
  distribuição já cria).
- WhatsApp de lembrete na véspera da reunião às 18h.
- WhatsApp de lembrete 2 horas antes da reunião.
- Reunião a menos de 3 horas do agendamento: só a ligação, com prazo imediato.
- Lembrete que já passou na hora de criar (ex. véspera 18h quando o lead marca às 20h para o dia
  seguinte): não cria.

**Conversão do formulário do Legacy depois do agendamento.** A landing do Legacy leva para a página
de agendamento com os dados já preenchidos (chave `odonto-legacy:scheduling-prefill` no código da
página), então o normal é o formulário (`odontolegacy_multistep`) chegar antes e o agendamento mover
esse negócio. Os lotes com atraso de novembro acabaram (atraso médio de 0–1 min de 26/11 a 07/12).
Se mesmo assim a conversão do formulário chegar **depois** do agendamento, a regra normal criaria um
2º negócio em Novo MQL com o WhatsApp da cadência 49. Por isso a regra do Legacy (e só ela) ganha uma
exceção estreita: lead com negócio aberto do Legacy com Origem = Autoagendamento (página) na
Reunião Agendada SQL (SDR ou Closer) ou adiante → não cria; registra como "já agendou pela página"
e põe anotação no negócio existente. Fora desse caso, segue "conversão nova = negócio novo".

**Antes de testar o fluxo real**: a Reunião Agendada SQL do SDR não pode ter questionário obrigatório
(o fluxo do bot das outras marcas já move 231 negócios para lá pela API, então provavelmente não tem),
mas o funil de teste tem outras etapas. Conferir com 1 negócio de teste no funil SDR (marca Teste),
apagado depois.

**Depois da criação** (processo do time, sem código):
- Sarah confirma e move para a Reunião Agendada SQL do Closer; a automação "Altera Closer" põe a
  Thaina como dona (por isso o Closer responsável já vem preenchido).
- Não confirmou e o lead faltou: No Show do SDR e cadência de No Show (decisão B do Junior). Se o
  lead aparecer sem ter confirmado, a Thaina move direto para Diagnóstico.
- Lead avisa que quer cancelar: No Show com motivo "Quis remarcar" (cadência de reagendamento).
- A automação de No Show devolve o negócio à Sarah: `sdr_historico_no_show` lê `nome_sdr`, que
  continua sendo o SDR do ciclo (o corte de crédito de 4.5 não apaga o nome). Conferir no teste.

### 4.4 Cadência 49 não pega o autoagendamento

A cadência 49 ("Tentativa de contato · Odonto Legacy") pega Novo MQL, Tentando Contato e Contato
Efetivo do funil SDR com Marca = Odonto Legacy. Como o negócio nasce em Novo MQL, o Ingresso mandaria
o WhatsApp do dia 1 na hora. Fica de fora com uma condição nova: "Origem do Agendamento"
`not_equals` "Autoagendamento (página)" (operador já existe em `cadencia_condicoes`). Por isso a
Origem tem de ir **no POST de criação**, não depois. O construtor confere como o Ingresso trata
`not_equals` com o campo vazio (tem de deixar passar) e o `grupo` da condição.

### 4.5 Dashboard

1. **Coluna `origem_agendamento`** em `vw_funil_vendas` (do `payload->>'Origem do Agendamento'` do
   snapshot, grão do negócio, como `tipo_r1`) e em `vw_funil_etapas_v2` (como `marca_deal`).
   **Rastrear o campo** no event sourcing (1 linha em `event_fields_config`, tipo
   `mudanca_origem_agendamento`), para a regra do item 3 saber **em que ciclo e quando** o negócio
   virou autoagendamento: o campo do snapshot é um só por negócio, e um negócio de autoagendamento
   perdido e reagendado pelo SDR num ciclo novo não pode perder o SDR do ciclo novo.
   Entra em `dash_colunas()` e `COLUNAS_VENDAS`/`COLUNAS_ETAPAS` (`src/lib/aoVivo/definicoes.ts`),
   com o `create or replace` de `dash_colunas` na mesma transação do `dash_sincronizar(true)`.
2. **Filtro "Origem do agendamento"** na `FilterBar`, multisseleção com opções vindas dos dados
   (como Fonte), persistido no `SharedFiltersContext`, cruzado em `funilFilterOptions` e aplicado em
   `buildScopeFilter` (recorta o negócio inteiro, desde o MQL, como Tipo de R1). **Vazio conta como
   "SDR manual"** (decisão do Junior).
3. **Regra do autoagendamento a partir de 01/12/2026** (corte por mês para dezembro inteiro seguir
   uma regra só; proposta aceita pelo Junior), para o ciclo em que o negócio virou Autoagendamento
   (página) — e também Bot WhatsApp e Consultor IA, que são agendamentos sem o SDR (nenhum desde
   setembro, então sem efeito hoje) — quando esse agendamento é em 01/12 ou depois. Para os negócios
   que já tinham o valor antes do rastreio começar, vale a data do agendamento do ciclo atual:
   - **O SDR perde o crédito de tudo que acontece a partir do agendamento pela página** (decisão do
     Junior, 07/12): SQL, Diagnóstico, SAL, Oportunidade, venda daquele ciclo vão para "Sem SDR". O que
     aconteceu antes continua com o SDR, no mês em que aconteceu (o MQL de um lead que a Sarah já
     trabalhava e que depois agendou sozinho). Quando a própria página cria o negócio, o corte é o
     início do ciclo, então o negócio inteiro (inclusive o MQL) fica sem SDR. Com isso, mês fechado
     nunca muda.
   - Isso troca o crédito do SDR de "por ciclo" para "por etapa": `nome_sdr` continua sendo o SDR do
     ciclo, e a view expõe o **instante do corte** por ciclo (ex. `sdr_sem_credito_desde`; nulo = sem
     corte). Todo lugar que credita etapa ao SDR aplica "etapa nesse instante ou depois → Sem SDR":
     tabelas de SDR e popup por pessoa da Performance (`performanceRows`), Corrida
     (`useCorridaPerformance`), metas por SDR, "Perda por responsável" (camada SDR) e mini-gráficos
     "Por SDR" dos pop-ups. Uma função só, testada, usada por todos. O filtro de SDR da barra também
     respeita o corte, para manter a regra de 01/10: com um SDR filtrado, card = linha da tabela.
     Abaixo de `atribuicao_manual.sdr_override` (override manual vence). Conferir se algum relatório
     fora do front (RPC/n8n) credita etapa por `nome_sdr` e listar o que fica de fora.
   - **SQL no agendamento**: conta na entrada na Reunião Agendada SQL do **SDR**. A passagem seguinte
     para a do Closer que só confirma esse agendamento não conta de novo (nem em Passagens).
     Reagendamento depois de No Show conta como SQL novo, como hoje. Vale nos três lugares que
     contam SQL: data da linha (`data_agendamento_reuniao_sql`, hoje só a etapa do Closer — conferido:
     89 negócios parados na do SDR estão com a data vazia), eventos (`idsEtapaObrigatoria` em
     `metrics.ts`) e Funil Atual (`currentStage`). Recomendado: calcular na view uma marca por evento
     ("conta como SQL") para o front só ler.
   - Antes de 01/12 nada muda: autoagendamento do bot de jul–nov segue com o SDR e com SQL no Closer
     (SQLs de autoagendamento com SDR: jul 49, ago 43, set 22, out 12, nov 7, dez 0 até 07/12).
4. **Fonte Macro do retroativo não aparece no dashboard.** Nos negócios em que o retroativo (4.6)
   preencher a Fonte Macro com "Não identificado", a view continua mostrando o que mostrava antes
   ("Sem Classificação"), lendo a tabela-plano do retroativo. Não dá para tratar "Não identificado"
   como vazio para todos: 3 negócios já têm esse valor hoje e mudariam de grupo (corrigido em 07/12;
   a primeira versão deste desenho dizia que nenhum tinha).
5. Atualizar o CLAUDE.md: seção 3 (campo `origem_agendamento`), seção 4 (regra do autoagendamento),
   seção 5 (filtro) e histórico.

### 4.6 Retroativo de "Origem do Agendamento"

**Universo** (medido em 07/12): negócio que já teve agendamento no dashboard **ou** está hoje numa
das etapas onde o campo vai ficar obrigatório (4.1). 1.788 negócios; 245 já preenchidos ficam como
estão.

**Valor** (para os vazios):
- Algum ciclo com SDR (`nome_sdr`) → **SDR manual** (~1.108).
- Sem SDR em nenhum ciclo e o negócio nasceu no funil do Closer a partir de 01/08/2026 (indicação,
  franqueado, evento) → **Closer direto** (~25).
- Sem SDR e o resto (funis legados, migrados em outubro, sem como saber) → **Não identificado** (~410).

**Campos obrigatórios vazios que vão junto no mesmo PUT** (senão o RD recusa; ~1.021 dos 1.542):
- Tipo de R1 → Individual (~1.009; o dashboard já lê vazio como Individual).
- Fonte Macro → Não identificado (~45; o dashboard continua mostrando "Sem Classificação" para eles, ver 4.5.4).
- Cidade e Estado → Não identificado (~18).
- Closer responsável → o `nome_closer` do dashboard se estiver nas opções do campo, senão Não
  identificado (~29; a opção já existe nesse campo).
- **Ficam só no banco** (~11, todos perdidos): os que também precisariam de Marca, Canal de Conexão,
  Temperatura ou datas da COF. O dashboard calcula o valor deles pela mesma regra (a coluna da view
  usa o campo do RD e, se vazio, a regra do retroativo) — o construtor decide se a regra fica na
  view para todos os vazios ou só para esses.
- **No Show (~234)**: não se sabe se o RD recusa PUT de negócio que já está na etapa com questionário.
  O lote tenta; se recusar, o Junior decide se desliga o questionário obrigatório da etapa durante a
  noite para rodar de novo. O que sobrar fica só no banco.

**Fluxo do bot das outras marcas e a obrigatoriedade.** Esse fluxo (quem montou é desconhecido; o
n8n da We Scale não é visível daqui) põe o negócio na Reunião Agendada SQL do SDR e preenche a Origem.
Se ele mover a etapa num PUT e só depois gravar a Origem, o primeiro PUT passa a falhar com 422 quando
o campo ficar obrigatório nessa etapa. Volume baixo (7 em novembro). No dia em que ligar a
obrigatoriedade, conferir o próximo negócio do bot; se travar, tirar a obrigatoriedade só dessa etapa
até o fluxo ser ajustado.

**Execução**:
- Tabela-plano `_origem_agendamento_20261207` (id, valor, campos extras, regra usada, aplicado_em,
  http, resultado), RLS ligado.
- Edge Function generalizando `preencher-tipo-r1` (vários campos por PUT, confirma por GET, só
  tabelas na lista), lotes de até 40 via `pg_cron` com a guarda de 1 request em voo.
- Numa noite (20h–05h), com o disjuntor desligado antes do primeiro PUT e religado depois do último
  (+ `webhook_religar()`). ~1 hora. Sem o disjuntor, a amostra de 07/12 mostrou: 62 dos 233
  negócios na Reunião Agendada SQL do Closer trocariam de dono, 21 no No Show do SDR também, e 119
  gerariam alerta no Teams.
- Checksum do dashboard antes/depois (`vw_funil_vendas`: linhas, ganhos, receita, contagem por
  `fonte_macro`, `tipo_r1` e por mês): nada pode mudar exceto a coluna nova.

### 4.7 Ordem de entrega

1. Opção "Página de agendamento" no Canal de Conexão.
2. Dashboard: coluna, filtro, Fonte "Não identificado" = vazio, regra de 01/12 (PR, deploy).
3. Retroativo numa noite; depois o Junior deixa o campo visível e obrigatório e avisa o time.
4. Condição na cadência 49.
5. Regra da distribuição em modo agendamento, testada no funil de teste (marca de teste) com
   conversão simulada nos 5 casos de 4.3, depois ligada para o Legacy. Para ir ao ar de verdade
   depende do Gabriel mandar os campos novos; até lá a regra cai no caso "sem data da R1".

Os passos 1–2 e 4–5 não dependem do retroativo; o 3 depende do 2 (Fonte) e precede só a
obrigatoriedade.

## 5. Fica com o construtor

- Nome da chave da regra, formato da configuração do modo agendamento e como apontar para o time do
  Legacy.
- Horário comercial da tarefa de ligação e tipo das tarefas no RD (ligação/WhatsApp).
- Onde calcular "conta como SQL" (recomendado: na view).
- Texto da anotação e das tarefas.
- Regra exata do "nasceu no Closer" (data de corte, primeiro evento do ciclo ou do negócio).

## 6. Verificação

- Testes (Deno) do modo agendamento: cálculo das tarefas (véspera, 2 h antes, menos de 3 h, fora do
  horário, lembrete no passado), escolha do caso de 4.3, montagem dos campos.
- Teste ponta a ponta no funil de teste nos 5 casos, conferindo no RD: etapa, dono, campos, anotação,
  tarefas, sem WhatsApp da cadência 49, sem e-mail D0.
- Dashboard: build + vitest; checksum de `vw_funil_vendas` idêntico antes/depois para meses < 12/2026;
  negócio criado pela página em dezembro fica todo em "Sem SDR"; negócio movido pela página mantém o
  MQL com o SDR e passa o SQL em diante para "Sem SDR"; o SQL conta no agendamento uma vez só; com
  um SDR filtrado, card = linha da tabela.
- Retroativo: 100% dos aplicados conferidos por GET; lista dos recusados com o motivo.
