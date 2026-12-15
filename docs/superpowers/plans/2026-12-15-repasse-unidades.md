# Repasse de unidades — plano de implementação

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Aba Repasse (Unidades e Negociações) alimentada por uma sincronização própria das Empresas "Repasse…" do RD, com os dados fechados no banco e lidos por uma Edge Function que confere a permissão.

**Architecture:** `espelhar-repasse-rd` (Edge Function + pg_cron 15 min) grava `repasse_unidade`, o histórico de Status e o vínculo negócio → empresa no Supabase de Expansão. Duas views (só `service_role`) montam o que a tela mostra; `ler-repasse-unidades` valida a sessão do Marketing + `tem_permissao` e devolve as linhas. O front tem lógica pura testada em `src/lib/repasseUnidades.ts`, dois hooks e duas páginas.

**Tech Stack:** Postgres (Supabase Expansão `cygxmduuwlwfbodfrlkr`), Deno Edge Functions, React 19 + TS + Vite, vitest.

**Spec:** `docs/superpowers/specs/2026-12-15-repasse-unidades-design.md`

## Global Constraints

- Tudo novo usa `repasse_unidade` (banco), `repasseUnidades`/`RepasseUnidades` (código), `aba.repasse-unidades*` (permissões). Nunca tocar em `repasse_taxa_*`, `useRepasseTaxas`, `src/lib/repasse.ts`, `gravar-repasse`.
- Nenhuma escrita no RD. Nenhuma escrita em `deal_snapshot`/`deal_eventos`.
- Tabelas novas: RLS ligado, sem policy. Views novas: `revoke all … from anon, authenticated; grant select … to service_role`.
- Funil Repasse sempre por id: `6a8ef358b82ba00020654de4`. Status por id do campo `6b202211805d3d00257ec385`.
- Só prefixos com `ativo = true` em `repasse_unidade_prefixo` aparecem (seed: OU ativo; LISO, INPOT desligados). Nomes com "teste" (sem diferenciar maiúscula) ficam fora.
- Datas exibidas em Brasília; `date` puro passa por `toLocalDate` (`dateUtils.ts`).
- `sync_execucao.status` só aceita `success`/`partial`/`failure`.
- UI: `components/ui/v2`, SVG puro, `var(--ws-*)`, `rs-*`/`rs-scroll-x`, textos em português simples, vazio = "—".
- Build e testes numa cópia fora do OneDrive: o worktree `~/ws-dashboard-worktree-repasse-unidades` já está fora. `npm run build` (tsc -b) + `npx vitest run` + `npx oxlint`.
- Commits pt-BR Conventional, terminando com `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>`.

## Review Focus

1. Leitura incompleta do RD (página com erro/timeout) não pode marcar empresa ou vínculo como removido — teste em `planejarRemocoes` da Task 2.
2. Nome fora do padrão ("Repasse  OU -   Cuiaba - MT", "Repasse OU - Piracicaba ", "Repasse LISO - Gôiania - GO", sem UF) tem que virar prefixo/unidade/UF certos ou UF nula, nunca sumir — testes de `lerNomeEmpresa` na Task 2.
3. Valor de campo do RD em formato inesperado (número com ponto/vírgula, texto em campo number, data inválida) vira nulo, não derruba a rodada — testes de `extrairCampos` na Task 2.
4. Resposta lenta de uma sub-aba chegando depois do logout/troca de usuário não pode aparecer — teste do hook (chave por usuário + limpeza) na Task 6.
5. Pessoa sem a permissão de uma sub-aba recebe 403 da função mesmo chamando direto — conferência da Task 4.

---

### Task 1: Banco — tabelas, configuração, etapas, views e invocador

**Files:**
- Create: `docs/sql/2026-12-15-repasse-unidades.sql`

**Interfaces:**
- Produces (tabelas): `repasse_unidade_prefixo(prefixo text pk, marca text not null, ativo bool not null default false)`;
  `repasse_unidade(id_empresa text pk, nome text not null, prefixo text, marca text, unidade text, uf text, eh_teste bool not null default false, status text, data_entrada date, data_inauguracao date, tipologia text, valuation bigint, capex bigint, passivo bigint, recebiveis bigint, custo_fixo bigint, custo_variavel bigint, lucro_mensal bigint, pct_repasse text, trafego_pago text, nome_pasta text, link_sistema text, responsavel text, criado_em_rd timestamptz, atualizado_em_rd timestamptz, payload jsonb not null, sincronizado_em timestamptz not null, removido_em timestamptz)`;
  `repasse_unidade_status_hist(id bigint identity pk, id_empresa text not null, status_anterior text, status_novo text, mudou_em timestamptz, detectado_em timestamptz not null default now())`;
  `repasse_unidade_negocio(id_deal text pk, id_empresa text, sincronizado_em timestamptz not null, removido_em timestamptz)`.
