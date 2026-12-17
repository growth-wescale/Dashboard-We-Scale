# Relatório Clara × bot — plano de construção

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Página `/relatorios/clara` que diz se a Clara (IA de atendimento) é claramente melhor que o bot, para todas as marcas juntas, com veredito oficial em 16/02/2027.

**Architecture:** Uma view nova no Supabase de Expansão (`vw_clara_lead`) diz, por negócio, quem abriu a conversa e se o lead já existia. O navegador junta isso com as bases ao vivo já carregadas (`useFunilVendas`, `useFunilEventos`), e módulos puros em `src/lib/relatorioClara/` fazem a classificação, a estatística e o veredito. A página segue o visual do relatório da marca.

**Tech Stack:** React 19 + TypeScript + Vite, Supabase (PostgREST, role anon), vitest. Sem biblioteca de gráfico (SVG à mão, como no resto do app).

**Spec:** `docs/superpowers/specs/2026-12-17-relatorio-clara-vs-bot-design.md`

## Global Constraints

- Marcas com Clara (nomes como chegam nas bases ao vivo, já com apelido): `Eletrovias`, `Inpot`, `Lisô Laser`, `B2Case`, `Viva`, `Oral Unic`. Termômetro: `Odonto Scale` (rótulo "Odonto Legacy").
- Só `origem_comercial = 'Inbound'`, `ciclo = 1`, com `data_novo_mql`, sem "Duplicado" (`ehDuplicado` de `src/lib/relatorioMarca.ts`), sem `status_atual = 'Encerrado (teste)'` e sem motivo "Registro de teste".
- Lead novo = sem outro negócio do mesmo e-mail ou telefone nos 365 dias antes da criação.
- Datas e dias sempre em Brasília (`toLocalDate`). Comparações de corte por instante (timestamp), maturação e semanas por dia.
- `INICIO_CLARA` = 2026-12-15 00:00 (Brasília). Janela da decisão = MQL de 2026-12-15 a 2027-02-08 (inclusive). Data da decisão = 2027-02-16.
- "Antes" = 90 dias antes do `fimBot` da marca; Eletrovias começa em 2026-11-04 (1ª sessão LIVE).
- Régua principal SQL em 7 dias; trava reunião realizada (Diagnóstico) em 21 dias; um lead só entra numa régua quando `somarDias(mqlDia, N) < hoje`.
- Veredito com 90% unilateral (z = 1,2816). Nenhuma palavra provisória antes de 4 semanas amadurecidas de MQL da Clara.
- Textos da tela em pt-BR simples, sem jargão de estatística ("faixa de confiança", não "IC").
- Pasta do repositório principal está no OneDrive: trabalhar neste worktree (`~/ws-wt-relatorio-clara`), `node_modules` é link para `~/ws-dashboard-build/node_modules`.
- A view não expõe telefone, nome, e-mail, texto de conversa nem anotação.

## Review Focus

1. MQL perto da meia-noite UTC: `2026-12-15T02:30:00Z` é 14/12 em Brasília e fica na transição/antes, não no grupo Clara. Teste na Task 3.
2. Grupo (marca × canal) com leads da Clara e nenhum do bot: sai do peso, sem dividir por zero, e é contado em `semComparacao`. Teste na Task 4.
3. Nenhum lead da Clara amadurecido ainda (situação de hoje até 22/12): a página mostra "Parcial · ainda sem lead amadurecido", sem `NaN`. Teste na Task 5.
4. Evento de SQL anterior ao MQL (dado fora de ordem ou de outro ciclo): ignorado; vale o 1º SQL do ciclo 1 com dia ≥ dia do MQL. Teste na Task 3.
5. Negócio Inbound sem linha na view (ex.: sem disparo nenhum) vira `sem_abertura`, não some nem quebra. Teste na Task 3.

---

### Task 1: View `vw_clara_lead`

**Files:**
- Create: `docs/sql/2026-12-17-vw-clara-lead.sql`

