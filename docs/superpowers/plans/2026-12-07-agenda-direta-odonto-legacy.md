# Agenda direta do Odonto Legacy e Origem do Agendamento — plano de execução

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Criar no RD CRM o negócio de quem agenda pela página da VSL do Odonto Legacy, preencher "Origem do Agendamento" em todos os agendamentos (daqui pra frente e para trás) e fazer o dashboard separar o crédito do SDR a partir do autoagendamento.

**Architecture:** Três partes que vão ao ar em ordem: (1) dashboard — o banco calcula, por ciclo, o instante em que o lead agendou sozinho (`sdr_sem_credito_desde`) e quais eventos contam como SQL; o front só lê; (2) retroativo — tabela-plano + Edge Function em lotes noturnos; (3) distribuição — modo agendamento na regra (`distribuicao_regra.agendamento`), decidido no SQL (`distribuicao_processar`) e executado na Edge Function `distribuir-lead`.

**Tech Stack:** Postgres (Supabase de Expansão `cygxmduuwlwfbodfrlkr`, via MCP `execute_sql`/`apply_migration`), Deno Edge Functions, React 19 + TypeScript + vitest, API do RD Station CRM.

**Spec:** `docs/superpowers/specs/2026-12-07-agenda-direta-odonto-legacy-design.md` (ler inteiro antes de começar).

## Global Constraints

- Base de código: `origin/main` (o branch local `feat/distribuicao-leads` está atrás). Trabalhar num worktree **fora do OneDrive**: `git worktree add ~/ws-agenda-direta -b feat/agenda-direta-odonto-legacy origin/main`; `npm ci` lá. Verificar com `npm run build && npx vitest run` (o build de produção usa `tsc -b`).
- Corte da regra de autoagendamento: `2026-12-01 00:00` em Brasília = `'2026-12-01 03:00:00+00'`.
- Origens sem crédito de SDR: `'Autoagendamento (página)'`, `'Bot WhatsApp'`, `'Consultor IA'` (strings exatas do RD).
- Opções do campo Origem do Agendamento (`6a4b9eefa44fd20024133ede`): Autoagendamento (página), SDR manual, Bot WhatsApp, Consultor IA, Closer direto, Não identificado.
- IDs: funil SDR `69380917e00ed10014daaa62`; Novo MQL `69380917e00ed10014daaa64`; Reunião Agendada SQL do SDR `69380917e00ed10014daaa68`; No Show do SDR `6938240e1ae9c10015956c34`; Reunião Agendada SQL do Closer `69b1badfe1def700137f1b89`.
- Campos do CRM: Data da R1 `69bc10c81637fb001a9cdf50` (data), Status da R1 `69777547b3bf45001542af63`, Closer responsável `69e242a4cf6bc60013948e4e`, Tipo de R1 `6af3226d307c22002371c944`, Canal de Conexão `69cd30d825c4ee001712b661`, Fonte Macro `6a8c4f1b06873300248bbff5`, Cidade `699f1fb06dd7650019c8a725`, Estado `699f1fbcea4328001396ecba`, Marca `69600aafd006b100155e4066`.
- **Nenhum número de mês anterior a 12/2026 pode mudar.** Toda mudança de view: backup em `_backup_viewdefs`, checksum antes/depois, `REFRESH`/`dash_sincronizar(true)` quando couber.
- Coluna nova da base ao vivo = `dash_colunas()` + `COLUNAS_VENDAS`/`COLUNAS_ETAPAS` + o arquivo lido pelo teste (`docs/sql/2026-11-03-dashboard-vendas-tempo-real.sql`), com o `create or replace` de `dash_colunas` na mesma transação do `select dash_sincronizar(true)`.
- Escrita no RD de produção só nos passos marcados. Operação em massa: disjuntor desligado (`update webhook_controle set habilitado = false`), janela 20h–05h, depois `select webhook_religar()` + `habilitado = true`.
- Script com `DROP`/`DELETE` não passa pelo conector: bloco `DO` com conferências, rodado pelo Junior no SQL Editor.
- Commits em pt-BR, Conventional Commits. PR → CI verde → `gh pr merge N --merge` → conferir o `Deploy` do SHA do merge.
- Ao fim de cada parte, registrar no CLAUDE.md (seções afetadas + "Histórico de mudanças").

## Review Focus

1. **Lead do formulário que agenda minutos depois** (MQL 09:00, agendamento 09:05, mesmo dia): o MQL fica com o SDR e o SQL vai para "Sem SDR". Comparar por instante, nunca por dia. Teste em `creditoSdr.test.ts` e conferência SQL na Task 1.
2. **Negócio de autoagendamento perdido e reagendado pelo SDR num ciclo novo**: o ciclo novo mantém o SDR. Conferência SQL na Task 1.
3. **Agendamento perto da reunião, de noite ou no fim de semana**: tarefas sem prazo no passado e sem horário fora do expediente. Testes em `agendamento.test.ts` (Task 10).
4. **Filtro de SDR ativo**: card = linha da tabela para negócio com corte (nem conta em dobro, nem some). Teste em `performanceRows.test.ts` (Task 3).
5. **Modo Passagens**: SQL do SDR seguido da confirmação no Closer conta 1; No Show seguido de reagendamento conta 2. Teste em `metrics.test.ts` (Task 2).