- Produces (RPC p/ a Edge Function): `repasse_unidade_aplicar(p_empresas jsonb, p_leitura_completa boolean) returns jsonb` — UPSERT das empresas (cada item já com os campos extraídos + payload), grava histórico quando `status` difere do atual (1ª vez: linha com `status_anterior` nulo e `mudou_em` nulo), marca `removido_em = now()` em quem não veio **só se** `p_leitura_completa`, limpa `removido_em` de quem voltou. Retorna `{inseridas, atualizadas, mudancas_status, removidas}`.
  `repasse_unidade_aplicar_negocios(p_vinculos jsonb, p_leitura_completa boolean) returns jsonb` — itens `{id_deal, id_empresa}` (id_empresa pode ser nulo); mesma regra de remoção. Retorna `{gravados, removidos}`.
  Ambas `security definer`, `search_path = ''`, execute só `service_role`.
- Produces (views): `vw_repasse_unidades`, `vw_repasse_negocios` com as colunas do spec (seção Views). `vw_repasse_negocios.ordem_etapa` vem de `rd_funis_etapas.ordem`; `etapa_desde` = max `data_evento` de `eventos_ativos.deal_eventos` com `tipo_evento = 'mudanca_etapa'` e `id_etapa` = etapa atual, senão `_created_at`.
- Produces: `invocar_espelho_repasse_rd()` (molde de `invocar_espelho_rd`, URL `/functions/v1/espelhar-repasse-rd`, timeout 150000). O agendamento fica na Task 3.
- Seed: 3 linhas de prefixo; 11 linhas em `rd_funis_etapas` (pipeline `6a8ef358b82ba00020654de4`, `pipeline_nome` 'Repasse', ids/nomes/ordem do spec, `ativo` true).

- [ ] **Step 1:** Antes de aplicar, guardar checksum: `select count(*), md5(string_agg(id_lead||ciclo||coalesce(etapa_funil,''),',' order by id_lead,ciclo)) from vw_funil_vendas` e o mesmo em `vw_funil_etapas_v2` (`count(*)`), e `select count(*) from v_cadencia_etapas_ativas`.
- [ ] **Step 2:** Escrever o SQL inteiro no arquivo, com no fim um bloco de testes em `begin; … rollback;` que chama `repasse_unidade_aplicar` com 2 empresas fictícias (ids `teste_a`, `teste_b`), confere 2 linhas de histórico com `status_anterior` nulo; chama de novo com `teste_a` mudando Status para 'Em Prospecção' e `teste_b` ausente com `p_leitura_completa=false` → `mudancas_status=1`, `removidas=0`; de novo com `true` → `removidas=1`.
- [ ] **Step 3:** Aplicar com `apply_migration` (nome `repasse_unidades`). Rodar o bloco de testes em transação desfeita; esperado: os três asserts passam (`raise exception` se não).
- [ ] **Step 4:** Conferir: checksums do Step 1 iguais; `set role anon; select * from vw_repasse_unidades limit 1;` → erro de permissão (idem `vw_repasse_negocios` e as 4 tabelas); `reset role`.
- [ ] **Step 5:** Commit `feat(repasse): tabelas, views e funções da sincronização de repasse de unidades`.

### Task 2: Edge Function `espelhar-repasse-rd`

**Files:**
- Create: `supabase/functions/espelhar-repasse-rd/empresa.ts` (puro)
- Create: `supabase/functions/espelhar-repasse-rd/empresa.test.ts`
- Create: `supabase/functions/espelhar-repasse-rd/index.ts`

