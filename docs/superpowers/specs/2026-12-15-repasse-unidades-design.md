# Repasse de unidades no dashboard — design

Data: 15/12/2026 · Branch: `feat/repasse-unidades` · Pedido do Junior

## Por quê

Repasse é a unidade franqueada que está sendo vendida ou transferida para outro
dono. O processo vive hoje no RD CRM da We Scale, espalhado em Empresas
(Organizations) e no funil "Repasse", e ninguém tem uma visão consolidada. A gestão
quer ver no dashboard quantas unidades estão em repasse, em que etapa cada uma está,
há quanto tempo, e quantos compradores interessados cada uma tem.

Quem vê: só o Administrador no começo. O Junior libera depois para outros papéis em
Usuários & Acessos, sub-aba por sub-aba. **A permissão vale também no banco** (decisão de
15/12): os dados financeiros do franqueado não ficam legíveis pela chave pública.

## Não confundir

"Repasse" já existe no código como o **repasse da taxa de franquia** (`repasse_taxa_*`,
`vw_repasse_taxa`, `useRepasseTaxas`, `src/lib/repasse.ts`, `acao.repasse-editar`,
`gravar-repasse`). Tudo que for novo usa o prefixo **`repasse_unidade`** (banco) e
**`repasseUnidades`** (código), e as permissões começam com **`aba.repasse-unidades`**.

## O que existe hoje no RD (levantado em 15/12/2026, só leitura)

- **45 empresas** cujo nome começa com "Repasse": 36 com prefixo OU (incluindo "Ou" e
  espaço duplo, 2 delas de teste, "TESTE Claude"), 5 com `LISO` (Lisô) e 4 com `INPOT`.
  Nomes sem padrão fixo: "/UF", " - UF", sem UF. Há repetidas (Santana de Parnaíba 3×,
  Ribeirão Preto 2×).
- Campo **Status** (`6b202211805d3d00257ec385`, opções Análise Squad → Em Prospecção →
  Em Repasse → Concluído) está **vazio em todas as empresas reais**. Data de entrada do
  repasse também. Financeiros preenchidos em 2 a 5 empresas.
- O Segmento da empresa **não é mais usado** (decisão do Junior) e o dashboard ignora.
- **Funil Repasse** (`6a8ef358b82ba00020654de4`): 218 negócios de **compradores
  interessados**, quase todos de 2 unidades (Petrolina 119, São Bernardo do Campo 95).
  Etapas (11, de `GET /deal_pipelines/:id`): Novos Leads → Tentando Contato → Contato
  Efetivo → Conexão → Reunião Agendada → Reunião Realizada → Negociação → Contrato de
  Compra e Venda → MOU → Contrato Social → Contrato de Franquia. Hoje há negócios em 6
  delas. Os negócios já estão em `deal_snapshot` (espelho de sempre), mas
  sem o vínculo com a empresa. A listagem `GET /deals?deal_pipeline_id=…` do RD traz
  `organization` em todos eles (conferido).
- Campos de empresa (`GET /custom_fields?for=organization`): Status, Tipologia
  (`6a452afaccf47800285f3e00`, option: Platinum/Smart/Slim/Super Slim), Valuation
  (`6a452bfa2d03ff0020d9a6a1`, number), CAPEX (`6a456883034bae001d955524`), Data de
  inauguração (`6a45689538391e0020ecd13c`, date), Passivo (dividas)
  (`6a4568a61553260023fbdbbf`), Recebíveis (`6a4568b298e8b8001d5145c1`), Custo fixo
  (`6a4568c0046c4a0024a3c6dc`), Custo variável (`6a4568d7c0d881001dd92696`), Lucro ou
  prejuízo mensal (`6a4568ebca99ef00245738c4`), % em repasse (`6ac01d6644cd8c0025bf4ce0`,
  **texto livre**: "40", "mais de 50%"), Tráfego pago (`6ac01ddd5c55700029594684`), Nome
  da pasta (`6b2021d2607dcb00217df2f9`), Link sistema operacional
  (`6b2021e21baa59002347c779`, hyperlink), Data de entrada do repasse
  (`6b2021f05bdaed001f0df908`, date DD/MM/AAAA). Também há Contato principal, telefone e
  e-mail: **não vão para as views** (dado pessoal).

## Objetivos

1. Aba **Repasse** no menu, no mesmo nível de Vendas, com duas sub-abas:
   **Unidades** e **Negociações**.