---

## Parte 1 — Dashboard (PR 1)

### Task 1: Banco — instante do corte, SQL do agendamento e colunas novas

**Files:**
- Create: `docs/sql/2026-12-07-origem-agendamento.sql` (tudo aplicado, com as conferências no fim)
- Modify: `docs/sql/2026-11-03-dashboard-vendas-tempo-real.sql` (só a definição de `dash_colunas`, para o teste de colunas)

**Interfaces:**
- Produces (banco):
  - `event_fields_config`: linha `('Origem do Agendamento', 'mudanca_origem_agendamento', 'payload.Origem do Agendamento', true, 'config', 'Origem do Agendamento')`.
  - View `vw_ciclo_autoagendamento(id_deal text, ciclo int, corte_sdr timestamptz, origem text, fonte_corte text)`.
  - `vw_funil_vendas` + colunas no fim: `origem_agendamento text` (valor cru do campo; nulo se vazio), `sdr_sem_credito_desde timestamptz`. A coluna `data_agendamento_reuniao_sql` passa a ser `least(original, 1ª entrada na SQL do SDR ≥ corte)` nos ciclos com corte.
  - `vw_funil_etapas_v2` + colunas no fim: `credita_sdr boolean` (false quando `data_evento ≥ corte` do ciclo do evento; true no resto) e `sql_conta boolean` (true = entrada na SQL do SDR em ciclo com corte, a partir do corte; false = entrada na SQL do Closer que só confirma uma entrada na SQL do SDR do mesmo ciclo, isto é, o `mudanca_etapa` anterior do ciclo é essa entrada; nulo = regra de sempre).
  - `dash_colunas('vendas')` + `origem_agendamento`, `sdr_sem_credito_desde`; `dash_colunas('etapas')` + `credita_sdr`, `sql_conta`.

- [ ] **Step 1: Medir o antes.** Guardar num arquivo do scratchpad: `count(*)`, `count(*) filter (where status_atual='Ganho')`, `sum(valor_contrato)` e `md5(string_agg(id_lead||'|'||ciclo||'|'||coalesce(nome_sdr,'')||'|'||coalesce(data_agendamento_reuniao_sql::text,''), ',' order by id_lead, ciclo))` de `vw_funil_vendas`, separando ciclos com `data_criacao_negociacao < '2026-12-01 03:00+00'`; e contagem por mês de eventos com `id_etapa in (SDR SQL, Closer SQL)` em `vw_funil_etapas_v2`.

- [ ] **Step 2: Escrever `vw_ciclo_autoagendamento`.** Regra (a de 4.5.3 do spec), uma linha por (negócio, ciclo) com corte ≥ `'2026-12-01 03:00+00'`, só para negócios cujo `deal_snapshot.payload->>'Origem do Agendamento'` está entre as origens sem crédito:
  1. `fonte_corte = 'pagina_criou'`: existe `distribuicao_atribuicao` com `id_deal` = negócio e `deal_pronto->'agendamento'->>'acao' = 'criar'` → corte = início do ciclo que contém `recebido_em` (`data_criacao_negociacao` desse ciclo).
  2. senão `fonte_corte = 'evento'`: o último `mudanca_origem_agendamento` ativo (de `eventos_ativos.deal_eventos`) com `valor_novo` entre as origens sem crédito → corte = `data_evento` dele, no ciclo que contém essa data.
  3. senão `fonte_corte = 'sql_sdr'`: corte = 1ª entrada (`mudanca_etapa`, ativa) na SQL do SDR no ciclo atual.
  O ciclo que contém um instante = o de maior `data_criacao_negociacao` ≤ instante em `vw_deal_ciclo_enriquecido`. Ler eventos de `eventos_ativos.deal_eventos`, nunca de `public.deal_eventos`.

- [ ] **Step 3: Aplicar numa transação só:** linha de `event_fields_config`; backup das definições em `_backup_viewdefs` (`*_pre_origem_agendamento_20261207`); `vw_ciclo_autoagendamento`; `create or replace` de `vw_funil_vendas` e `vw_funil_etapas_v2` (colunas novas no fim, `left join` na view nova); `create or replace` de `dash_colunas`; `select dash_sincronizar(true)`.

- [ ] **Step 4: Conferir o depois.** Esperado: o md5 dos ciclos anteriores a 12/2026 é idêntico ao do Step 1; `select count(*) from vw_ciclo_autoagendamento` = número de negócios com Origem sem crédito e SQL do SDR em dezembro (em 07/12 era 1: o único do bot que entrou na SQL do SDR em dezembro); `vw_funil_etapas_v2` tem o mesmo número de linhas de antes; `sql_conta` não nulo só em ciclos de `vw_ciclo_autoagendamento`; `dash_estado.ultimo_erro` nulo.