**Interfaces:**
- Produces: view `public.vw_clara_lead`, legível pelo role anon, colunas
  `id_deal text, criado_em timestamptz, aberto_por text ('clara'|'bot'|'nenhum'), aberto_em timestamptz, motivo_sem_abertura text, tinha_negocio_antes boolean, handoff_em timestamptz, handoff_motivo text, ligacao_ia_em timestamptz`.

- [ ] **Step 1: Escrever o SQL no arquivo**

Escopo: `deal_snapshot` com `deleted_at is null` e `(payload->>'_created_at')::timestamptz >= '2026-08-01'`. Regras (o OR no join de contato levou 35 s; as duas junções separadas, 0,45 s):

```sql
create or replace view public.vw_clara_lead as
with escopo as (
  select s.id_deal, (s.payload->>'_created_at')::timestamptz as criado_em
  from deal_snapshot s
  where s.deleted_at is null and (s.payload->>'_created_at')::timestamptz >= '2026-08-01'
),
contato as materialized (
  select c.id_deal,
         nullif(lower(btrim(c.email)), '') as email,
         nullif(public.distribuicao_tel_chave(c.telefone), '') as tel,
         (s.payload->>'_created_at')::timestamptz as criado_em
  from deal_contatos c join deal_snapshot s on s.id_deal = c.id_deal and s.deleted_at is null
),
tel_comum as (  -- telefone de placeholder (mesma chave em mais de 5 negócios) não identifica ninguém
  select tel from contato where tel is not null group by tel having count(distinct id_deal) > 5
),
anterior as (
  select a.id_deal from contato a
  join contato b on b.email = a.email and b.id_deal <> a.id_deal
   and b.criado_em < a.criado_em and b.criado_em >= a.criado_em - interval '365 days'
  where a.criado_em >= '2026-08-01'
  union
  select a.id_deal from contato a
  join contato b on b.tel = a.tel and b.id_deal <> a.id_deal
   and b.criado_em < a.criado_em and b.criado_em >= a.criado_em - interval '365 days'
  where a.criado_em >= '2026-08-01' and a.tel not in (select tel from tel_comum)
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
tarefas as (
  select t.deal_id,
    min(t.created_at_rd) filter (where t.subject ilike 'Hand-off Clara%') as handoff_em,
    (array_agg(t.subject order by t.created_at_rd) filter (where t.subject ilike 'Hand-off Clara%'))[1] as handoff_titulo,
    min(t.created_at_rd) filter (where t.subject ilike '%agendada por IA%') as ligacao_ia_em
  from db_tarefas_sdr t join escopo e on e.id_deal = t.deal_id
  where t.subject ilike 'Hand-off Clara%' or t.subject ilike '%agendada por IA%'
  group by t.deal_id
)
select e.id_deal, e.criado_em,
  case when p.clara_em is not null then 'clara' when b.enviado_em is not null then 'bot' else 'nenhum' end as aberto_por,
  coalesce(p.clara_em, b.enviado_em) as aberto_em,
  case when p.clara_em is null and b.enviado_em is null
       then coalesce(p.primeiro_motivo, 'sem cadência') end as motivo_sem_abertura,
  exists (select 1 from anterior a where a.id_deal = e.id_deal) as tinha_negocio_antes,
  t.handoff_em,
  nullif(btrim(split_part(t.handoff_titulo, 'Humano:', 2)), '') as handoff_motivo,
  t.ligacao_ia_em
from escopo e
left join disp p on p.deal_id = e.id_deal
left join bot b on b.deal_id = e.id_deal
left join tarefas t on t.deal_id = e.id_deal;

comment on view public.vw_clara_lead is
  'Relatório Clara × bot: por negócio, quem abriu a conversa no WhatsApp, se o lead já existia (e-mail/telefone, 365 dias) e as tarefas da Clara. Ver docs/sql/2026-12-17-vw-clara-lead.sql.';
grant select on public.vw_clara_lead to anon, authenticated;
```

O arquivo também traz, comentadas no fim, as conferências do Step 3.

- [ ] **Step 2: Aplicar** pelo conector do Supabase (`apply_migration`, projeto `cygxmduuwlwfbodfrlkr`, nome `vw_clara_lead`). Só `create or replace view` + `comment` + `grant`; nada de `drop`.