2. Sincronização automática das empresas e do vínculo negócio → empresa, a cada 15 min.
3. Histórico de mudança de Status, para "dias no Status" a partir de agora.

## Não-objetivos

- Não grava nada no RD (nem preenche Status, nem corrige nomes).
- Não mostra Lisô nem Inpot por enquanto (só "Repasse OU"), mas fica pronto para ligar.
- Não tem "Visão geral" nem "Tempo por etapa" como sub-abas. Média de tempo por Status
  fica para quando houver histórico.
- Não usa o Segmento da empresa.
- Não mexe no `espelhar-rd` nem no `wf_5`.

## Antiobjetivos

- Número que não bate com o RD (unidade sumindo, negócio contado em duas unidades).
- Esconder cadastro incompleto: hoje quase tudo está vazio, e a tela tem que deixar isso
  claro em vez de parecer "zero".
- Expor contato/telefone/e-mail do franqueado, ou qualquer dado do repasse, para quem
  só tem a chave anon (ela vai no código do site).

## Formas consideradas

1. **Escolhida — sincronização própria** (`espelhar-repasse-rd`, Edge Function + pg_cron),
   no padrão do `espelhar-rd`. Lê empresas e o vínculo dos negócios do funil Repasse.
   Os dados do negócio (etapa, situação, responsável, eventos) continuam vindo do
   espelho de sempre, então batem com o resto do dashboard. Volume pequeno (1 página de
   empresas, 2 de negócios).
2. Pôr a empresa no espelho de negócios existente (`espelhar-rd`/`wf_5`): descartada,
   mexe na sincronização mais crítica do banco por 218 negócios.
3. Tudo em SQL com pg_net: descartada, resposta assíncrona exige duas etapas por rodada.

## Banco (Supabase de Expansão)

SQL versionado em `docs/sql/2026-12-15-repasse-unidades.sql`. Tabelas com RLS ligado e
**sem policy**. As views abaixo **não têm SELECT para `anon` nem `authenticated`**
(`revoke`), só `service_role`: o navegador lê pela Edge Function `ler-repasse-unidades`
(seção "Leitura"), nunca direto.

### `repasse_unidade_prefixo` (configuração)

| prefixo | marca | ativo |
|---|---|---|
| OU | Oral Unic | true |
| LISO | Lisô Laser | false |
| INPOT | Inpot | false |

Prefixo = palavra depois de "Repasse" no nome, comparado sem diferenciar maiúscula. Ligar
Lisô/Inpot = `update … set ativo = true`, sem código.

### `repasse_unidade` (1 linha por empresa "Repasse…" do RD)

`id_empresa` (pk, id do RD), `nome`, `prefixo`, `marca`, `unidade`, `uf` (nulo se o nome
não tiver), `eh_teste` (nome contém "teste"), `status` (nulo = sem status), `data_entrada`
(date), `data_inauguracao`, `tipologia`, `valuation`, `capex`, `passivo`, `recebiveis`,
`custo_fixo`, `custo_variavel`, `lucro_mensal` (bigint), `pct_repasse` (text, livre),
`trafego_pago`, `nome_pasta`, `link_sistema`, `responsavel`, `criado_em_rd`,
`atualizado_em_rd`, `payload` (jsonb cru), `sincronizado_em`, `removido_em` (empresa que
saiu do RD ou deixou de começar com "Repasse": marcada, nunca apagada; volta a nulo se
reaparecer).

Leitura do nome: `^\s*repasse\s+(\S+)\s*-\s*(.+?)\s*(?:[/-]\s*([A-Za-z]{2}))?\s*$`,
espaços colapsados. Unidade sem UF fica com `uf` nulo.

### `repasse_unidade_status_hist`

`id`, `id_empresa`, `status_anterior`, `status_novo`, `mudou_em` (o `updated_at` da
empresa no RD quando a mudança foi vista; é ≥ a hora real), `detectado_em` (now()).
Na primeira carga entra 1 linha por empresa com `status_anterior` nulo e
`mudou_em` nulo = "ponto de partida, data real desconhecida".

### `repasse_unidade_negocio` (vínculo)

`id_deal` (pk), `id_empresa`, `sincronizado_em`, `removido_em`. Negócio que saiu do funil
ou ficou sem empresa: `removido_em` preenchido.

### Etapas do funil em `rd_funis_etapas`