**Interfaces:**
- Consumes: RPCs da Task 1, `get_secret('rd_token')`, `sync_execucao`.
- Produces (em `empresa.ts`):
  - `lerNomeEmpresa(nome: string): { prefixo: string; unidade: string; uf: string | null } | null` — null se não começar com "Repasse". Prefixo em maiúsculas; espaços colapsados; UF só se o fim for `/XX` ou `- XX` (2 letras).
  - `CAMPOS_EMPRESA: Record<string, string>` — id do campo → coluna (os 16 ids do spec).
  - `extrairCampos(customFields: unknown): Record<string, string | number | null>` — number → inteiro ≥ 0 (aceita "1.234", "1234,5"; outro → null); date `DD/MM/AAAA` → `AAAA-MM-DD` (inválida → null); vazio → null.
  - `montarEmpresa(org: RdOrganizacao): EmpresaAplicar` — junta id, nome, leitura do nome, `eh_teste` (/teste/i), campos, `responsavel` (`user.name`), `criado_em_rd`, `atualizado_em_rd`, `payload` (org inteira).
  - `ehRepasse(nome: string): boolean`.

- [ ] **Step 1: testes** em `empresa.test.ts`:
  - `lerNomeEmpresa('Repasse OU - Não-Me-Toque/RS')` → `{prefixo:'OU', unidade:'Não-Me-Toque', uf:'RS'}`
  - `'Repasse  OU - Esteio - RS'` → `{'OU','Esteio','RS'}`; `'Repasse OU -   Cuiaba - MT'` → `{'OU','Cuiaba','MT'}`
  - `'Repasse Ou - Cacoal - RO'` → prefixo `'OU'`; `'Repasse LISO - Gôiania - GO'` → `{'LISO','Gôiania','GO'}`
  - `'Repasse OU - Piracicaba '` → `{'OU','Piracicaba', null}`; `'Repasse OU - Angra dos Reis'` → uf null
  - `'Repasse OU - Guaratinguetá /SP'` → `{'OU','Guaratinguetá','SP'}`; `'Clínica X'` → null
  - `extrairCampos` com Status 'Em Repasse', Valuation '1.250.000', Passivo 'abc', Data de entrada '14/12/2026', Data de inauguração '31/02/2026', % em repasse 'mais de 50%' → `{status:'Em Repasse', valuation:1250000, passivo:null, data_entrada:'2026-12-14', data_inauguracao:null, pct_repasse:'mais de 50%'}`
  - `montarEmpresa` de um org com nome 'Repasse OU - TESTE Claude 3/MG' → `eh_teste: true`.
- [ ] **Step 2:** `npx vitest run supabase/functions/espelhar-repasse-rd` → FAIL (módulo não existe).
- [ ] **Step 3:** Implementar `empresa.ts`.
- [ ] **Step 4:** Testes passam.
- [ ] **Step 5:** `index.ts`: POST sem corpo; token do RD; `fetch` com `AbortSignal.timeout(15000)` e prazo global de 100 s; 429/5xx repetem até 3× com espera (respeita `Retry-After`); mensagem de erro nunca contém o token (mesmo cuidado de `semToken` em `distribuir-lead/rd.ts`).
  1. `/organizations?q=Repasse&limit=200&page=N` até `has_more=false`; filtra `ehRepasse`; `repasse_unidade_aplicar(empresas, leituraCompleta)`.
  2. `/deals?deal_pipeline_id=6a8ef358b82ba00020654de4&limit=200&page=N`; vínculo `{id_deal: d._id, id_empresa: d.organization?._id ?? null}`; `repasse_unidade_aplicar_negocios`.
  3. Insert em `sync_execucao` com `job='espelho_repasse_rd'`, status `success` (tudo completo) / `partial` (alguma página falhou) / `failure` (exceção), `checkpoint` com os retornos das RPCs e páginas com erro.
- [ ] **Step 6:** Deploy (`deploy_edge_function`, `verify_jwt: true`). Chamar uma vez via `select invocar_espelho_repasse_rd()`; esperar ~30 s; `select * from sync_execucao where job='espelho_repasse_rd' order by iniciado_em desc limit 1` → `success`.
- [ ] **Step 7:** Commit `feat(repasse): sincronização das empresas de repasse do RD`.

### Task 3: Agendamento e conferência contra o RD

**Files:**
- Modify: `docs/sql/2026-12-15-repasse-unidades.sql` (bloco do cron + consultas de conferência)

- [ ] **Step 1:** `select cron.schedule('espelho_repasse_rd', '7,22,37,52 * * * *', 'select public.invocar_espelho_repasse_rd()');`
- [ ] **Step 2:** Conferir contra o RD (mesmas chamadas, via pg_net): empresas cujo nome começa com "Repasse" no RD = linhas de `repasse_unidade` com `removido_em is null` (hoje 45); `vw_repasse_unidades` = OU sem teste (hoje 34); negócios por empresa no RD = `negocios_total` da view para Petrolina e São Bernardo; total de vínculos = total do funil no RD (hoje 218); `repasse_unidade_status_hist` com 1 linha por empresa.
- [ ] **Step 3:** Esperar uma rodada do cron e conferir nova linha `success` em `sync_execucao` e nenhuma linha nova no histórico (nada mudou).
- [ ] **Step 4:** Commit `chore(repasse): agenda a sincronização a cada 15 minutos`.