- [ ] **Step 3: Conferir**

Rodar e anotar no arquivo:
- `explain analyze select * from vw_clara_lead;` → Execution Time < 1.500 ms (o anon tem 3 s de limite).
- Contagem por mês de criação × `aberto_por` × `tinha_negocio_antes` para as 6 marcas (join com `deal_snapshot.marca`). Esperado: dezembro com `clara` dominante desde 15/12; `tinha_negocio_antes` entre 5% e 30% em todo mês. Se algum mês passar de 40%, investigar a chave de telefone antes de seguir.
- 3 negócios de teste da Clara de 10/12 (`6b1a98961855f2002537cbdf`): `aberto_por = 'clara'` e `handoff_motivo` preenchido.
- Leitura como anon: `curl` em `<VITE_SUPABASE_VENDAS_URL>/rest/v1/vw_clara_lead?select=id_deal&limit=1` com a chave anon do `.env` → 200 com 1 linha.

- [ ] **Step 4: Commit**

```bash
git add docs/sql/2026-12-17-vw-clara-lead.sql docs/superpowers/specs/2026-12-17-relatorio-clara-vs-bot-design.md docs/superpowers/plans/2026-12-17-relatorio-clara-vs-bot.md
git commit -m "feat(relatorios): view vw_clara_lead para o relatório Clara × bot"
```

---

### Task 2: Constantes dos cortes

**Files:**
- Create: `src/constants/claraCortes.ts`
- Test: `src/constants/claraCortes.test.ts`

**Interfaces:**
- Produces:
  - `MARCAS_CLARA: readonly ['Eletrovias','Inpot','Lisô Laser','B2Case','Viva','Oral Unic']`, `type MarcaClara`
  - `interface CorteMarca { marca: string; inicioAntes: string; fimBot: string; inicioClara: string }` (ISO com `-03:00`)
  - `CORTES_CLARA: readonly CorteMarca[]` (as 6 marcas)
  - `CORTE_TERMOMETRO: CorteMarca` (`Odonto Scale`, fimBot = inicioClara = `2026-12-04T00:00:00-03:00`)
  - `INICIO_CLARA = '2026-12-15T00:00:00-03:00'`, `JANELA_DECISAO = { de: '2026-12-15', ate: '2027-02-08' }`, `DATA_DECISAO = '2027-02-16'`
  - `VERSOES_CLARA: readonly { dia: string; rotulo: string }[]`
  - `DIAS_SQL = 7`, `DIAS_REUNIAO = 21`, `MIN_SEMANAS = 4`, `MIN_LEADS_MARCA = 30`, `Z_UNILATERAL_90 = 1.2816`

Valores de `fimBot`: Eletrovias `2026-12-02T15:37:00-03:00`, Inpot `2026-12-04T04:22:00-03:00`, Lisô Laser `2026-12-04T23:02:00-03:00`, B2Case `2026-12-04T23:54:00-03:00`, Viva `2026-12-05T00:40:00-03:00`, Oral Unic `2026-12-15T00:00:00-03:00`. `inicioClara` = `INICIO_CLARA` em todas. `inicioAntes` = fimBot − 90 dias, exceto Eletrovias = `2026-11-04T00:00:00-03:00`. Versões: `2026-12-08` "Prompt comum + fichas", `2026-12-10` "Abertura corrigida, texto v4", `2026-12-15` "v5 (referência) + Oral Unic e Viva".

- [ ] **Step 1: Teste** `claraCortes.test.ts`: para cada corte, `Date.parse(inicioAntes) < Date.parse(fimBot) <= Date.parse(inicioClara)`; `CORTES_CLARA.map(c => c.marca)` igual a `MARCAS_CLARA`; inicioAntes da Inpot = `2026-09-05T04:22:00-03:00`.
- [ ] **Step 2:** `npx vitest run src/constants/claraCortes.test.ts` → FAIL (módulo não existe).
- [ ] **Step 3:** Escrever o módulo (cabeçalho explicando que as datas do Maicon só mudam `fimBot`).
- [ ] **Step 4:** Mesmo comando → PASS.
- [ ] **Step 5:** `git commit -m "feat(relatorios): cortes da Clara por marca"`.