- [ ] **Step 5: Conferência dos casos da Review Focus 1 e 2** com dados simulados numa transação com `rollback` (sem escrever em tabela real fora dela): (a) negócio com MQL 09:00 e evento de origem 09:05 → `data_novo_mql < sdr_sem_credito_desde`; (b) negócio com corte no ciclo 1 e ciclo 2 aberto depois → só o ciclo 1 aparece em `vw_ciclo_autoagendamento`.

- [ ] **Step 6: Commit**

```bash
git add docs/sql/2026-12-07-origem-agendamento.sql docs/sql/2026-11-03-dashboard-vendas-tempo-real.sql
git commit -m "feat(vendas): corte de crédito do SDR no autoagendamento e coluna origem_agendamento"
```

### Task 2: Front — tipos, colunas e a regra do SQL no agendamento

**Files:**
- Create: `src/lib/creditoSdr.ts`, `src/lib/creditoSdr.test.ts`
- Modify: `src/lib/funnelTypes.ts`, `src/lib/metrics.ts` (`FunnelEventRow`, `etapaPermitida`, `currentStage`), `src/lib/aoVivo/definicoes.ts`, `src/lib/metrics.test.ts`

**Interfaces:**
- Consumes: colunas da Task 1.
- Produces:
  - `FunnelRow.origem_agendamento?: string | null`, `FunnelRow.sdr_sem_credito_desde?: string | null`
  - `FunnelEventRow.credita_sdr?: boolean | null`, `FunnelEventRow.sql_conta?: boolean | null`
  - `export function sdrCreditado(row: Pick<FunnelRow, 'nome_sdr' | 'sdr_sem_credito_desde'>, quando: string | null | undefined): string | null` — `null` quando há corte e `quando ≥ corte` (comparação por instante: `Date.parse`); senão `row.nome_sdr`. `quando` nulo → `row.nome_sdr`.
  - `export function eventoCreditaSdr(e: Pick<FunnelEventRow, 'credita_sdr'>): boolean` — `e.credita_sdr !== false`.

- [ ] **Step 1: Testes que falham** em `creditoSdr.test.ts`:

```ts
const row = { nome_sdr: 'Sarah Padilha', sdr_sem_credito_desde: '2026-12-09T12:05:00+00:00' }
expect(sdrCreditado(row, '2026-12-09T12:00:00+00:00')).toBe('Sarah Padilha') // MQL 09:00 BRT
expect(sdrCreditado(row, '2026-12-09T12:05:00+00:00')).toBeNull()           // no instante do corte
expect(sdrCreditado(row, '2026-12-10T15:00:00+00:00')).toBeNull()
expect(sdrCreditado({ ...row, sdr_sem_credito_desde: null }, '2026-12-10T15:00:00+00:00')).toBe('Sarah Padilha')
expect(sdrCreditado(row, null)).toBe('Sarah Padilha')
expect(eventoCreditaSdr({ credita_sdr: false })).toBe(false)
expect(eventoCreditaSdr({ credita_sdr: null })).toBe(true)
```

  e em `metrics.test.ts` (eventos de um mesmo ciclo, modo Passagens):

```ts
// SQL do SDR (sql_conta true) + SQL do Closer que confirma (sql_conta false) → 1
// SQL do SDR, No Show, SQL do Closer (sql_conta null, ciclo com corte) → 2
// SQL do SDR sem sql_conta (ciclo sem corte) → 0, como hoje
expect(countStageEvents(eventos, 'Reunião Agendada SQL', win, { ...DEFAULT_VIEW_MODES, eventSource: 'passages' })).toBe(...)
// Funil Atual: linha com sdr_sem_credito_desde e id_etapa_atual = SQL do SDR → currentStage = 'Reunião Agendada SQL'; sem corte → null
```

- [ ] **Step 2: Rodar e ver falhar:** `npx vitest run src/lib/creditoSdr.test.ts src/lib/metrics.test.ts` → FAIL (função/campo inexistente).

- [ ] **Step 3: Implementar.** `etapaPermitida` recebe o evento inteiro (ou `sql_conta`): `sql_conta === true` → permitido; `=== false` → não; nulo → regra de hoje. `currentStage`: etapa SQL, `row.sdr_sem_credito_desde` preenchido e `id_etapa_atual` = SQL do SDR → permitido. Colunas novas em `COLUNAS_VENDAS` (`origem_agendamento`, `sdr_sem_credito_desde`) e `COLUNAS_ETAPAS` (`credita_sdr`, `sql_conta`).

- [ ] **Step 4: Rodar:** `npx vitest run` → PASS (inclusive o teste de colunas de `colecao.test.ts`).

- [ ] **Step 5: Commit** `feat(vendas): SQL do autoagendamento conta no agendamento`.

### Task 3: Crédito do SDR por etapa em todo lugar que credita SDR