Cadastrar as 11 etapas do funil Repasse (nome e ordem lidos de `GET /deal_pipelines`).
Serve de ordem para o funil da tela e fecha parte da pendência "etapas do Repasse sem
nome" (seção 8 do CLAUDE.md). Não entra em `etapa_canonica` nem na allowlist: o funil
segue fora das abas de Vendas.

### Views (só `service_role`)

- **`vw_repasse_unidades`**: só prefixo ativo, sem teste, sem removidas. Colunas da
  tabela (menos payload e contato) +
  - `status_exibicao` = `coalesce(status, 'Sem status')`
  - `data_entrada_efetiva` = `coalesce(data_entrada, criado_em_rd::date em Brasília)` e
    `entrada_estimada` (true quando veio da criação)
  - `status_desde` = `mudou_em` da última mudança para o status atual; se só houver o
    ponto de partida, a data da 1ª sincronização com `status_desde_exato = false`
  - `negocios_abertos`, `negocios_total` (pelo vínculo + `deal_snapshot`)
  - `link_rd` = `https://crm.rdstation.com/app/organizations/<id>`
  - `repetida` (mesma marca + unidade normalizada sem acento/UF aparece mais de uma vez).
    Decisão de 15/12: **cada empresa conta como está** (sem consolidar); as repetidas
    vão para "Cadastro a conferir" para o time apagar ou juntar no RD. Enquanto isso, os
    KPIs podem contar a mais (hoje Santana de Parnaíba 3×, Ribeirão Preto 2×).
- **`vw_repasse_negocios`**: `deal_snapshot` do funil Repasse (por **id**), sem
  apagados, com unidade pelo vínculo. Negócio de unidade com prefixo desligado fica
  fora; negócio sem vínculo, ou ligado a uma empresa que não é "Repasse…" (comprador,
  cidade), entra como "Sem unidade". Em 15/12 os 200 negócios da 1ª página apontavam
  todos para empresas "Repasse OU". Colunas: `id_deal`, nome
  (`_nome_negociacao`), `id_empresa`, `unidade`, `uf`, `id_etapa`, `etapa`, `ordem_etapa`,
  `situacao` (Em andamento/Ganho/Perdido), `responsavel`, `criado_em`, `fechado_em`,
  `cidade`, `estado`, `capital_disponivel`, `sub_fonte`, `motivo_perda`, `etapa_desde`
  (último evento de entrada na etapa atual em `eventos_ativos.deal_eventos`, por
  `id_etapa`; sem evento → criação), `link_rd`.

### Sincronização

- Edge Function **`espelhar-repasse-rd`** (versionada em `supabase/functions/`), token por
  `get_secret('rd_token')`, `AbortSignal.timeout` em toda chamada, prazo global.
  1. `GET /organizations?q=Repasse&limit=200` paginado; filtra nome começando com
     "Repasse"; UPSERT; grava mudança de Status no histórico; marca `removido_em` só se a
     leitura foi completa (nenhuma página com erro).
  2. `GET /deals?deal_pipeline_id=6a8ef358b82ba00020654de4&limit=200` paginado; UPSERT do
     vínculo; `removido_em` com a mesma regra.
  3. Log em `sync_execucao` (job `espelho_repasse_rd`, status `success`/`partial`/
     `failure`, por causa do CHECK).
- Função SQL `invocar_espelho_repasse_rd()` (mesmo molde de `invocar_espelho_rd`, chave
  do Vault) e pg_cron **`espelho_repasse_rd`** a cada 15 min, defasado do `espelho_rd_edge`
  (minutos 7, 22, 37, 52).
- Sem trava com o `wf_5`: não escreve em `deal_snapshot`/`deal_eventos`.

### Leitura (Edge Function `ler-repasse-unidades`)

Mesmo molde de `gravar-meta`: recebe o token da sessão do Marketing no `Authorization`,
valida em `${marketing}/auth/v1/user` e pergunta `tem_permissao` no Marketing com a
chave da sub-aba (`aba.repasse-unidades` ou `aba.repasse-unidades-negociacoes`).
Qualquer falha na checagem = 403. Lê as views com `service_role`.
- `POST {acao: 'unidades'}` → linhas de `vw_repasse_unidades` + `ultima_sincronizacao`.
- `POST {acao: 'negocios'}` → linhas de `vw_repasse_negocios`. A sub-aba Unidades
  também mostra "Interessados", que já vem calculado em `vw_repasse_unidades`.
- CORS como em `gravar-meta`; `verify_jwt` desligado (o token é do Marketing, não de
  Expansão).