---

### Task 3: Classificação dos leads

**Files:**
- Create: `src/lib/relatorioClara/leads.ts`
- Test: `src/lib/relatorioClara/leads.test.ts`

**Interfaces:**
- Consumes: `CorteMarca`, `DIAS_SQL`, `DIAS_REUNIAO` (Task 2); `eventsInStage`, `toWindow`, `DEFAULT_VIEW_MODES`, `type FunnelEventRow` (`metrics.ts`); `ehDuplicado`, `somarDias` (`relatorioMarca.ts`); `toLocalDate` (`dateUtils.ts`).
- Produces:
  - `interface ClaraLeadRow` = colunas da view (Task 1), datas como `string | null`.
  - `type Canal = 'Meta · formulário' | 'Meta · anúncio' | 'Google' | 'Outros'`
  - `canalEntrada(utmSource: string | null | undefined, utmMedium: string | null | undefined): Canal`
  - `type Grupo = 'bot' | 'clara' | 'fora'`
  - `type MotivoFora = 'nao_novo' | 'transicao' | 'bot_depois_do_corte' | 'sem_abertura' | 'clara_no_antes'`
  - `interface LeadClara { row: FunnelRow; marca: string; canal: Canal; mqlDia: string; grupo: Grupo; motivoFora: MotivoFora | null; sqlDia: string | null; diagDia: string | null; sql7: boolean | null; diag21: boolean | null; noShow: boolean; handoffMotivo: string | null; ligacaoIa: boolean }`
  - `classificarLeads(input: { rows: FunnelRow[]; eventos: FunnelEventRow[]; clara: ClaraLeadRow[]; cortes: readonly CorteMarca[]; hoje: string }): LeadClara[]`

Regras:
- `canalEntrada` (minúsculas, sem espaços nas pontas): source `instagram`/`facebook` com medium `paid_social` → `Meta · formulário`; source `meta`/`ig`/`fb`/`instagram`/`facebook` (outros mediums) → `Meta · anúncio`; `google`/`adwords` → `Google`; o resto (inclusive vazio) → `Outros`.
- Entra só linha da marca de algum corte, Inbound, `ciclo === 1`, com `data_novo_mql`, sem duplicado, sem teste (`status_atual === 'Encerrado (teste)'` ou motivo normalizado `registro de teste`) e com MQL ≥ `inicioAntes` da marca. As demais não voltam.
- Ordem das regras: `tinha_negocio_antes` → `fora/nao_novo`; MQL < fimBot → `bot` se `aberto_por = 'bot'`, `fora/clara_no_antes` se `'clara'`, senão `fora/sem_abertura`; fimBot ≤ MQL < inicioClara → `fora/transicao`; MQL ≥ inicioClara → `clara` se `'clara'`, `fora/bot_depois_do_corte` se `'bot'`, senão `fora/sem_abertura`. Sem linha na view = `'nenhum'`.
- `sqlDia`: menor `dia` entre `eventsInStage(eventos, 'Reunião Agendada SQL', toWindow(), { ...DEFAULT_VIEW_MODES, eventSource: 'passages' })` do mesmo `id_deal`, `ciclo === 1` e `dia >= mqlDia` (o mesmo para `diagDia` com `'Diagnóstico'`). Indexar os eventos por deal uma vez (Map), não filtrar por lead.
- `sql7 = somarDias(mqlDia, 7) < hoje ? (sqlDia !== null && sqlDia <= somarDias(mqlDia, 7)) : null`; `diag21` igual com 21.
- `noShow = row.data_no_show != null`; `ligacaoIa = ligacao_ia_em != null`.