**Files:**
- Modify: `src/lib/performanceRows.ts` (`buildSdrRows`), `src/lib/corridaDados.ts` + `src/hooks/useCorridaPerformance.ts` (selects ganham `sdr_sem_credito_desde`), `src/lib/perdaRows.ts` (camada SDR), `src/components/ui/StageDealsDrawer.tsx` + `src/components/ui/useStageDealsFilters.ts` (gráfico/filtro "Por SDR" da etapa), `src/lib/metrics.ts` (`noEscopoDoCiclo` e nova `recortarCreditoSdr`), as 4 páginas que montam `scoped` (`FunilVendas.tsx`, `PerformanceVendas.tsx`, `AnalisePerda.tsx`, `LinhaDoTempo.tsx`)
- Test: `src/lib/performanceRows.test.ts`, `src/lib/corridaDados.test.ts`, `src/lib/perdaRows.test.ts`, `src/lib/metrics.test.ts`

**Interfaces:**
- Consumes: `sdrCreditado`, `eventoCreditaSdr` (Task 2).
- Produces: `FunnelRow._cortadoParaSdr?: boolean` (só em memória, nunca vem da view). `export function recortarCreditoSdr(rows: FunnelRow[], sdrs: string[]): FunnelRow[]` — com `sdrs` vazio devolve `rows`; senão, para linha com corte, devolve uma cópia com toda data de etapa (`STAGE_DATE_FIELD`, `data_no_show`, `data_venda`, `data_perdido`) ≥ corte em `null` e `_cortadoParaSdr = true`. `noEscopoDoCiclo` descarta evento com `credita_sdr === false` de linha marcada.

- [ ] **Step 1: Testes que falham.**
  - `performanceRows.test.ts`: ciclo da Sarah com MQL antes do corte e SQL/Diagnóstico/SAL depois → linha "Sarah Padilha" com `mql 1, sql 0`, linha "Sem SDR" com `sql 1, rr 1, sal 1`, tanto na contagem por evento (`credita_sdr`) quanto na por data da linha; ciclo sem corte → tudo na Sarah (igual a hoje).
  - Mesmo arquivo (Review Focus 4): com `sdrs = ['Sarah Padilha']`, `recortarCreditoSdr` + cards (`countStage`/`countStageEvents` sobre o recorte) = linha da Sarah em `buildSdrRows`.
  - `corridaDados.test.ts`: SQL/RR/SAL de ciclo com corte não entram na trilha do SDR.
  - `perdaRows.test.ts`: perda em etapa SDR depois do corte cai em "Sem SDR" na perda por responsável.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar** trocando `r.nome_sdr` por `sdrCreditado(r, <data da etapa>)` em cada contagem de SDR, e por `eventoCreditaSdr(e) ? nome : null` nas contagens por evento (em `buildSdrRows`, deixar de agregar só por `dealKey` e creditar evento a evento). Nas 4 páginas, `scoped = recortarCreditoSdr(rows.filter(scope), sdrs)`.
- [ ] **Step 4: Rodar:** `npx vitest run` → PASS; `npm run build` → OK.
- [ ] **Step 5: Commit** `feat(vendas): SDR perde o crédito do que vem depois do autoagendamento`.

### Task 4: Filtro "Origem do agendamento"

**Files:**
- Modify: `src/lib/funnelTypes.ts`, `src/lib/metrics.ts` (`ScopeOptions.origensAgendamento`, `buildScopeFilter`), `src/lib/funilFilterOptions.ts`, `src/contexts/SharedFiltersContext.tsx`, `src/components/ui/FilterBar.tsx`, as 4 páginas
- Test: `src/lib/metrics.test.ts`, `src/lib/funilFilterOptions.test.ts`

**Interfaces:**
- Produces: `export function origemAgendamentoDe(r: Pick<FunnelRow, 'origem_agendamento'>): string` → valor trimado ou `'SDR manual'` quando vazio. `ScopeOptions.origensAgendamento?: string[]` (vazio = sem restrição). `funilFilterOptions` recebe e devolve `origensAgendamento` (opções vindas dos dados, cruzadas com os outros filtros, valor marcado sempre presente). Contexto: `origensAgendamento: string[]` + `setOrigensAgendamento`, persistido (`usePersisted`, chave `'origensAgendamento'`), zerado no `resetFiltros`.

- [ ] **Step 1: Testes que falham:** `origemAgendamentoDe({ origem_agendamento: null }) === 'SDR manual'`; `buildScopeFilter({ origensAgendamento: ['Autoagendamento (página)'] })` passa a linha com esse valor e barra a vazia; com `['SDR manual']` passa a vazia; `funilFilterOptions` devolve só origens com negócio no recorte.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar.** Controle na `FilterBar` = `MultiSelect` rotulado "Origem do agendamento", depois de "Tipo de R1"; entra na contagem de filtros extras do modo compacto. Passar `origensAgendamento` em todo `buildScopeFilter`/`funilFilterOptions` das 4 páginas (os mesmos lugares que já recebem `tipoR1`).
- [ ] **Step 4: Rodar:** `npx vitest run` → PASS; `npm run build` → OK.
- [ ] **Step 5: Commit** `feat(vendas): filtro de origem do agendamento`.

### Task 5: Documentar, publicar e conferir na tela

**Files:** Modify: `CLAUDE.md` (seção 3: `origem_agendamento`, `sdr_sem_credito_desde`, `vw_ciclo_autoagendamento`; seção 4: regra do autoagendamento; seção 5: filtro; histórico).