### Task 4: Edge Function `ler-repasse-unidades`

**Files:**
- Create: `supabase/functions/ler-repasse-unidades/index.ts`
- Create: `supabase/functions/ler-repasse-unidades/acao.ts` (puro) + `acao.test.ts`

**Interfaces:**
- Produces: `POST {acao:'unidades'|'negocios'}` com `Authorization: Bearer <token do Marketing>` →
  `200 {linhas: object[], sincronizado_em: string | null}` | `400` ação inválida | `401` sem sessão/sessão inválida | `403 {error:'Seu acesso não libera esta tela.'}`.
  `sincronizado_em` = `iniciado_em` da última linha `success`/`partial` de `espelho_repasse_rd`.
- Produces (puro): `PERMISSAO_DA_ACAO: Record<'unidades'|'negocios', string>` = `{unidades:'aba.repasse-unidades', negocios:'aba.repasse-unidades-negociacoes'}`; `lerAcao(body: unknown): 'unidades' | 'negocios' | null`.

- [ ] **Step 1: testes** de `lerAcao`: `{acao:'unidades'}`→'unidades', `{acao:'negocios'}`→'negocios', `{acao:'x'}`/`null`/`'unidades'`→null.
- [ ] **Step 2:** FAIL → implementar `acao.ts` → PASS.
- [ ] **Step 3:** `index.ts` no molde de `gravar-meta` (CORS idêntico, `validarSessao` com `marketing_supabase_url`/`marketing_supabase_anon_key` do Vault, `tem_permissao` com a chave da ação, falha = 403). Lê a view com `service_role`, `order by` estável (unidades: `unidade, id_empresa`; negócios: `criado_em desc, id_deal`).
- [ ] **Step 4:** Deploy com `verify_jwt: false`. Conferir com curl: sem `Authorization` → 401; token inválido → 401; e `select has_table_privilege('anon','vw_repasse_unidades','select')` → false.
- [ ] **Step 5:** Commit `feat(repasse): leitura protegida dos dados de repasse`.

### Task 5: Permissões, rotas e menu

**Files:**
- Modify: `src/lib/permissoes.ts`, `src/lib/permissoes.test.ts`, `src/App.tsx`, `src/components/AppLayout.tsx`, `src/pages/Acessos.tsx`
- Create: `src/pages/RepasseUnidades.tsx`, `src/pages/RepasseNegociacoes.tsx` (placeholders "Em construção" nesta task)

**Interfaces:**
- Produces: `AreaAba = 'Marketing' | 'Vendas' | 'Repasse'`; em `ABAS`:
  `{ chave: 'aba.repasse-unidades', label: 'Unidades em repasse', rota: '/repasse/unidades', area: 'Repasse' }`,
  `{ chave: 'aba.repasse-unidades-negociacoes', label: 'Negociações de repasse', rota: '/repasse/negociacoes', area: 'Repasse' }`.
  Rotas `/repasse/unidades`, `/repasse/negociacoes`, `/repasse` → primeira permitida.
  Menu: item `repasse` (label "Repasse", ícone `Handshake` do lucide) depois de Vendas, `REPASSE_SUB = [{key:'repasse/unidades', label:'Unidades'}, {key:'repasse/negociacoes', label:'Negociações'}]`, `getActiveKey` → 'repasse' para `/repasse`.

- [ ] **Step 1: testes** em `permissoes.test.ts`: `permissaoDaRota('/repasse/unidades')` = `'aba.repasse-unidades'`; `permissaoDaRota('/repasse/negociacoes')` = `'aba.repasse-unidades-negociacoes'`; papel só com `aba.visao-macro` não pode `aba.repasse-unidades`; acesso total pode; pessoa limitada a marcas não pode (não está em `TELAS_COM_FILTRO_DE_MARCA`).
- [ ] **Step 2:** FAIL → implementar → PASS (inclui o que existir em `permissaoDaRota` para casar prefixo).
- [ ] **Step 3:** `Acessos.tsx`: grupo `{ titulo: 'Telas de Repasse', itens: ABAS.filter(a => a.area === 'Repasse')… }` com a mesma descrição `SEM_MARCA`.
- [ ] **Step 4:** `npm run build` passa.
- [ ] **Step 5:** Commit `feat(repasse): aba Repasse no menu, rotas e permissões`.