- [ ] **Step 1: Testes** em `leads.test.ts`, com linhas e eventos montados à mão (helper `linha(over)` e `evento(over)`):
  - `canalEntrada('Instagram', 'paid_social') === 'Meta · formulário'`; `canalEntrada('meta', 'instagram_stories') === 'Meta · anúncio'`; `canalEntrada('ig', 'pago') === 'Meta · anúncio'`; `canalEntrada('google', 'm') === 'Google'`; `canalEntrada(null, null) === 'Outros'`.
  - Inpot, MQL `2026-11-20T15:00:00Z`, view `bot` → `grupo 'bot'`.
  - Inpot, MQL `2026-12-16T15:00:00Z`, view `clara` → `grupo 'clara'`; com view `bot` → `fora/bot_depois_do_corte`; sem linha na view → `fora/sem_abertura` (Review Focus 5).
  - Eletrovias, MQL `2026-12-05T15:00:00Z` → `fora/transicao`.
  - MQL `2026-12-15T02:30:00Z` (= 14/12 em Brasília), Inpot, view `clara` → `fora/transicao`, `mqlDia === '2026-12-14'` (Review Focus 1).
  - `tinha_negocio_antes = true` → `fora/nao_novo` mesmo com view `clara`.
  - Eletrovias com MQL em `2026-10-20` → não volta (antes do início da LIVE).
  - `ciclo 2`, Prospecção Ativa, "Duplicado", "Encerrado (teste)" → não voltam.
  - SQL do Closer (`id_etapa '69b1badfe1def700137f1b89'`) 3 dias depois do MQL, `hoje` 10 dias depois → `sql7 === true`; SQL no funil do SDR (`'69380917e00ed10014daaa68'`, sem `sql_conta`) → `sql7 === false`; SQL 8 dias depois → `false`; `hoje` 5 dias depois do MQL → `sql7 === null`.
  - Evento de SQL com `dia` 2 dias antes do MQL e outro 2 dias depois → `sqlDia` = o de depois (Review Focus 4); evento de `ciclo 2` ignorado.
- [ ] **Step 2:** `npx vitest run src/lib/relatorioClara/leads.test.ts` → FAIL.
- [ ] **Step 3:** Implementar `leads.ts`.
- [ ] **Step 4:** Mesmo comando → PASS.
- [ ] **Step 5:** `git commit -m "feat(relatorios): classificação bot × Clara por lead"`.

---

### Task 4: Estatística do veredito

**Files:**
- Create: `src/lib/relatorioClara/estatistica.ts`
- Test: `src/lib/relatorioClara/estatistica.test.ts`

**Interfaces:**
- Consumes: `Z_UNILATERAL_90` (Task 2).
- Produces:
  - `interface Estrato { chave: string; marca: string; nBot: number; xBot: number; nClara: number; xClara: number; fi: number }`
  - `sobredispersao(semanas: readonly { n: number; x: number }[]): number`
  - `interface Diferenca { diferenca: number; inferior: number; superior: number; nBot: number; nClara: number; taxaBot: number; taxaClara: number; semComparacao: { estratos: number; leadsClara: number } }`
  - `diferencaAjustada(estratos: readonly Estrato[], z?: number, fatorClara?: number): Diferenca | null` (`null` quando nenhum estrato tem `nBot ≥ 1` e `nClara ≥ 1`)

Algoritmo (a assinatura não o determina):
- `sobredispersao`: só semanas com `n ≥ 1`; `p = Σx/Σn`; se semanas < 4 ou `p ∈ {0, 1}` → 1; senão `χ² = Σ (x − n·p)² / (n·p·(1−p))`, resultado `max(1, χ²/(W−1))`.
- `diferencaAjustada`: estratos válidos = `nBot ≥ 1 && nClara ≥ 1`; os outros vão para `semComparacao`. Peso `w = nClara / Σ nClara(válidos)`. `D = Σ w·(xClara/nClara − xBot/nBot)`. Variância com proporção suavizada `p̃ = (x + 0,5)/(n + 1)`: `V = Σ w²·fi·[p̃B(1−p̃B)/nBot + p̃C(1−p̃C)/(nClara·fatorClara)]` (`fatorClara` padrão 1). `inferior = D − z√V`, `superior = D + z√V`, `z` padrão `Z_UNILATERAL_90`. `taxaBot`/`taxaClara` = médias ponderadas pelo mesmo `w` (taxa do bot "no mix da Clara").