- [ ] **Step 1:** Escrever o CLAUDE.md. Commit `docs: origem do agendamento e crédito do SDR`.
- [ ] **Step 2:** `git push -u origin feat/agenda-direta-odonto-legacy`, `gh pr create --base main` (corpo em pt-BR com o checksum do Step 4 da Task 1), CI verde, `gh pr merge N --merge`, conferir `gh api "repos/growth-wescale/Dashboard-We-Scale/actions/runs?head_sha=<sha>"` com o `Deploy` verde.
- [ ] **Step 3:** Conferir na produção (Chrome, sessão do Junior): Visão Macro e Performance de nov/2026 com os mesmos números de antes; filtro "Origem do agendamento" com opções; dezembro com o negócio do bot em "Sem SDR" a partir do SQL.

---

## Parte 2 — Retroativo (depois da Parte 1 no ar)

### Task 6: Tabela-plano e Fonte do retroativo no dashboard

**Files:**
- Create: `docs/sql/2026-12-07-retroativo-origem-agendamento.sql`

**Interfaces:**
- Produces: tabela `_origem_agendamento_20261207` (RLS ligado, sem policy): `id text pk` (id do negócio), `valor text` (Origem), `regra text` (`sdr_manual`/`closer_direto`/`nao_identificado`), `campos jsonb` (`{ "<custom_field_id>": "<valor>" }` com a Origem e os obrigatórios vazios), `fonte_preenchida boolean`, `so_no_banco boolean`, `motivo_antes text`, `motivo_depois text`, `aplicado_em timestamptz`, `http int`, `resultado text`. `vw_funil_vendas.fonte_macro` = `'Sem Classificação'` quando o negócio está no plano com `fonte_preenchida`.

- [ ] **Step 1: Montar o plano** com a regra de 4.6 do spec: universo = agendou no dashboard ∪ etapa atual em {SQL e No Show do SDR, SQL e No Show da Prospecção Ativa, SQL do Scale Partner, funil do Closer}; pula quem já tem Origem; valor por `nome_sdr` em algum ciclo → SDR manual; nasceu no funil do Closer (1º `mudanca_etapa` ativo no funil do Closer, em ≥ 01/08/2026) → Closer direto; resto → Não identificado. Campos obrigatórios da etapa atual vazios (regras de `GET /custom_fields`): Tipo de R1 → Individual; Fonte Macro → Não identificado; Cidade/Estado → Não identificado; Closer responsável → `nome_closer` se estiver nas opções do campo, senão Não identificado; qualquer outro (Marca, Canal de Conexão, Temperatura, datas) → `so_no_banco = true`.
- [ ] **Step 2: Conferir:** contagens próximas do spec (≈1.108 / ≈25 / ≈410; ≈11 só no banco); nenhum `campos` sem a Origem.
- [ ] **Step 3: Aplicar a mudança de `fonte_macro` na view** (backup + checksum de `vw_funil_vendas` por `fonte_macro` idêntico antes/depois — ainda nada foi gravado no RD, então tem que ser idêntico) + `dash_sincronizar(true)`.
- [ ] **Step 4: Commit** `chore(vendas): plano do retroativo de Origem do Agendamento`.

### Task 7: Edge Function que preenche campos do plano

**Files:**
- Create: `supabase/functions/preencher-campos-rd/index.ts`, `supabase/functions/preencher-campos-rd/campos.ts`, `supabase/functions/preencher-campos-rd/campos.test.ts`

**Interfaces:**
- Produces: `POST /functions/v1/preencher-campos-rd?tabela=_origem_agendamento_20261207&max=40` → `{ processados, ok, falha, pendentes }`. Só aceita tabelas de `TABELAS`. Por negócio: `PUT /deals/:id` com `{ deal: { deal_custom_fields: [...] } }` só dos `campos` (nunca etapa/status/dono), `GET` depois, `aplicado_em` só se **todos** os campos conferirem; guarda `motivo_antes`/`motivo_depois` (motivo de perda), como `preencher-tipo-r1`. Pula `so_no_banco`.
- `campos.ts`: `export function corpoDosCampos(campos: Record<string, string>): { deal: { deal_custom_fields: { custom_field_id: string; value: string }[] } }` e `export function camposConferem(dealGet: unknown, campos: Record<string, string>): boolean`.

- [ ] **Step 1: Testes que falham** (`campos.test.ts`, rodados pelo vitest como `rd.test.ts`): corpo com 3 campos na ordem; `camposConferem` true quando o GET traz os 3 valores (formato `deal_custom_fields[].custom_field._id`), false se faltar 1.
- [ ] **Step 2: Rodar e ver falhar.**
- [ ] **Step 3: Implementar** a partir de `preencher-tipo-r1/index.ts` (mesmo `call()` com 429, mesmo registro).
- [ ] **Step 4: Rodar:** `npx vitest run supabase/functions/preencher-campos-rd` → PASS. Publicar (`deploy_edge_function`, `verify_jwt: true`).
- [ ] **Step 5: Teste com 1 negócio** do plano (perdido, fora das etapas da Closer SQL e do No Show), chamado por `pg_net` **com o disjuntor desligado e religado logo depois**: `aplicado_em` preenchido, GET no RD com os campos certos, motivo de perda igual antes/depois.
- [ ] **Step 6: Commit** `feat(rd): função que preenche campos a partir de uma tabela-plano`.