### Task 6: Lógica pura e hooks

**Files:**
- Create: `src/lib/repasseUnidades.ts`, `src/lib/repasseUnidades.test.ts`
- Create: `src/hooks/useRepasseUnidades.ts` (exporta `useRepasseUnidades` e `useRepasseNegocios`)
- Create: `src/hooks/useRepasseUnidades.test.ts` (só a função de carga pura)

**Interfaces:**
- Produces (tipos): `UnidadeRepasse` (colunas de `vw_repasse_unidades`), `NegocioRepasse` (colunas de `vw_repasse_negocios`).
- Produces (puras):
  - `STATUS_ORDEM = ['Sem status','Análise Squad','Em Prospecção','Em Repasse','Concluído'] as const`
  - `kpisUnidades(us: UnidadeRepasse[], hoje: Date): { emRepasse: number; entraramNoMes: number; concluidasNoAno: number; concluidasSemData: number; semStatus: number }`
  - `esteiraPorStatus(us): { status: string; total: number }[]` (sempre os 5, na ordem; status desconhecido entra no fim)
  - `filtrarUnidades(us, f: { status: string[]; uf: string[]; busca: string }): UnidadeRepasse[]` (busca sem acento/maiúscula)
  - `cadastroAConferir(us): { id_empresa: string; unidade: string; motivos: ('Sem status'|'Sem data de entrada'|'Sem UF no nome'|'Repetida')[] }[]`
  - `diasDesde(dataIso: string | null, hoje: Date): number | null`
  - `kpisNegocios(ns: NegocioRepasse[], hoje: Date): { abertos: number; novosNoMes: number; ganhos: number; perdidos: number }`
  - `funilNegocios(ns): { id_etapa: string; etapa: string; ordem: number | null; abertos: number }[]` (todas as etapas vistas + ordem; sem ordem no fim)
  - `matrizUnidadeEtapa(ns): { unidade: string; id_empresa: string | null; porEtapa: Record<string, number>; total: number }[]` (só abertos; "Sem unidade" por último)
  - `filtrarNegocios(ns, f: { unidades: string[]; etapas: string[]; situacoes: string[]; responsaveis: string[]; criadoDe: string | null; criadoAte: string | null })`
- Produces (hooks): `useRepasseUnidades(): { linhas: UnidadeRepasse[]; sincronizadoEm: string | null; loading: boolean; erro: string | null; semAcesso: boolean }` e `useRepasseNegocios()` igual com `NegocioRepasse[]`. Chamam `ler-repasse-unidades` (`VITE_SUPABASE_VENDAS_URL/functions/v1/ler-repasse-unidades`, token como `useSalvarMeta`), cache via `carregarComCache` com chave `repasse:<acao>:<user id>`, revalida se > 60 s, ouvem `dashboard:refresh`, descartam resposta cuja chave não é mais a ativa, `semAcesso` em 403.
- Produces (pura do hook): `carregarRepasse(acao, token, fetchFn): Promise<{ linhas: unknown[]; sincronizadoEm: string | null }>` — lança `ErroSemAcesso` em 403, `Error(msg)` em outros.

- [ ] **Step 1: testes** em `repasseUnidades.test.ts` (com `hoje = new Date('2026-12-15T12:00:00-03:00')`):
  - `kpisUnidades`: 3 unidades (Sem status entrada 01/12; Em Repasse entrada 10/11; Concluído com `status_desde_exato=true` e `status_desde='2026-12-05'`) + 1 Concluído com `status_desde_exato=false` → `{emRepasse:2, entraramNoMes:1, concluidasNoAno:1, concluidasSemData:1, semStatus:1}`
  - `esteiraPorStatus([])` → 5 itens com total 0, na ordem de `STATUS_ORDEM`
  - `filtrarUnidades` busca 'sao bernardo' acha 'São Bernardo do Campo'
  - `cadastroAConferir`: unidade sem status, `entrada_estimada=true`, `uf=null`, `repetida=true` → os 4 motivos
  - `kpisNegocios`: 2 abertos (1 criado em 03/12), 1 ganho, 1 perdido → `{abertos:2, novosNoMes:1, ganhos:1, perdidos:1}`
  - `funilNegocios` ordena por `ordem` e manda etapa sem ordem para o fim
  - `matrizUnidadeEtapa` põe "Sem unidade" por último e soma só abertos