- [ ] **Step 1: Testes**:
  - `sobredispersao` com 6 semanas `{n:100, x:10}` → 1; com semanas `{n:100,x:5},{n:100,x:20},{n:100,x:5},{n:100,x:20}` → `> 3`; com 3 semanas → 1.
  - Um estrato `nBot 1000, xBot 100, nClara 400, xClara 80, fi 1` → `diferenca ≈ 0,10` (toBeCloseTo 3 casas), `inferior > 0`.
  - Mesmo estrato com `nClara 40, xClara 8` → `inferior < 0 < superior`.
  - `fi 4` deixa a faixa 2× mais larga que `fi 1` (`(superior − inferior)` razão ≈ 2).
  - Mix: estratos A (`nBot 500, xBot 150, nClara 50, xClara 15`) e B (`nBot 500, xBot 10, nClara 450, xClara 9`) → `diferenca ≈ 0` (sem o ajuste daria negativo).
  - Estrato com `nBot 0, nClara 12` fica fora do peso e entra em `semComparacao` `{ estratos: 1, leadsClara: 12 }` (Review Focus 2); só estratos assim → `null`.
  - `fatorClara 4` estreita a faixa em relação a `fatorClara 1`.
- [ ] **Step 2:** `npx vitest run src/lib/relatorioClara/estatistica.test.ts` → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** PASS.
- [ ] **Step 5:** `git commit -m "feat(relatorios): diferença ajustada e faixa de confiança do relatório Clara"`.

---

### Task 5: Montagem do relatório

**Files:**
- Create: `src/lib/relatorioClara/montar.ts`
- Test: `src/lib/relatorioClara/montar.test.ts`

**Interfaces:**
- Consumes: Tasks 2–4.
- Produces:
  - `type Palavra = 'melhor' | 'pior' | 'atencao' | 'nao_da_para_dizer'`
  - `interface Regua { bot: number | null; clara: number | null }` (taxas 0–1)
  - `interface RelatorioClaraDados {
      fase: 'parcial' | 'oficial'; hoje: string; diasParaDecisao: number;
      semanasAmadurecidas: number; dataQuatroSemanas: string;
      sql: Diferenca | null; reuniao: Diferenca | null;
      palavra: Palavra | null;               // null = não mostrar (parcial com < 4 semanas)
      projecao: 'conclui' | 'nao_conclui' | 'nao_esta_a_frente' | null;
      reguas: { sql7: Regua; reuniao21: Regua; noShow: Regua; medianaDiasSql: Regua };
      amadurecendo: { clara: number; bot: number };
      porMarca: { marca: string; fimBot: string; nBot: number; nClara: number; taxaBot: number | null; taxaClara: number | null; diferenca: number | null; poucoDado: boolean }[];
      semanal: { semana: string; bot: { n: number; taxa: number | null }; clara: { n: number; taxa: number | null } }[];
      versoes: { dia: string; rotulo: string }[];
      caminho: { abertos: number; handoff: number; handoffPorMotivo: { motivo: string; n: number }[]; ligacaoIa: number; sql7: number };
      fora: { botDepoisDoCorte: number; semAbertura: number; transicao: number; naoNovo: number };
      termometro: { antes: number | null; depois: number | null; nAntes: number; nDepois: number };
      conferenciaFormulario: Diferenca | null;  // só Eletrovias, canal 'Meta · formulário'
      leads: { bot: LeadClara[]; clara: LeadClara[]; foraDepois: LeadClara[] };  // para os pop-ups
    }`
  - `montarRelatorioClara(input: { rows: FunnelRow[]; eventos: FunnelEventRow[]; clara: ClaraLeadRow[]; hoje: string }): RelatorioClaraDados`