### Task 8: Rodar o retroativo numa noite

- [ ] **Step 1 (20h):** `update webhook_controle set habilitado = false`; conferir que nenhum lote antigo está agendado; criar o `pg_cron` `retro_origem_agendamento_20261207` (a cada 2 min, 1 request em voo, para sozinho quando `pendentes = 0`).
- [ ] **Step 2:** Acompanhar `count(*) filter (where aplicado_em is null and not so_no_banco)` até zerar ou sobrarem só recusas. Recusas por questionário no No Show: listar para o Junior (ele decide se desliga o questionário da etapa e roda de novo).
- [ ] **Step 3:** Tirar o cron, `select webhook_religar()`, `habilitado = true`. Conferir `automacao_rate_guard`/`rd_escrita_propria` (sem troca de dono durante a janela).
- [ ] **Step 4:** Checksum do dashboard (Task 1, Step 1) idêntico para meses < 12/2026 depois de o espelho ler as mudanças (~15 min).
- [ ] **Step 5:** Avisar o Junior para deixar o campo visível e obrigatório nas etapas de 4.1 do spec e avisar o time. No dia seguinte, conferir o primeiro negócio do bot das outras marcas na SQL do SDR (se travou com 422, tirar a obrigatoriedade só dessa etapa).

---

## Parte 3 — Distribuição e cadência (PR 2)

### Task 9: Canal de Conexão e cadência 49

**Files:**
- Modify: `supabase/functions/ajustar-marca-rd/index.ts` (`CAMPOS` + `canal_conexao: "69cd30d825c4ee001712b661"`)
- Create: `docs/sql/2026-12-07-cadencia-49-autoagendamento.sql`

- [ ] **Step 1:** Commitar a versão atual de `ajustar-marca-rd` (já publicada em 07/12 com `campo=origem_agendamento`) + `canal_conexao`; publicar; chamar `?acao=campo&campo=canal_conexao&opcao=P%C3%A1gina%20de%20agendamento`. Esperado: `criada: true`, `regras_iguais: true`.
- [ ] **Step 2:** Inserir em `cadencia_condicoes` (cadência 49, `grupo 0`, igual à condição `not_equals` da cadência 47): `campo 'Origem do Agendamento'`, `operador 'not_equals'`, `valor 'Autoagendamento (página)'`, `origem_campo 'custom_field_label'`. Conferir que entrou no histórico de configuração da cadência.
- [ ] **Step 3: Conferir o Ingresso** com 2 negócios de teste no funil SDR, marca Odonto Legacy, criados pela API com o disjuntor ligado: com Origem = Autoagendamento (página) → nenhuma execução de cadência; com Origem vazia → execução da 49 criada. Apagar os 2 negócios no RD e encerrar a execução.
- [ ] **Step 4: Commit** `feat(cadencia): autoagendamento fora da tentativa de contato do Legacy`.

### Task 10: Módulo puro do agendamento

**Files:**
- Create: `supabase/functions/distribuir-lead/agendamento.ts`, `supabase/functions/distribuir-lead/agendamento.test.ts`

**Interfaces:**
- Produces:
  - `export type TarefaAgendada = { assunto: string; tipo: 'call' | 'whatsapp'; quando: Date }`
  - `export function tarefasDeConfirmacao(agendadoEm: Date, reuniao: Date | null): TarefaAgendada[]`
  - `export function lerDataDaR1(valor: unknown): Date | null` (ISO com fuso; inválido → null)
  - `export function notaDoAgendamento(a: { reuniao: Date | null; closer: string; link: string | null; reservaId: string | null }): string`
  - `export const EXPEDIENTE = { inicio: 9, fim: 18, dias: [1, 2, 3, 4, 5] }` (horário de Brasília; seg–sex)
- Regras (spec 4.3): ligação = `agendadoEm + 1 h`; fora do expediente → 9h do próximo dia útil. WhatsApp véspera 18h. WhatsApp `reuniao − 2 h`. Reunião a menos de 3 h → só a ligação, com prazo `agendadoEm`. Lembrete com `quando ≤ agendadoEm` não entra. `reuniao` nulo → só a ligação. Tipos aceitos pela API de tarefas do RD: conferir com `GET` numa tarefa existente; se não houver `whatsapp`, usar `call` e assunto "WhatsApp: …".

- [ ] **Step 1: Testes que falham** (horários em Brasília):

```ts
// seg 15:00 agenda para qui 14:00 → [ligação seg 16:00, WhatsApp qua 18:00, WhatsApp qui 12:00]
// sex 17:30 agenda para seg 10:00 → [ligação seg 09:00 (sex 18:30 passa do expediente), WhatsApp dom 18:00, WhatsApp seg 08:00]
// ter 13:00 agenda para ter 15:30 (< 3 h) → [ligação ter 13:00]
// ter 20:00 agenda para qua 10:00 → véspera 18:00 já passou → [ligação qua 09:00, WhatsApp qua 08:00]
// reuniao null → [ligação]
expect(lerDataDaR1('2026-12-09T14:00:00-03:00')?.toISOString()).toBe('2026-12-09T17:00:00.000Z')
expect(lerDataDaR1('amanhã')).toBeNull()
```

  (A decisão "véspera e 2 h antes saem mesmo fora do expediente" é deste plano: são lembretes ao lead, e a SDR vê a tarefa na hora.)