- Pop-ups e filtros trabalham no que já veio (poucas centenas de linhas), sem nova
  chamada.

## Front

- `permissoes.ts`: `AreaAba` ganha `'Repasse'`; chaves **`aba.repasse-unidades`** (rota
  `/repasse/unidades`) e **`aba.repasse-unidades-negociacoes`** (`/repasse/negociacoes`).
  Só o Administrador tem de início (acesso total). `Acessos.tsx`: grupo "Telas de
  Repasse". Testes em `permissoes.test.ts`.
- `App.tsx`: as duas rotas + `/repasse` → primeira sub-aba permitida.
- `AppLayout.tsx`: item **Repasse** em `NAV_ITEMS` (depois de Vendas), `REPASSE_SUB`,
  `getActiveKey`, navegação.
- `src/lib/repasseUnidades.ts` (puro, testado): ordem dos Status, KPIs, esteira,
  agregações unidade × etapa, lista de "cadastro a conferir".
- Hooks `useRepasseUnidades` / `useRepasseNegocios` chamando `ler-repasse-unidades`
  (`VITE_SUPABASE_VENDAS_URL/functions/v1/...`, token da sessão do Marketing, como
  `useSalvarMeta`), com `cacheConsulta`, descarte de resposta velha, limpeza no logout e
  refresh do botão Atualizar. 403 vira mensagem "seu acesso não libera esta tela".
- Componentes `components/ui/v2` (KTile, SCard, Bars), SVG puro, `var(--ws-*)`,
  responsivo (`rs-*`, tabelas em `rs-scroll-x`).

### Sub-aba Unidades

- KPIs: **Em repasse** (status ≠ Concluído, inclui Sem status) · **Entraram no mês**
  (`data_entrada_efetiva` no mês corrente) · **Concluídas no ano** (mudança para
  Concluído registrada no ano; Concluído sem data registrada aparece à parte no rodapé
  do card) · **Sem status**.
- Esteira por Status: Sem status, Análise Squad, Em Prospecção, Em Repasse, Concluído.
  Clique filtra a tabela.
- Filtros: Status, UF, busca por nome.
- Tabela: Unidade · UF · Status · Entrada (com "estimada") · Dias no Status ("desde pelo
  menos dd/mm" quando não exato) · Interessados (abertos, link para Negociações filtrada)
  · Tipologia · Valuation · Passivo · Recebíveis · Lucro/Prejuízo · % em repasse · links
  RD / Pasta / Sistema. Vazio = "—". Valores em R$ inteiros.
- Bloco "Cadastro a conferir": sem Status, sem Data de entrada, sem UF no nome,
  repetidas.

### Sub-aba Negociações

- KPIs: Abertos · Novos no mês · Ganhos · Perdidos (respeitam os filtros).
- Funil pelas 11 etapas (só abertos), na ordem de `rd_funis_etapas`; etapa desconhecida
  vai no fim com o nome cru.
- Tabela unidade × etapa; clique no número abre pop-up com os negócios.
- Filtros: Unidade (aceita `?unidade=<id>` na URL), Etapa, Situação, Responsável,
  período de criação (padrão: tudo).
- Lista: Negócio · Unidade · Etapa · Situação · Responsável · Criado em · Dias na etapa ·
  Cidade/UF · link RD.

## Conferência antes do PR

- Contagem de empresas OU ativas e negócios por unidade na view = RD (mesmas chamadas).
- Chave anon não lê nenhuma tabela/view nova (SELECT recusado) e a Edge Function devolve
  401 sem sessão e 403 sem a permissão.
- Cadastrar as etapas em `rd_funis_etapas` não muda nenhuma view de Vendas nem o painel
  de cadência (checksum de `vw_funil_vendas`/`vw_funil_etapas_v2` antes/depois).
- Mudar nada no RD; histórico testado com banco falso / transação desfeita (sem escrita
  em tabela real de produção fora das tabelas novas).
- `npm run build` + `npx vitest run` + oxlint numa cópia fora do OneDrive; ver a tela
  renderizada com dado real numa rota sem login só na cópia de build (removida).

## Registro

Decisões e entregas com data na tarefa do Notion "Colocar os dados de Repasse no
dashboard" e no fim da Timeline do projeto Repasse; Histórico no CLAUDE.md ao fim.

## Deixado para quem constrói

Nomes de componentes/arquivos de tela, layout fino dos cards, formato do pop-up
(reaproveitar o padrão de `SimpleDealsDrawer`), mensagens de estado vazio.