Regras:
- `fase = hoje >= DATA_DECISAO ? 'oficial' : 'parcial'`. No oficial, o grupo Clara do veredito usa só MQL dentro de `JANELA_DECISAO`; o resto da página usa tudo.
- Estratos = `marca|canal`, contando só leads amadurecidos da régua. `fi` do estrato = `sobredispersao` das semanas (seg–dom, pelo `mqlDia`) do bot daquela marca, na régua correspondente.
- Semana amadurecida da Clara = semana com algum lead do grupo Clara cujo domingo + 7 dias < `hoje`. `dataQuatroSemanas` = domingo da 4ª semana (seg–dom) contando a de 15/12 + 8 dias (= `2027-01-18`).
- `palavra`: `null` se `fase === 'parcial' && semanasAmadurecidas < MIN_SEMANAS`; senão: `sql.inferior > 0 && reuniao && reuniao.superior < 0` → `'atencao'`; `sql.inferior > 0` → `'melhor'`; `sql.superior < 0` → `'pior'`; senão `'nao_da_para_dizer'` (também quando `sql === null`).
- `projecao` (só no parcial, com `sql`): `diferenca <= 0` → `'nao_esta_a_frente'`; senão `fatorClara = leadsClaraEsperados / nClaraAmadurecidos`, onde `leadsClaraEsperados` = leads Clara (amadurecidos ou não) desde 15/12 ÷ dias decorridos × 56; recalcular com `diferencaAjustada(estratos, z, fatorClara)` → `inferior > 0` ? `'conclui'` : `'nao_conclui'`.
- `porMarca.poucoDado = nClara < MIN_LEADS_MARCA` (leads amadurecidos 7 d).
- `semanal`: semanas de `inicioAntes` mais antigo até hoje; taxa só com leads amadurecidos; `taxa: null` sem nenhum.
- `noShow` = SQL com no-show ÷ SQL (leads amadurecidos com `sql7`); `medianaDiasSql` = mediana de `sqlDia − mqlDia` entre os `sql7 === true`.
- `termometro`: `classificarLeads` com `[CORTE_TERMOMETRO]`; antes = grupo `bot`; depois = `fora/bot_depois_do_corte`; taxa SQL 7d de cada.

- [ ] **Step 1: Testes**:
  - Base só com bot (nenhum lead Clara) e `hoje = '2026-12-17'` → `fase 'parcial'`, `sql === null`, `palavra === null`, `reguas.sql7.clara === null`, nenhum `NaN` em `JSON.stringify` (Review Focus 3).
  - Com `hoje = '2027-01-10'` e 3 semanas amadurecidas → `palavra === null`; com `hoje = '2027-01-20'` → `palavra !== null`.
  - Cenário sintético 8 semanas, bot 15% e Clara 30% com 300 leads Clara → `palavra === 'melhor'`; Clara 15% → `'nao_da_para_dizer'`; Clara 5% → `'pior'`; Clara 30% de SQL com reunião 2% contra 10% do bot → `'atencao'`.
  - `hoje = '2027-02-20'`: lead Clara com MQL em `2027-02-10` não entra em `sql.nClara` (fora da janela), mas entra em `semanal`.
  - `dataQuatroSemanas === '2027-01-18'` e `diasParaDecisao` em `2026-12-17` = 61.
  - `caminho.handoffPorMotivo` agrupa `"Pediu valor"` ×2 e `"erro técnico"` ×1, ordenado por `n` decrescente.
- [ ] **Step 2:** `npx vitest run src/lib/relatorioClara/montar.test.ts` → FAIL.
- [ ] **Step 3:** Implementar.
- [ ] **Step 4:** PASS e `npx vitest run src/lib/relatorioClara` inteiro PASS.
- [ ] **Step 5:** `git commit -m "feat(relatorios): montagem do relatório Clara × bot"`.

---

### Task 6: Hook, página, rota e cartão

**Files:**
- Create: `src/hooks/useClaraLeads.ts`, `src/pages/RelatorioClara.tsx`
- Modify: `src/App.tsx` (rota estática `/relatorios/clara` antes de `/relatorios/:slug`, mesmo envoltório de `PrivateRoute`/`AcessoProvider`/`PortaoDeAcesso`/`GuardaRota pathname="/relatorios"`/`ErrorBoundary scope="/relatorios/clara"`/`Suspense`, componente lazy), `src/pages/Relatorios.tsx` (cartão "Clara × bot" na seção "Relatórios do dashboard", antes dos relatórios de marca, com botão Abrir em nova guia e a frase "Decide se a Clara fica: veredito oficial em 16/02/2027.")