- [ ] **Step 2: Rodar e ver falhar:** `npx vitest run supabase/functions/distribuir-lead/agendamento.test.ts`.
- [ ] **Step 3: Implementar.**
- [ ] **Step 4: Rodar** → PASS. **Step 5: Commit** `feat(distribuicao): tarefas e anotação do agendamento direto`.

### Task 11: Banco — modo agendamento na distribuição

**Files:**
- Create: `docs/sql/2026-12-07-distribuicao-agenda-direta.sql` (com testes em transação + `rollback`, no padrão de `docs/sql/2026-10-16-distribuicao-leads.sql`)

**Interfaces:**
- Produces:
  - `distribuicao_regra` + `agendamento jsonb` (nulo = regra normal) e `time_da_marca text` (nulo = a própria `marca`). `agendamento` = `{ "id_etapa_destino": "69380917e00ed10014daaa68", "origem": "Autoagendamento (página)", "tipo_r1": "Individual", "canal_conexao": "Página de agendamento", "closer_padrao": "Thaina Freitas", "campo_data": "<cf_...>", "campo_status": "<cf_...>", "campo_link": "<cf_...>", "campo_reserva": "<cf_...>", "campo_closer": "<cf_...>" }` (os `cf_` reais vêm da 1ª conversão nova do Gabriel; até lá, `null`).
  - `distribuicao_publicar_regra`: grava as duas colunas e, quando ausentes em `p`, copia da versão anterior (como `reconversao_mesmo_sdr`) — o editor da tela não apaga.
  - `distribuicao_time_da_marca` chamado com `coalesce(v_regra.time_da_marca, v_regra.marca)`.
  - `distribuicao_deals_abertos` devolve também `id_etapa`, `id_funil`, `origem_agendamento` (snapshot; para negócio ainda fora do espelho, do `deal_pronto`).
  - `distribuicao_processar`, regra com `agendamento` não nulo: `deal_pronto.agendamento` no formato de `AgendamentoPronto` (abaixo): os valores fixos vêm da configuração da regra; `reuniao`, `status`, `link`, `reserva_id`, `closer` vêm dos `campo_*` da conversão (`status` padrão `'Programado'`, `closer` padrão `closer_padrao`); `cidade`/`estado`/`fonte_macro` da conversão.
  - Tipo (em `rd.ts`, Task 12): `export type AgendamentoPronto = { acao: 'criar' | 'mover' | 'anotar'; id_deal_existente: string | null; id_etapa_destino: string; origem: string; tipo_r1: string; canal_conexao: string; reuniao: string | null; status: string; link: string | null; reserva_id: string | null; closer: string; cidade: string | null; estado: string | null; fonte_macro: string | null }`. Caso de 4.3 do spec: negócio aberto com `marca` = `marca_rd` da regra no funil SDR em etapa antes da SQL (Novo MQL, Tentando Contato, Contato Efetivo, Interesse Reunião, Conexão) ou No Show → `mover` (dono = dono atual, sem rodízio); na SQL do SDR, no funil do Closer ou adiante → `anotar`; fora disso → `criar` (rodízio do `time_da_marca`, `reconversao_mesmo_sdr = false`). `conversao_cof` e `tarefa` da regra ignorados.
  - Regra **sem** `agendamento` (as de sempre): se o lead tem negócio aberto com `marca` = `marca_rd` da regra, `origem_agendamento` entre as origens sem crédito e etapa na SQL do SDR/funil do Closer → resultado `'duplicado'`, motivo `'lead já agendou pela página (deal <id>)'`, `deal_pronto = { nota_em: <id>, nota: <texto> }`.

- [ ] **Step 1: Testes SQL que falham** (no arquivo, em `begin … rollback`): para cada caso da tabela de 4.3 do spec, `distribuicao_processar` devolve a `acao` esperada; regra normal com lead já agendado → `'duplicado'`; regra normal com lead sem agendamento → igual a hoje (comparar o `deal_pronto` de uma conversão real de novembro antes/depois, com `p_recebido_em` fixo).
- [ ] **Step 2: Aplicar** (`apply_migration`) e rodar os testes → todos ok.
- [ ] **Step 3: Commit** `feat(distribuicao): modo agendamento na regra`.

### Task 12: Edge Function — criar, mover e anotar

**Files:**
- Modify: `supabase/functions/distribuir-lead/index.ts` (`criarEFechar` desvia para `executarAgendamento` quando `deal.agendamento`; `processarConversao` trata `'duplicado'` com `nota_em`), `supabase/functions/distribuir-lead/rd.ts` (`DealPronto.agendamento`, `CF` ganha os ids da Global Constraints, `lerDealNoRd`, `atualizarDealNoRd`, `criarTarefaEm`)
- Test: `supabase/functions/distribuir-lead/rd.test.ts`, `supabase/functions/distribuir-lead/agendamento.test.ts`