- [ ] **Step 2:** FAIL → implementar `repasseUnidades.ts` → PASS.
- [ ] **Step 3: testes** de `carregarRepasse` com fetch falso: 200 → linhas; 403 → `ErroSemAcesso`; 500 com `{error:'x'}` → `Error('x')`.
- [ ] **Step 4:** FAIL → implementar hook → PASS. Logout: os hooks usam o user id na chave, então sessão nova não reaproveita o cache de outra pessoa.
- [ ] **Step 5:** Commit `feat(repasse): cálculos e leitura dos dados de repasse`.

### Task 7: Sub-aba Unidades

**Files:**
- Modify: `src/pages/RepasseUnidades.tsx`
- Create (se passar de ~300 linhas): `src/components/repasse/TabelaUnidades.tsx`, `src/components/repasse/CadastroAConferir.tsx`

**Interfaces:**
- Consumes: `useRepasseUnidades`, puras da Task 6.

- [ ] **Step 1:** Página com `PageTop` ("Repasse · Unidades", rodapé "Atualizado às HH:MM" de `sincronizadoEm`), 4 `KTile` (Em repasse, Entraram no mês, Concluídas no ano + "N concluídas sem data" quando > 0, Sem status), esteira em barras SVG clicáveis (clique liga/desliga o filtro de Status), filtros `MultiSelect` Status/UF + busca, tabela em `rs-scroll-x` com as colunas do spec (Entrada com "estimada" quando `entrada_estimada`; Dias no Status com "desde pelo menos dd/mm" quando `!status_desde_exato`; Interessados como link `/repasse/negociacoes?unidade=<id_empresa>`; valores em R$ inteiros; links RD/Pasta/Sistema abrindo em aba nova; Pasta é texto, só mostra), bloco "Cadastro a conferir" com contagem e lista.
- [ ] **Step 2:** Estados: carregando, erro (`QueryErrorBanner`), `semAcesso` ("Seu acesso não libera esta tela"), lista vazia.
- [ ] **Step 3:** `npm run build` + `npx vitest run` passam.
- [ ] **Step 4:** Commit `feat(repasse): sub-aba Unidades`.

### Task 8: Sub-aba Negociações

**Files:**
- Modify: `src/pages/RepasseNegociacoes.tsx`
- Create (se necessário): `src/components/repasse/NegociosDrawer.tsx` (no padrão de `SimpleDealsDrawer`)

- [ ] **Step 1:** 4 `KTile` (Abertos, Novos no mês, Ganhos, Perdidos, sobre o recorte filtrado), funil das etapas (barras horizontais SVG, só abertos, ordem de `funilNegocios`), tabela unidade × etapa (só colunas de etapa com algum aberto; clique no número abre o drawer com aqueles negócios), filtros Unidade (lê `?unidade=` da URL na montagem), Etapa, Situação, Responsável e período de criação (`DateRangePicker`, vazio = tudo), lista de negócios (Negócio · Unidade · Etapa · Situação · Responsável · Criado em · Dias na etapa · Cidade/UF · link RD).
- [ ] **Step 2:** Mesmos estados de carregando/erro/sem acesso/vazio.
- [ ] **Step 3:** Build + testes passam.
- [ ] **Step 4:** Commit `feat(repasse): sub-aba Negociações`.

### Task 9: Verificação, PR e registro

- [ ] **Step 1:** Copiar para `~/ws-dashboard-build` (ou usar o próprio worktree, que já está fora do OneDrive): `npm run build`, `npx vitest run`, `npx oxlint src supabase/functions/espelhar-repasse-rd supabase/functions/ler-repasse-unidades`.
- [ ] **Step 2:** Ver renderizado com dado real numa cópia de build com rota sem login (patch nunca commitado): 1440×900 e 375×812; números da tela = consultas da Task 3.
- [ ] **Step 3:** Revisão independente do branch inteiro (subagente) e correções.
- [ ] **Step 4:** Histórico no `CLAUDE.md` (entrada 2026-12-15) + linhas novas na seção 3 (tabelas) e 5 (arquivos), e baixar a pendência das etapas do Repasse em `rd_funis_etapas`.
- [ ] **Step 5:** Push, `gh pr create --base main`, CI verde, merge, conferir o Deploy do SHA.
- [ ] **Step 6:** Registrar entrega com data no Notion (tarefa "Colocar os dados de Repasse no dashboard" e fim da Timeline do projeto Repasse).