**Interfaces:**
- Consumes: `montarRelatorioClara`, `ClaraLeadRow` (Tasks 3 e 5); `useFunilVendas('Inbound')`, `useFunilEventos({ enabled: true, origem: 'Inbound' })`; `buscarTodasPaginas`, `carregarComCache`, `lerCache`; `SimpleDealsDrawer`.
- Produces: `useClaraLeads(): { data: ClaraLeadRow[]; loading: boolean; error: string | null }` (mesmo desenho de `useReunioesCloser`: chave de cache `'vw_clara_lead'`, ordem `id_deal`, páginas de 1000, concorrência 2, revalida com mais de 60 s); `export function RelatorioClara()`.

- [ ] **Step 1:** Hook, igual a `useReunioesCloser` (com `montado` e descarte de resposta velha).
- [ ] **Step 2:** Página, de cima para baixo como na seção 5.8 do desenho: veredito (fase, "Parcial · faltam N dias para a decisão (16/02)" ou "Veredito oficial", palavra só quando `palavra !== null`, taxas, diferença em pontos, faixa, leads de cada lado, projeção em frase), réguas lado a lado (SQL 7 d, reunião 21 d com selo "trava", no-show, tempo até o SQL), "ainda amadurecendo", por marca (tabela com "pouco dado"), semana a semana (SVG: duas linhas, pontos de semana não amadurecida tracejados, linha vertical por versão), caminho da Clara, fora do veredito, termômetro Odonto Legacy, conferência do formulário da Eletrovias, "Como ler" (regras da seção 5 do desenho em frases curtas). Fontes e visual iguais ao `RelatorioMarca` (mesma URL de fontes, CSS próprio no componente). Contagens de leads abrem `SimpleDealsDrawer` com as `row` dos leads. Estado de carga e de erro como no `RelatorioMarca`. `document.title = 'Clara × bot'`.
- [ ] **Step 3:** Rota e cartão.
- [ ] **Step 4:** `npm run build` → sem erro (o build usa `tsc -b`, mais rígido que `--noEmit`); `npx vitest run` → tudo PASS; `npx oxlint src/lib/relatorioClara src/pages/RelatorioClara.tsx src/hooks/useClaraLeads.ts src/constants/claraCortes.ts` → 0 avisos novos.
- [ ] **Step 5:** `git commit -m "feat(relatorios): página Clara × bot na aba Relatórios"`.

---

### Task 7: Conferência com dado real, documentação e publicação

**Files:**
- Modify: `CLAUDE.md` (mapa de arquivos da seção 5, tabela da seção 3 com `vw_clara_lead`, entrada no histórico de 17/12/2026)

- [ ] **Step 1: Conferir números contra o banco.** Com SQL direto (mesmas regras), para hoje: total de leads `bot` e `clara` das 6 marcas, e a taxa de SQL 7 d do bot por marca. Bater com o que a página mostra (rota temporária sem login só numa cópia em `~/ws-dashboard-build`, nunca neste worktree; apagar depois). Diferença aceita: 0 leads.
- [ ] **Step 2: Ver a página renderizada** na cópia, em 1440×900 e 375×812: nada vazando, nenhum `NaN`/`undefined`, "Parcial" com 61 dias, por marca com "pouco dado" nas marcas pequenas. Screenshot para o Junior.
- [ ] **Step 3: CLAUDE.md** atualizado e commit `docs: relatório Clara × bot no CLAUDE.md`.
- [ ] **Step 4: Publicar:** `git push -u origin feat/relatorio-clara`, `gh pr create --base main` (corpo em pt-BR, termina com a linha de atribuição), CI verde, merge manual (`gh pr merge --merge`, sem auto-merge), conferir que o workflow `Deploy` rodou no SHA do merge (`gh api "repos/growth-wescale/Dashboard-We-Scale/actions/runs?head_sha=<sha>"`) e abrir `https://dashboard.srv1816822.hstgr.cloud/relatorios` para ver o cartão.