**Interfaces:**
- Consumes: Task 10 e Task 11.
- Produces:
  - `export async function lerDealNoRd(token: string, id: string, f?: typeof fetch): Promise<{ ok: boolean; status: number; deal?: { userId: string | null; campos: Record<string, string | null>; idEtapa: string | null } ; erro?: string }>`
  - `export async function atualizarDealNoRd(token: string, id: string, corpo: { deal_stage_id?: string; deal_custom_fields: { custom_field_id: string; value: string }[] }, f?: typeof fetch): Promise<string | null>` (erro ou null; 429/5xx repete 2x; timeout não repete)
  - `export async function criarTarefaEm(token: string, idDeal: string, userId: string, t: TarefaAgendada, f?: typeof fetch): Promise<string | null>`
  - `export function camposDoAgendamento(ag: AgendamentoPronto, atuais: Record<string, string | null>): { custom_field_id: string; value: string }[]` — Origem sempre; Data da R1 (dia em Brasília), Status, Closer, Tipo de R1 e Canal de Conexão; Cidade/Estado/Fonte Macro só se vazios em `atuais` (valor da conversão, senão "Não identificado").
- Fluxo: `criar` = POST em Novo MQL com os campos de `camposDoAgendamento` (Origem precisa ir no POST, por causa da cadência 49) → contato (como hoje) → `atualizarDealNoRd` com `deal_stage_id` = SQL do SDR → anotação + tarefas. `mover` = `lerDealNoRd` → `atualizarDealNoRd` (etapa + campos) → anotação + tarefas para `userId` do negócio. `anotar` = `lerDealNoRd` → `atualizarDealNoRd` (só Data/Status da R1) → anotação + 1 tarefa de ligação "Lead agendou de novo pela página". 422 no PUT: `extras_erro` + Teams, negócio fica onde está. `reuniao` nula: só a ligação + aviso no Teams ("agendamento sem data da R1"). `id_deal` do registro = o negócio criado ou movido.

- [ ] **Step 1: Testes que falham** com `fetch` falso (padrão de `rd.test.ts`): `criar` faz POST com o campo de Origem e depois PUT de etapa; `mover` não faz POST; `anotar` não muda etapa; PUT 422 devolve erro sem repetir; `camposDoAgendamento` não sobrescreve Cidade preenchida.
- [ ] **Step 2: Rodar e ver falhar.** **Step 3: Implementar.** **Step 4:** `npx vitest run supabase/functions/distribuir-lead` → PASS.
- [ ] **Step 5:** Conferir que o `index.ts` publicado é igual ao do `origin/main` (`get_edge_function`) antes de publicar; publicar (`verify_jwt: false`, como hoje).
- [ ] **Step 6: Commit** `feat(distribuicao): criar, mover e anotar no agendamento direto`.

### Task 13: Teste ponta a ponta, ligar e documentar

- [ ] **Step 1:** Conferir com 1 negócio de teste (marca Teste) no funil SDR que mover para a SQL do SDR pela API não pede questionário; apagar depois.
- [ ] **Step 2:** Publicar regra de teste (evento de teste, `marca_rd` "Teste", funil de teste ou SDR com marca Teste, `modo ativo`) e mandar conversões simuladas para os 5 casos de 4.3 + "sem data" + formulário depois do agendamento. Conferir no RD: etapa, dono, campos, anotação, tarefas, sem WhatsApp da 49, sem e-mail D0, contato reaproveitado. Mover 1 deles para o No Show e conferir que a automação devolve ao SDR do ciclo (`sdr_historico_no_show`). Apagar os negócios e desligar a regra de teste.
- [ ] **Step 3:** Publicar a regra "Odonto Legacy · agenda direta" (evento `agendadiretalegacy_multistep`, `marca_rd` Odonto Legacy, `time_da_marca` 'Odonto Scale', `agendamento` com `campo_*` nulos até o Gabriel mandar os campos, `modo ativo`). Reprocessar o lead de teste de 07/12 só se o Junior pedir.
- [ ] **Step 4:** Quando chegar a 1ª conversão com os campos do Gabriel: ler os rótulos reais (`cf_…`) no payload guardado, publicar versão nova da regra com os `campo_*`, conferir o negócio criado.
- [ ] **Step 5:** CLAUDE.md (seção 3 "Distribuição de leads": modo agendamento; histórico), PR 2, merge, Deploy conferido.

---

## Self-review

- Cobertura do spec: 4.1 (Tasks 8–9), 4.2 (Task 13 Step 4), 4.3 (Tasks 10–13), 4.4 (Task 9), 4.5 (Tasks 1–5; 4.5.4 na Task 6), 4.6 (Tasks 6–8), 4.7 (ordem das partes), verificação (Steps de conferência de cada Task).
- Fora do código, com dono: complemento ao Gabriel (reserva_id, sem cancelar) — já enviado pelo Junior; obrigatoriedade do campo e aviso ao time — Junior (Task 8 Step 5).
