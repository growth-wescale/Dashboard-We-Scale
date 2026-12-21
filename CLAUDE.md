# Dashboard We Scale — Contexto para Claude Code

## Memória operacional compartilhada

Consultar o vault `/Users/gablimas/Library/Mobile Documents/iCloud~md~obsidian/Documents/Reccon`, entrada `11 We Scale/Cérebro We Scale.md` e nota `11 We Scale/Projetos/Dashboard We Scale/Projeto - Dashboard We Scale.md`. Ao concluir mudanças duráveis, atualizar a nota e reconciliar as ações/pendências do cockpit. Usar `/Users/gablimas/.codex/skills/manter-cerebro-operacional/SKILL.md` quando disponível. Registrar fonte, data e distinguir código local de produção verificada; nunca copiar segredos ou dados de leads. A atualização do histórico abaixo complementa a memória no vault.

> Este arquivo é carregado automaticamente em toda conversa nesta pasta.
> **Ao terminar qualquer mudança no dashboard ou no banco, registre em "Histórico
> de mudanças" no fim do arquivo** e atualize a seção correspondente aqui em cima.

---

## 1. O que é

### Natal 2026
AppLayout usa Natal.tsx e natal.css, com 13 artes em public/natal. Ativo por padrão, preferência ws-natal-2026 e botão de pausa. Visão Geral com Fábrica de Presentes e Saúde da Marca com Guardião. S&OP excluída. Envelope abre a carta diretamente até a integração do vídeo.

Dashboard de performance de **marketing e vendas** da We Scale. Duas áreas com
donos diferentes convivendo no mesmo app:

| Área | Abas | Dono |
|---|---|---|
| Marketing | Visão Geral, Saúde da Marca, Acompanhamento Meta, S&OP Marketing | Gabriel |
| **Expansão / Vendas** | **Visão Macro, Performance, Análise de Perda, Análise de Objeções, Relatórios, GP Setembro, Linha do Tempo, Configuração das Metas** | **Junior** |
| **Repasse** (aba própria, desde 15/12/2026) | **Unidades, Negociações** — unidades à venda/transferência e os interessados nelas | **Junior** |

**Junior mexe só nas abas de Vendas** — e, dentro delas, não em Análise de Objeções.

Análise de Termos vive **dentro** de Saúde da Marca (aba "termos" por marca), não como página separada. Cadências foi removida em 28/08/2026 — não estava em uso ativo.

- **Stack**: React 19 + TypeScript + Vite + Tailwind 4 + Supabase + React Router 7
- **Produção**: https://dashboard.srv1816822.hstgr.cloud
- **Repositório**: https://github.com/growth-wescale/Dashboard-We-Scale

---

### S&OP · lives da Comunidade Odonto Legacy

A folha de Legacy preserva inscrições históricas até outubro em `comunidadeLegacy.ts`. Novembro usa presenças externas do Zoom em `presencasLivesLegacy.ts`, deduplicadas por e-mail por encontro e entre encontros, sem identificadores no cliente. A contagem de membros ativos tem fonte própria.

### Marketing · Disparos de WhatsApp

A rota `/gastos-whatsapp` usa o gateway exclusivo de leitura em produção, com sessão de Marketing de acesso total. A página apresenta custo e mensagens por dia, totais por marca, consumo por conta e atribuição por finalidade. Os vínculos de outubro estão em `server/whatsapp_previa/eventos.sql`. A prévia de campanhas exige localhost e flag própria. A consulta nominal é exclusiva do operador configurado no servidor. Ver `server/whatsapp_previa/README.md`.

### Marketing · Acompanhamento Meta

Acompanhamento Meta tem somente o placar anual de 2026, com meta de R$ 4.932.000. Receita e contagem excluem Legacy (Odonto Scale), Odonto Club, Premium Club e Partner (We Scale), sem exceção em setembro. A tabela mensal segue com sete marcas. O placar não exibe o aviso de contrato sem valor.

A leitura de leads do mês em `missaoConsulta.ts` pagina de 500 em 500 até confirmar o término, com teto de 50.000 registros, contagem total quando disponível e rejeição de IDs repetidos ou resposta incompleta. O volume inclui contatos e captações; não equivale à quantidade de MQLs. Critérios dos indicadores, filtros, fontes e timeout permanecem inalterados.

### Fotos de Cassiana e Thaina — cobertura compartilhada (04/11/2026)

`fotosVendedores.ts` centraliza os retratos aprovados de `Cassiana Lavall`
(SDR) e `Thaina Freitas` (Closer), reutilizando os assets publicados. O perfil
compartilhado alimenta a TV; `FotoPessoa` atende os avatares da Configuração
de Metas, Performance, cinturão, trilhas e extrato. Os cards da Campanha usam
o mesmo mapa, com o recorte grande anterior; os avatares focam o rosto.
Foto ausente ou inválida volta às iniciais. Fotos e perfis das demais pessoas
mantêm as fontes anteriores; sem operações de banco ou mudança de cálculos.

Preparação em `codex/fotos-vendedoras-todas-paginas`, base `f57d3a8`/PR316.
Prévia isolada com recortes dos componentes reais: sete locais × duas
vendedoras, desktop/celular, falha de imagem, troca de pessoa e foto anterior
conferidos. 1.081 testes existentes, build e lint aprovados. Sem merge/deploy
desta ampliação; produção de 03/11 segue homologada apenas nos cards da
Campanha. Publicação e QA autenticado global permanecem gates separados.

### S&OP — dados de fechamento Scale Partner (27/10/2026)

A folha Scale Partner existente usa os seis totais informados por Gabriel para
15/08–19/10: investimento R$21.133,85,98 leads,51 MQL,CP-MQL R$414,39,
6 vendas e R$13.718 de receita. Mesmos componentes, estilos, cards e nove
folhas; nenhum slide adicional. O seletor existente identifica o fechamento;
meses explícitos e personalizados preservam seus recortes. Snapshot somente
para datas exatas e todas as fontes; referência01/05–12/08 disponível pelo
personalizado. Gráfico semanal/eventos continuam consultando o período,
conforme decisão de Gabriel; leitura cobre desde15/08, sem restringir aos
últimos35dias. Inscrições Beauty continuam separadas. Formatação original
preservada, incluindo valores monetários compactos. Fonte: texto fornecido no
chat/constante partnerFechamento.ts; sem escrita RD/banco, merge ou deploy.

## 2. Os DOIS Supabase (a confusão mais cara deste projeto)

| Projeto | Ref | Serve para |
|---|---|---|
| Marketing | `jmuluoksnlqrvzbcltim` | mídia paga, leads, SOP, termos |
| **Expansão** | **`cygxmduuwlwfbodfrlkr`** | **funil, metas, perdas, cadências, event sourcing** |

Clientes separados no código: `src/lib/supabase.ts` (Marketing) e
`src/lib/supabaseVendas.ts` (Expansão).

**Regra**: tudo de Vendas vem do Supabase de Expansão. A única coisa que ainda
vem do Marketing nas abas de Vendas é **investimento de mídia**, que sustenta
CAC e ROAS.

### Fonte da verdade é o RD Station, não o Supabase

`deal_snapshot` é **espelho** do RD CRM (UPSERT por `id_deal` via webhook n8n).
Escrever direto nele é sobrescrito no próximo sync. Mudança de dado de negócio
tem que ser feita **no RD via API**, e o espelho se atualiza sozinho.

```
RD Station CRM ──webhook──> processar_deal_evento() ──> deal_snapshot + deal_eventos
                                                              └──> views ──> dashboard
```

---

## 3. Modelo de dados de Expansão

### Tabelas centrais

| Objeto | O que é |
|---|---|
| `deal_snapshot` | estado atual de cada deal (espelho do RD). `payload` jsonb tem os campos personalizados |
| `deal_eventos` | log append-only de eventos (mudança de etapa, ganho, perda, troca de responsável, mudança de funil, mudança de fonte macro) |
| `vw_deal_ciclo_enriquecido` | 1 linha por **ciclo de vida** do deal. Chave composta `id_lead + ciclo` |
| **`vw_funil_vendas`** | **base das abas de Vendas.** Projeção da anterior com allowlist de funis, sem deals de teste e sem Excluído |
| `vw_funil_etapas_v2` | eventos de passagem por etapa — base dos modos de contagem |
| `dash_vendas` / `dash_etapas` | **cópias prontas** de `vw_funil_vendas` / `vw_funil_etapas_v2` que as abas de Vendas leem desde 03/11/2026: 1 linha por linha da view, com a `versao` em que mudou e lápide `removido`. Mantidas por `dash_sincronizar()` (pg_cron, a cada minuto); o navegador lê só pelas RPCs `dash_base`/`dash_mudancas`. Ver "Abas de Vendas ao vivo" |
| `vw_deal_etapa_periodos` | entrada/saída por etapa. **Sem consumidor no dashboard desde 17/09/2026** — o modo Aging deixou de usá-la |
| `vw_leadtime_stats` | percentis p25/p50/p75/p95 por etapa e marca. Idem: sem consumidor no dashboard |
| `vw_closer_reunioes` | 1 linha por reunião gravada no MeetRox: tipo (R1–R5 ou sem tipo), Closer no padrão de nome do RD, duração, nota da IA, link da gravação + marca/origem/fonte/SDR do negócio vinculado (via `vw_funil_vendas`). Base do bloco "Reuniões no MeetRox" (Performance › Closer), onde a gravação que é sessão de LIVE conta como R1 (`marcarLives`, no cliente). Ver `docs/sql/2026-10-01-closer-reunioes-meetrox.sql` |
| `vw_clara_lead` | 1 linha por negócio com disparo de cadência (desde ago/26): quem abriu a conversa no WhatsApp (`clara`, `bot` ou `nenhum`, pelo registro `cadencia.disparos`), se o lead já tinha negócio (mesmo e-mail ou telefone nos 365 dias antes), hand-off e ligação marcada pela Clara (tarefas de `db_tarefas_sdr`). Sem dado pessoal. O navegador lê pela RPC `clara_leads_json()` (JSON único, ~0,65 s). Base do relatório Clara × bot. Ver `docs/sql/2026-12-17-vw-clara-lead.sql` |
| `vw_reuniao_live` | 1 linha por negócio/ciclo de LIVE (R1 em grupo) com Diagnóstico desde 01/11/2026, ligado à gravação do MeetRox que foi a R1 dele: a **primeira** gravação de Closer com o e-mail do negócio nos convidados, até 14 dias antes do Diagnóstico. Para negócio marcado LIVE, a primeira gravação **em grupo** (convidados de 2+ negócios) vem antes. A gravação só é sessão de LIVE se for a R1 de ≥1 negócio com `tipo_r1 = 'LIVE'` (o título não decide). `call_id` nulo = sem gravação. Base da linha "em N reuniões · M de LIVE". Fora do `dash_*`. Ver `docs/sql/2026-11-24-reuniao-live.sql` |
| `vw_deal_gravacoes` | 1 linha por (negócio, gravação do MeetRox): só reunião de venda (o conjunto de `vw_closer_reunioes`), ligada pelo vínculo do MeetRox (`coalesce(id_deal, crm_deal_id)`) ou pelo e-mail do negócio nos convidados; `eh_live` = sessão de LIVE em `vw_reuniao_live`. Base da coluna "Gravações" dos pop-ups de deal. Ver `docs/sql/2026-11-24-deal-gravacoes.sql` |
| `vw_ciclo_autoagendamento` | 1 linha por (negócio, ciclo) em que o lead agendou sozinho a partir de 01/12/2026: `corte_sdr` (instante a partir do qual o SDR perde o crédito), `origem`, `fonte_corte` (`pagina_criou`/`evento`/`sql_sdr`) e `primeira_sql_sdr`. Alimenta `vw_funil_vendas.sdr_sem_credito_desde` e `vw_funil_etapas_v2.credita_sdr`/`sql_conta`. Ver "Autoagendamento" na seção 4 e `docs/sql/2026-12-07-origem-agendamento.sql` |
| `repasse_unidade` (+ `_prefixo`, `_status_hist`, `_negocio`) | espelho das Empresas "Repasse …" do RD (aba Repasse). Desde 15/12/2026. **Não confundir com `repasse_taxa_*`** (divisão da taxa de franquia). Ver "Repasse de unidades" |
| `vw_repasse_unidades` / `vw_repasse_negocios` | base da aba Repasse. **Só `service_role` lê** (valuation, passivo, recebíveis do franqueado): o navegador passa pela Edge Function `ler-repasse-unidades` |
| `vw_deal_origem_comercial` | 1 linha por deal: `Inbound` ou `Prospecção Ativa`. Agregado direto de `deal_eventos`, não passa pela cadeia cara de `vw_deal_ciclo`. `atribuicao_manual.origem_override` tem prioridade sobre a regra — ver seção "Inbound × Prospecção Ativa" |
| `vw_repasse_taxa` | 1 linha por versão × marca do **repasse da taxa de franquia** (% que fica com a We Scale; o resto vai pra marca). Tabelas `repasse_taxa_versao`/`repasse_taxa_marca`, imutáveis. Ver regra "Repasse da taxa de franquia" na seção 4 |

`vw_marketing_funil` é a view **antiga**, sem nenhuma aba de Vendas
consumindo ela mais (Análise de Perda migrou em 04/09). Não usar em código
novo.

### Campos que importam

- `fonte_macro` — classificação de negócio: `Inbound`, `Resgate`, `Prospecção Ativa`, `Sem Classificação`. Vem de `payload->>'Fonte Macro'`
- `sub_fonte` / `utm_source` — origem de tráfego (meta, google, ig…). Dimensão **ortogonal** à fonte macro. `sub_fonte` da view é normalização do `utm_source` no banco, **não** o campo "Sub-Fonte" do RD, e o dashboard não a usa: ela diverge do cliente (ex.: põe `audience_network` em "Outros"). O dashboard normaliza `utm_source` no cliente (`normalizeSubFonte`, `fonteMapping.ts`) e, **quando `utm_source` é vazio**, cai no campo "Sub-Fonte" do RD CRM (`payload->>'Sub-Fonte'`), exposto como `sub_fonte_crm` em `vw_funil_vendas` — valor **cru** (nomes de lista/evento: "Feira de Franquias 2026", "Busca Orgânica", "SBC Repasse"), sem agrupar
- `origem_comercial` — motor comercial do negócio: `Prospecção Ativa` se **qualquer** evento dele aconteceu nesse funil, `Inbound` caso contrário. **Não confundir com `fonte_macro`**, que tem um valor de mesmo nome mas é outra dimensão — ver seção "Inbound × Prospecção Ativa" abaixo
- `quantidade_unidades` — quantidade de franquias do produto anexado ao deal no RD. Disponível em **qualquer** etapa/status (não só Ganho); **0 quando o deal não tem produto cadastrado ainda** — não confundir com `saleUnits()` (`metrics.ts`), que floora em 1 pro toggle de vendas e pra toda contagem de venda da Campanha de Metas — cards, Metas por Marca e Corrida (venda fechada sem produto ainda conta como 1 unidade vendida)
- `tipo_r1` — tipo da R1 do negócio: `LIVE` (R1 em grupo, começou na Eletrovias em nov/2026) ou `Individual`. Vem do campo "Tipo de R1" do RD CRM (`6af3226d307c22002371c944`, obrigatório na Reunião Agendada SQL do Closer e nas etapas seguintes desde ~10/11/2026), lido em `payload->>'Tipo de R1'`. **Vale o que está no campo do RD: `LIVE` → LIVE, qualquer outra coisa (inclusive vazio) → `Individual`** (regra na view, 17/11). Não há trava de marca nem de data: negócio de outra marca marcado LIVE no RD vira LIVE (em 24/11, 1 da Odonto Legacy, provável erro de preenchimento). Grão é o deal (snapshot): vale para todos os ciclos dele
- `origem_agendamento` — campo "Origem do Agendamento" do RD (`payload->>'Origem do Agendamento'`, cru): quem agendou a R1 ("SDR manual", "Autoagendamento (página)", "Bot WhatsApp", "Consultor IA", "Closer direto", "Não identificado"). **Vazio conta como "SDR manual"** (`origemAgendamentoDe`, decisão do Junior em 07/12). Grão é o deal (snapshot). Mudança do campo vira evento `mudanca_origem_agendamento` (`event_fields_config`)
- `sdr_sem_credito_desde` — instante a partir do qual o SDR perde o crédito do ciclo (autoagendamento). Ler por `sdrCreditado(row, data)` (`src/lib/creditoSdr.ts`); nos eventos, `credita_sdr` (`eventoCreditaSdr`). Nunca comparar à mão
- `ciclo` / `eh_reciclagem` / `eh_ciclo_atual` — um deal perdido e reciclado tem várias linhas
- `eh_resgate` / `data_perda_anterior` — **resgate = negócio perdido e reaberto num dia (Brasília) diferente do dia da perda** (decisão do Junior em 17/11/2026): `ciclo > 1` e dia do início do ciclo (`data_criacao_negociacao`) posterior ao dia da perda que fechou o ciclo anterior (`data_perda_anterior`, lida de `vw_deal_ciclo_enriquecido`). Reabertura no mesmo dia da perda **não** é resgate, mesmo quando o banco abre ciclo novo (negócio perdido de novo em outro dia). Ciclo > 1 sem perda anterior conta como resgate. Fonte Macro "Resgate" de ciclo 1 não é resgate. No código, ler sempre por `ehResgate()` (`src/lib/resgate.ts`): pop-ups de deal (selo, leadtimes, filtro) e os 2 pts da Corrida usam a mesma função

### Inbound × Prospecção Ativa

São dois motores comerciais que não se comparam, e desde 27/08 as três abas de
Vendas mostram **um de cada vez** (toggle ao lado do título, sem estado
"Todos"). A regra:

> Um deal é **Prospecção Ativa** se QUALQUER evento dele aconteceu no funil
> "Prospecção Ativa". Caso contrário é **Inbound**. A prospecção contamina o
> deal inteiro — prospectado e depois negociado no Closer continua sendo
> Prospecção Ativa.

Três alternativas foram medidas e **descartadas**, todas dão resultado errado:

1. `nome_funil` — é o funil do **último** evento do ciclo. 620 ciclos nascidos
   no SDR aparecem como "Closer" só por causa do handoff
2. `fonte_macro = 'Prospecção Ativa'` — dimensão ortogonal (origem de captura,
   não funil de trabalho). 10 ciclos Inbound têm essa fonte; e dentro da
   Prospecção Ativa a maior fatia nem usa esse valor: 856 `Prospecção Ativa`
   + **391 `Resgate`** + 2 `Inbound`
3. funil do **primeiro** evento do ciclo — deixa de fora 90 ciclos que nasceram
   em Odonto Scale/SDR e migraram pro Prospecção Ativa no meio do caminho, sem
   terem sido perdidos

**Grão é o deal, não o ciclo, e dá no mesmo:** medido, **0 deals em 6.126** têm
um ciclo Inbound e outro Prospecção Ativa. Por isso a classificação sai direto
de `deal_eventos`, sem tocar em `mv_deal_ciclo_enriquecido`.

**Prospecção Ativa tem 0 vendas e R$ 0 de receita em toda a base** — os ganhos
e a receita inteira estão no Inbound. Não é bug de contagem: bate com a regra
de que Prospecção Ativa nunca tem Closer. No toggle dela o funil morre antes do
Fechamento e a conversão global é 0%.

Qualquer relatório novo (n8n, RPC, e-mail) tem que ler `origem_comercial` das
views, nunca reimplementar a regra.

**Override manual para artefato técnico.** A regra lê `deal_eventos` ao pé da
letra: qualquer linha com `nome_funil = 'Prospecção Ativa'` contamina, mesmo
que não seja prospecção de verdade. Achado em 27/08: `from_rdsm_integration`
(criação automática de deal via RD Marketing) às vezes cria o deal direto
numa etapa de Prospecção Ativa e o move pro funil certo segundos depois — sem
nenhuma ação humana. Não dá para apagar essa entrada no RD (a API não expõe
edição/exclusão de `deal_stage_histories`, só teve confirmado por
`404` em `GET /deals/:id/deal_stage_histories`), então `atribuicao_manual`
ganhou a coluna `origem_override`, com prioridade sobre a regra em
`vw_deal_origem_comercial` — mesmo padrão de `sdr_override`/`closer_override`.
Usar só para casos confirmados como artefato, nunca para "esconder" um deal
de Prospecção Ativa de verdade.

### Distribuição de leads por SDR (desde 16/10/2026)

A criação dos deals de conversão (chatbot `<marca>_multistep`) sai das
automações do RD Marketing e passa pela Edge Function **`distribuir-lead`**
(Expansão), alimentada por **um** webhook do RD Marketing (gatilho "Conversão",
sem filtro; formato legado `leads[]`, identificador em
`last_conversion.content.identificador`). Spec:
`docs/superpowers/specs/2026-10-16-distribuicao-leads-sdr-design.md`.

- **Peso = peso da versão ativa das metas** (`meta_pessoa.peso`), com cadeia
  de prioridade: `time_proprio` da regra vigente, **quando preenchido** (vale
  mesmo com meta publicada, desde 27/10) → versão ativa do mês → última versão
  ativa da marca → `nenhum` (responsável padrão). Função
  `distribuicao_time_da_marca(marca, em)`. Em 27/10 só marcas sem meta e a
  **Lisô Laser** (Bruna 100%, regra v5) têm time próprio; para voltar a Lisô à
  meta, publicar a regra com o time próprio vazio. O time próprio aceita
  qualquer cargo (a Bruna é Closer). A Lisô também não tem meta de SDR desde a
  V6 de outubro (etapas de SDR "sem meta", sem pessoa SDR).
- **Escolha**: `distribuicao_escolher` minimiza `n_i − p_i × (N+1)/100`
  (empate: maior peso, depois nome), contando só desde `reinicio_em` = o mais
  recente entre ativação da versão, virada do mês e última mudança de
  disponibilidade de alguém do time. "Dali em diante", nunca compensa.
- **`distribuicao_processar(payload)`** faz tudo numa transação com advisory
  lock por marca: regra vigente pelo evento → dedup (`janela_dedup_min`, 10) →
  barreira (campo `cf_*` + lista de valores barrados; **campo vazio passa**,
  array barra se qualquer elemento bater) → time → escolha → INSERT em
  `distribuicao_atribuicao` com `deal_pronto`. Modo `sombra` grava `simulado`
  (contador só de simulados); `ativo` grava `atribuido`/`fallback` e conta
  `atribuido` + `erro`.
- **Tabelas** (RLS sem policy; front lê só `vw_distribuicao_*`):
  `distribuicao_regra` (versionada, append-only, 1 vigente por marca, `marca`
  = nome das metas e `marca_rd` = valor do campo Marca do CRM),
  `distribuicao_atribuicao` (log de toda conversão, inclusive barradas),
  `distribuicao_disponibilidade` (fora_agora / ausência agendada),
  `distribuicao_config`. Escrita só pela Edge Function `gravar-distribuicao`
  (sessão do Marketing + `tem_permissao('acao.distribuicao-editar')`).
- **Conversão nova = deal novo**, sempre. Só o reenvio em < 10 min (mesmo e-mail, marca e
  formulário) vira `duplicado`.
- **Lead com deal aberto** (desde 28/10), achado por e-mail ou telefone (`distribuicao_tel_chave`:
  DDD + últimos 8 dígitos) em qualquer marca e funil (`distribuicao_deals_abertos`): o deal novo
  vai para o SDR que já atendeu o lead (SDR do deal aberto mais recente, se ativo, com user_id,
  cargo SDR/SDR-Closer e disponível; senão, rodízio) e ganha a anotação "este MQL já tem deal
  aberto" (link, funil, etapa, marca, responsável e se foi por E-mail, Telefone ou os dois).
- **Contato do RD reaproveitado** (desde 28/10): `POST /deals` com `contacts[]` sempre cria
  contato novo, então o deal nasce sem contato e é ligado por `PUT /contacts/:id` (`deal_ids`
  com a lista inteira) ao contato do e-mail (`contato.ts`). Só e-mail que o RD não conhece ganha
  contato novo.
- **Não envia "SDR Responsável"** (campo de opção com "Xay"/"Thiago"/"Sarah
  Padilha", a automação do RD também não preenchia). Dono = `user_id`.
- Segredos no Vault: `distribuicao_webhook_chave` (`?chave=` da URL do
  webhook), `teams_alertas_url`, `rd_token`.
- `sync_execucao.status` tem CHECK (`success`/`failure`/…): logar `error`
  descarta a linha em silêncio.
- **Registro preso** = `atribuido`/`fallback` sem `id_deal` há mais de 5 min (o POST
  no RD não fechou ou o worker morreu). Aparece em `vw_distribuicao_saude.presos_sem_deal`
  e o Reprocessar da tela reabre. **Timeout do POST não repete** (o RD pode ter criado o
  deal): fica em `erro` pedindo pra conferir no CRM antes de reprocessar. Só 429 e 5xx
  repetem. O token nunca entra em mensagem de erro (`semToken` em `rd.ts`): o Deno põe a
  URL inteira, com `?token=`, em erro de rede.
- **Virada do mês e ausências**: `date_trunc` em `America/Sao_Paulo` (o banco é UTC);
  ausência agendada só reinicia o contador em `inicio`/`fim`, `fora_agora` reinicia no
  cadastro. Alerta de silêncio: `pg_cron` `distribuicao_alerta_silencio` (minuto 20 de
  cada hora) avisa no Teams marca `ativo` sem lead há mais de `alerta_silencio_horas`
  em dia útil 9–20h.
- **Caixa reserva contra queda da API** (19/10): o RD Marketing não reenvia webhook. Um
  2º webhook ("Caixa reserva distribuição") manda cada conversão também para a Edge Function
  `caixa-reserva-leads` no **Supabase de Marketing** (tabela `lead_caixa_reserva`, guarda só o
  que pode virar deal). A `repassar-caixa-reserva` (Expansão, pg_cron
  `distribuicao_repasse_caixa_reserva` a cada 2 min) busca o que tem mais de 2 min, entrega à
  `distribuir-lead` e confirma na caixa; 3 falhas seguidas = API fora, tenta de novo na próxima
  rodada (espera até 10 min). Não duplica deal porque `distribuicao_processar` grava a chave
  `uuid do lead | evento | last_conversion.created_at` em `distribuicao_conversao_vista` e
  devolve "ignorado" para a mesma conversão. A chave `caixa_reserva_chave` existe nos dois
  Vaults. SQL: `docs/sql/2026-10-19-caixa-reserva-leads-marketing.sql` (Marketing) e bloco 16–17
  de `docs/sql/2026-10-16-distribuicao-leads.sql`. A função no Marketing foi publicada pelo
  painel (arquivo único `supabase/functions/caixa-reserva-leads/painel-arquivo-unico.ts`), com
  "Verify JWT" desligado: os conectores daqui não acessam o projeto de Marketing.
- **Bloqueio de Leads** (desde 23/11/2026, aba própria `/bloqueio-leads`; ver = `aba.bloqueio-leads`,
  bloquear/mudar marcas/desbloquear = ação `acao.bloqueio-leads-editar`): e-mail na lista para a marca do formulário vira `bloqueado` em
  `distribuicao_atribuicao` (sem deal, sem COF, fora do rodízio). A checagem
  (`distribuicao_bloqueio_vigente`) vem logo depois de achar a regra e antes da trava de 10 min, que
  ignora conversões bloqueadas. **Só por e-mail** (telefone não, decisão do Junior), **por marca**
  (nome interno da regra; a tela mostra `marca_rd`). Estado em `distribuicao_bloqueio` (marcas vazio =
  desbloqueado, nunca apagado), histórico append-only em `distribuicao_bloqueio_log` (trigger barra
  UPDATE/DELETE/TRUNCATE). Escrita só por `distribuicao_bloqueio_salvar` via Edge Function
  `gravar-bloqueio-lead` (sessão do Marketing + `tem_permissao('acao.bloqueio-leads-editar')` + conta sem
  limite de marca em `minhas_permissoes()`; motivo obrigatório; autor = e-mail do login). A RPC
  recebe as marcas que a tela mostrava (`p_marcas_antes`) e recusa com 409 se o bloqueio mudou
  nesse meio-tempo. Leitura: `vw_distribuicao_bloqueios`, `vw_distribuicao_bloqueio_log` e a RPC
  `distribuicao_lead_negocios(email)` (RPC, não view: a anon não pode baixar todos os contatos do
  CRM). O RD Marketing continua registrando a conversão e mandando e-mail (para isso, desativar o
  lead lá). SQL e testes em pg_temp: `docs/sql/2026-11-23-bloqueio-de-leads.sql` e
  `docs/sql/2026-11-23-bloqueio-de-leads-ajustes.sql`; spec
  `docs/superpowers/specs/2026-11-23-bloqueio-de-leads-design.md`.
- **Agendamento direto pela página** (desde 07/12/2026; regra `Odonto Legacy · agenda direta`, evento
  `agendadiretalegacy_multistep`). Regra com `distribuicao_regra.agendamento` (jsonb) preenchido;
  `time_da_marca` diz de qual marca das metas sai o time (aqui `Odonto Scale`). A decisão sai de
  `distribuicao_agendamento_caso`: negócio aberto da marca no SDR antes da SQL (Novo MQL a Conexão) ou
  no No Show → **mover** (dono não muda, sem rodízio); na SQL do SDR ou no funil do Closer → **anotar**
  (só os dados da R1 nova, anotação e 1 ligação); fora disso → **criar** (rodízio, fonte do RD
  "Autoagendamento (página)", que deixa o negócio fora da cadência 49). Criar e mover: PUT para a
  Reunião Agendada SQL do SDR com Origem do Agendamento = Autoagendamento (página), Canal de Conexão =
  Página de agendamento e Cidade/Estado/Fonte Macro só se estiverem vazios ("Não identificado" sem
  valor na conversão), **GET confere a etapa**, PUT com Data da R1 (dia), Data e hora da R1, Status,
  Link, ID do agendamento, Closer e Tipo (os 3 de texto existem no CRM desde 08/12), anotação e
  tarefas de confirmação (ligação 1 h depois, dentro do expediente; WhatsApp na véspera às 18h e 2 h
  antes; `agendamento.ts`). Sem COF nem e-mail D0. Negócio que não mudou de etapa = `extras_erro`
  `'etapa: …'` + alerta no Teams, e o Reprocessar refaz como mover. **Antes de mover ou anotar, a
  função lê o negócio no RD** (`revisarAcao`; o espelho atrasa minutos): apagado ou fechado → cria
  outro; já na Reunião Agendada SQL ou em outro funil (ex.: o SDR passou para o Closer) → só anota,
  sem trazer de volta nem sobrescrever a origem. O registro guarda a ação que aconteceu de fato. Lead que já agendou pela página e
  converte no formulário do Legacy → `duplicado` ("lead já agendou pela página") e anotação no negócio
  que existe, sem 2º negócio. **`deal_stage_id` vai na raiz do corpo do PUT**: dentro de `deal` o RD
  responde 200 e não move. Os `campo_*` da regra (regra v2, id 72, 08/12) apontam para os campos de
  texto que o Gabriel criou no RD Marketing: `cf_data_e_hora_da_r1`, `cf_status_da_r1`,
  `cf_link_da_r1`, `cf_id_do_agendamento`, `cf_closer_responsavel` (+ `cf_fonte_macro`). Conversão sem
  data = negócio sem data (só a ligação + alerta). A combinação de campos da conexão RD Marketing → RD
  CRM (tela do RD) também liga Data e hora, Link e ID, mas só vale para negócio criado por automação
  do RD Marketing, não para o da distribuição; Status e Closer não combinam lá (texto × seleção). SQL: `docs/sql/2026-12-07-distribuicao-agenda-direta.sql`; código em
  `supabase/functions/distribuir-lead/agendaDireta.ts` e `agendamento.ts`.

### Histórico da configuração das cadências (desde 27/10/2026)

Toda criação, alteração e exclusão em `cadencias`, `cadencia_passos`,
`cadencia_etapas`, `cadencia_condicoes`, `cadencia.templates`,
`cadencia.disparo_controle`, `motor_config`, `sdr_carteiras`, `feriados` e nas
tabelas `cadencia.acesso_*` grava uma linha em **`cadencia.config_historico`**
(trigger `zz_historico_config`): antes, depois, campos alterados, quem
(`autor_email` da sessão do app, ou `autor_papel` = `service_role`/`postgres`),
por onde (`origem` = `application_name` + user-agent) e o motivo. Só acréscimo:
UPDATE/DELETE no histórico são recusados. Leitura humana em
`cadencia.v_config_historico` (no UPDATE mostra só o que mudou). Em 27/10 cada
linha existente ganhou um registro `ESTADO_INICIAL` (459 linhas). Mudança feita
direto no banco deve se identificar na mesma transação:
`select set_config('cadencia.autor', 'Fulano', true), set_config('cadencia.motivo', '...', true);`.
SQL: `docs/sql/2026-10-27-cadencia-historico-config.sql`.

**Desligar o WhatsApp automático de uma marca** = tirar a marca de
`cadencia.disparo_controle.marcas_habilitadas` (o disparador grava `pulado`,
"marca nao liberada", sem criar tarefa). **Não** desativar os templates da
marca: marca sem template ativo vira "tarefa para o SDR" (`tarefa_sdr`), uma
tarefa a mais por dia. Sem o 1º WhatsApp enviado, o deal também não é movido
sozinho de Novo MQL para Tentando Contato (`mover_no_disparo_*` e
`mover_pendentes` dependem de um `enviado`). Lisô Laser está fora da lista
desde 27/10.

### Repasse de unidades (desde 15/12/2026)

Aba **Repasse** (mesmo nível de Vendas), sub-abas **Unidades** e **Negociações**. Spec:
`docs/superpowers/specs/2026-12-15-repasse-unidades-design.md`; SQL: `docs/sql/2026-12-15-repasse-unidades.sql`.

- **A unidade é a Empresa do RD** cujo nome começa com "Repasse" (`Repasse OU - Cuiabá/MT`).
  O prefixo diz a marca (`repasse_unidade_prefixo`: OU = Oral Unic **ligado**; LL/LISO = Lisô e
  INPOT = Inpot **desligados** até a marca entrar no processo: `update ... set ativo = true`).
  Empresa com "teste" no nome fica fora. Nome fora do padrão aparece em "Cadastro a conferir", nunca some.
- **Status** = campo personalizado de Empresa "Status" (Análise Squad / Em Prospecção / Em Repasse /
  Concluído). O antigo "Segmento" não é usado. Vazio = "Sem status". Toda mudança vira linha em
  `repasse_unidade_status_hist` (1ª linha de cada empresa = ponto de partida, data real desconhecida).
- **Negociações** = negócios do funil Repasse (`6a8ef358b82ba00020654de4`, 11 etapas, cadastradas em
  `rd_funis_etapas` em 15/12) ligados à empresa pelo `organization` do RD. Sem empresa = "Sem unidade".
- **Sincronização:** Edge Function `espelhar-repasse-rd` (pg_cron `espelho_repasse_rd`, minutos 7/22/37/52),
  só lê o RD. Página com erro deixa a rodada `partial` e não marca nada como removido. Log em
  `sync_execucao` (job `espelho_repasse_rd`).
- **Leitura:** `ler-repasse-unidades` confere o login do Marketing, `tem_permissao`
  (`aba.repasse-unidades` / `aba.repasse-unidades-negociacoes`) e **recusa quem é limitado a marcas**.
  As views e tabelas não aceitam anon/authenticated.
- **Histórico** (desde 15/12/2026, `docs/sql/2026-12-15-repasse-historico.sql`): o negócio tem o
  mesmo event sourcing de Vendas em `deal_eventos` (etapa, perda, ganho, retomada, responsável,
  funil, marca). A **empresa** não tem histórico na API do RD: cada leitura é comparada com a
  anterior e toda diferença de campo vira linha em `repasse_unidade_mudanca` (precisão de 15 min,
  sem saber quem mudou; nada antes de 15/12). Troca de empresa de um negócio vai para
  `repasse_unidade_negocio_mudanca`.
- **Na tela:** clicar no nome da unidade abre o histórico dela; clicar no nome do negócio abre a
  linha do tempo dele (`vw_repasse_historico_unidade` / `vw_repasse_historico_negocio`, só service_role,
  ações `historico_unidade` / `historico_negocio` de `ler-repasse-unidades`). É uma linha do tempo
  própria da aba: a Linha do Tempo de Vendas depende de `vw_funil_vendas`, onde o funil Repasse não entra.
- **`vw_funil_etapas_v2` deixa o funil Repasse de fora** (filtro por `id_funil`). Os nomes das etapas
  dele batem com `etapa_canonica` ("Novos Leads" = Novo MQL) e entrariam na base de eventos de Vendas.

### Abas de Vendas ao vivo (desde 03/11/2026)

Visão Macro, Performance, Análise de Perda e a lista da Linha do Tempo não leem
mais `vw_funil_vendas`/`vw_funil_etapas_v2` página por página. O banco mantém
cópias prontas (`dash_vendas`, `dash_etapas`) e o navegador guarda a base no
IndexedDB e recebe só o que mudou. SQL e explicação completa:
`docs/sql/2026-11-03-dashboard-vendas-tempo-real.sql`; código em `src/lib/aoVivo/`.

- **As views continuam sendo a fonte da verdade.** `dash_*` é cópia mantida por
  `dash_sincronizar()` (pg_cron `dash_sincronizar`, a cada minuto; ele também faz
  o REFRESH de `mv_deal_ciclo_enriquecido`, no lugar do job 19, desativado).
  Regra de negócio nova vai na view, nunca em `dash_*`.
- **Só trabalha quando algo mudou:** compara contadores de escrita
  (`pg_stat_user_tables`) das tabelas de que a matview e as views dependem e o
  `xmin` das regras das views (`CREATE OR REPLACE VIEW` conta como mudança, na
  rodada seguinte). Sem mudança, a rodada leva ~0,03 s; a cada 30 min roda de
  qualquer jeito, por segurança.
- **Coluna nova que o dashboard usa = dois lugares:** `dash_colunas()` (SQL) e
  `COLUNAS_VENDAS`/`COLUNAS_ETAPAS` (`src/lib/aoVivo/definicoes.ts`). Um teste
  compara as listas do arquivo SQL com as do código, e o navegador falha alto
  ("veio sem as colunas") se faltar uma. O `create or replace` de
  `dash_colunas` vai na MESMA transação do `select dash_sincronizar(true)`
  (senão, por até 1 min, os arrays velhos saem com os nomes novos).
- **Apelido de marca novo ou mudado** (`MARCA_ALIASES`, `brands.ts`): a base
  guardada no navegador já tem o apelido aplicado, então a "assinatura" do
  formato inclui a tabela de apelidos e o registro antigo é descartado sozinho.
- **Aviso ao vivo:** `realtime.send` no canal público `dashboard-vendas`, evento
  `versao`, payload só `{versao, epoca}` (nenhum dado). O navegador também
  confere sozinho a cada 5 min (30 s se o canal cair), ao voltar para a aba,
  quando a internet volta e no botão Atualizar.
- **Ordem das linhas importa** e é a mesma das consultas antigas
  (`definicoes.ts`): em "Deals únicos" fica o 1º evento de cada (deal, ciclo,
  mês), e a data dele aparece nos popups.
- **Só guarda no navegador quem vê todas as marcas** (`guardaLocal.ts`, ligado
  pelo `AcessoContext`). Logout ou troca de usuário apagam a base guardada
  (memória e IndexedDB `ws-dashboard-ao-vivo`) em qualquer tela; registro de
  outro usuário ou de outro formato é ignorado. IndexedDB que não responde vira
  "nada guardado" em 3 s.
- **Selo da tela:** "Ao vivo" (aviso funcionando), "Atualiza a cada 30 s" (sem
  o aviso), "Conferindo…" (mostrando a base guardada enquanto confere),
  "Sem atualizar" (o navegador não alcança o banco) e **"Atrasado"** (a
  sincronização no banco falhou — `dash_estado.ultimo_erro` — ou não roda há
  mais de 40 min).
- **Diagnóstico:** `select * from dash_estado` (`ultimo_resultado`,
  `ultimo_erro`, `versao`, `mudou_em`) e `cron.job_run_details` do job
  `dash_sincronizar`; falha do aviso em `dash_estado.aviso_erro`. Forçar todos
  os navegadores a baixar a base de novo: `select dash_forcar_recarga();` (troca
  a época, sincroniza e avisa).
- **Do RD à tela:** o banco segue o RD pelo `wf_5` (5 min) e pelo
  `espelho_rd_edge` (15 min), e isso não mudou; do banco à tela leva até ~1 min.

### Event Sourcing dirigido por configuração

Para rastrear um campo novo do payload **basta inserir uma linha** — sem tocar
em função nem no n8n:

```sql
insert into event_fields_config
  (nome_campo, tipo_evento, caminho_json, ativo, modo_processamento, label_no_payload)
values
  ('Meu Campo', 'mudanca_meu_campo', 'payload.Meu Campo', true, 'config', 'Meu Campo');
```

`processar_deal_evento` lê essa tabela e compara o payload antigo com o novo.

---

## 4. Regras de negócio (não quebrar)

**Trava de venda.** Só é venda se `status_atual = 'Ganho'`. `data_venda`
preenchida não basta — deals revertidos mantêm a data.

**Fechamento não é etapa.** No histórico de eventos, ganho é um *tipo de
evento*, não etapa. Contar Fechamento sempre pela trava de venda, nunca
procurando etapa no event sourcing.

**"Reunião Agendada SQL" só conta no funil do Closer** (`69b1badfe1def700137f1b89`).
A etapa existe também no SDR, e o handoff SDR→Closer gera dois eventos para a
mesma reunião. Duas reuniões só quando o deal **reentra** na etapa do Closer.
Nos modos de evento (Performance/Aging) a trava é `STAGE_ID_OBRIGATORIO` sobre
`id_etapa` do evento. No modo **Funil Atual** (que olha a etapa corrente do
deal, não o histórico) a mesma trava é `currentStage(row)` em `metrics.ts`,
comparando `vw_funil_vendas.id_etapa_atual` (= `deal_snapshot.id_etapa`) —
`resolveStage(etapa_funil)` sozinho não distingue SDR de Closer, só olha o
nome. Deal parado na "Reunião Agendada SQL" do SDR some do balde no Atual.

**Funil de teste: marca em teste agenda no próprio funil** (desde 17/11). O
"Funil de teste" (`6abf2318dca0200020ff065d`) só entra no dashboard para as
marcas liberadas em `dashboard_funil_teste_marca` (funil + marca + `ativo`;
hoje Kebabs). Trocar a marca do teste = 1 linha nessa tabela, sem mexer na
view. A "Reunião Agendada SQL" desse funil (`6abf237651c2d6002056f0b2`) conta
como SQL (`ETAPA_SQL_FUNIL_TESTE` em `metrics.ts`), porque lá não há handoff
pro Closer. **Ganho no funil de teste não conta como nada** (decisão do Junior):
`vw_funil_vendas` troca o status por `'Encerrado (teste)'` e zera `data_venda` e
`valor_contrato` — não é venda, nem perda, nem em andamento. As etapas que o
deal passou (MQL, SQL) continuam contando.

**Exceção: Odonto Legacy agenda no próprio funil** (desde 21/09). Para deal
de marca Odonto Legacy, o SQL é a "Reunião Agendada" do funil Odonto Legacy
(`68b84341646c55001ed64e53`, funil `68b84341646c55001ed64e4f`, que já se
chamou "Odonto Scale") — e a do Closer **não** conta para ele. A regra é por
marca do DEAL: `idsEtapaObrigatoria(stage, marca)` em `metrics.ts`; nos
eventos usa `vw_funil_etapas_v2.marca_deal` (de `deal_snapshot`), no Atual
usa `FunnelRow.marca`. Nunca `vw_funil_etapas_v2.marca` (retrato do evento).

**SDR/Closer de deal vivo = dono ATUAL, não o dono da última mudança de etapa.**
A eleição de `nome_sdr`/`nome_closer` em `vw_deal_ciclo` amostra `vw_deal_posse`
no instante `ts_fim_sdr`/`ts_fim_closer` — o **último evento `mudanca_etapa`**
daquela camada. `troca_responsavel` não é `mudanca_etapa`, então não move esse
âncora: um deal parado na mesma etapa desde antes de uma troca de responsável
ficava congelado no dono antigo (Thiago de férias → reatribuído a Xay/Sarah no
RD, mas o dash seguia mostrando Thiago). Desde 03/09 há a fonte `posse_atual`:
para o **ciclo corrente, `deal_snapshot.status IN ('open','ongoing')`**, e
conforme a **camada da etapa ATUAL** do deal (`datas.camada_atual` = camada do
último `mudanca_etapa`) — etapa SDR → escreve `nome_sdr`, etapa Closer →
escreve `nome_closer` — o nome vem do intervalo de posse aberto (`fim IS NULL`
= dono atual do RD), com prioridade sobre `evento`/`posse`/`campo_rd`. Usa
`camada_atual`, **não** `ts_fim_closer IS NULL`: um deal em No Show (camada SDR)
que já passou pelo Closer segue o dono como SDR, e a coluna de Closer fica
intocada. Deal Ganho/Perdido, ciclo antigo, ou numa etapa da outra camada
**não** tem o lado dele tocado — o SDR histórico de quem trabalhou o deal
continua congelado no handoff. `sdr_fonte`/`closer_fonte` = `'posse_atual'`
marca as linhas corrigidas por essa regra.

**SDR de deal que já passou pro Closer = último SDR dono ANTES da passagem.**
Desde 21/09, fonte `handoff` (prioridade máxima, só abaixo de
`atribuicao_manual.sdr_override`): se o ciclo tem evento de camada Closer
(`ts_ini_closer`), o SDR é o último intervalo de `vw_deal_posse` com dono de
cargo `SDR`/`SDR/Closer` iniciado antes dessa entrada. Vence a `posse_atual`:
um deal em No Show que voltou pra outro SDR reagendar mantém o SDR que fez o
agendamento original. A `posse_atual` segue valendo pra deal que nunca saiu
do SDR. Duas travas: só vale para `ts_ini_closer >= 01/08/2026` (antes disso,
funis legados como Odonto Scale tinham Closer atuando como SDR) e ignora dono
"desde sempre" sem nenhuma troca registrada (`ini = -infinity AND fim IS NULL`).
Motivo: a âncora antiga (`ts_fim_sdr` = último `mudanca_etapa` na camada SDR)
não via `troca_responsavel`. Um deal parado em Contato Efetivo, redistribuído
nas férias e agendado depois direto no funil do Closer ficava com o SDR
antigo.

**SDR que ficaria vazio: dois fallbacks no fim da cadeia** (desde 29/09, só
entram quando todas as outras fontes deram nada, nunca trocam um nome já
eleito):
1. `posse_final` — ciclo corrente, deal numa etapa de camada SDR (aberto **ou
   fechado**) e dono atual com cargo `SDR`/`SDR/Closer`. Cobre o deal que
   nasceu com o Closer, voltou pra um SDR (No Show, redistribuição) e foi
   perdido: a `posse_atual` só vale pra deal aberto, então o SDR sumia no
   instante da perda.
2. `posse` com dono `SDR/Closer` igual ao Closer eleito — quem faz os dois
   papéis (Vanessa Daniel no Odonto Legacy) aparece nas duas colunas.
3. `distribuicao` (desde 27/10) — ciclo 1 de deal criado pela distribuição de
   leads: quem recebeu o lead (`distribuicao_atribuicao`, `atribuido`), de
   qualquer cargo. Caso de origem: a Bruna (Closer) recebe os leads da Lisô e
   também fecha; o nome dela era descartado em `posse` por ser igual ao Closer
   eleito. Ela aparece como SDR **nos negócios dela** sem virar SDR no cadastro
   (segue `Closer` em `nome_cargo_foto`, sem meta de SDR).
Deal que nasceu e ficou só com Closer (indicação, franqueado, evento), com
"SDR Responsável" vazio no RD, continua **sem SDR** — é o dado real.

**Correção manual por ciclo vence tudo** (desde 11/12/2026). `atribuicao_manual_ciclo`
(`id_deal`, `ciclo`, `sdr_override`/`closer_override`, `motivo`) vence `atribuicao_manual` e
toda a cadeia de eleição em `vw_deal_ciclo` (`sdr_fonte`/`closer_fonte` = `manual_ciclo`). Use
esta quando o negócio tem ou pode ganhar outro ciclo (resgate): `atribuicao_manual` não tem
ciclo e troca o nome em todos. Nome igual ao de `nome_cargo_foto`. O `dash_sincronizar` vê a
gravação na rodada seguinte (~1 min).

**Perdido, reaberto e perdido de novo no mesmo dia não abre ciclo novo.**
Em `vw_deal_eventos_ciclo` (CTE `perdas`), com o deal perdido, uma perda só
fecha ciclo se `_closed_at` cair em **dia posterior** (Brasília) ao da perda.
Senão, o índice `ux_deal_eventos_perda_por_dia` descarta a 2ª perda e o
retrabalho de minutos virava um "ciclo 2", contando SAL/etapa duas vezes.

**Closer eleito nunca pode ter cargo SDR puro.** As três fontes de `nome_closer`
(`evento`, `posse`, `posse_atual`) leem `responsavel`/`dono` — um campo de
"quem está com o deal no RD agora", não "quem é Closer de verdade". Para um
negócio que entrou numa etapa do Closer mas foi perdido/no-show **antes** de o
RD reatribuir o dono pra um Closer real, esse campo fica preso no nome de quem
o entregou — quase sempre o próprio SDR. Achado em 04/09: 149 ciclos com
`nome_closer` = nome de SDR puro (Xayane 104, Thiago 27, Sarah Padilha 16),
87% já perdidos, mas 19 ainda "Em andamento" — apareciam no filtro de Closer
da FilterBar junto com os Closers de verdade. Fix: `clo_evento` e `clo_posse`
(e o ramo `posse_atual` dentro de `pre`) só aceitam o nome se
`nome_cargo_foto.cargo` da pessoa **não for exatamente `'SDR'`** — cai pro
próximo da cadeia (`campo_rd`, o `payload->>'Closer responsável'`, mantido por
outra automação e mais confiável). Cargo `'SDR/Closer'` (ex.: Vanessa Daniel,
que acumula os dois papéis) não é bloqueado de propósito — só o `'SDR'` puro.
**Não existe trava simétrica do lado SDR ainda** — um Closer aparecendo como
`nome_sdr` é medido e maior (568 ciclos), mas concentrado em funis legados
(`Odonto Scale`, `Get it`, `Inpot`/`Lisô Laser` como nome de funil) onde pode
ser fato histórico real (o Closer atual trabalhou como SDR antes da reforma de
funis), não bug — decisão de mexer aí fica pro Junior, ver pendência.

**SDR e Closer podem ser a mesma pessoa, se o cargo dela for SDR puro.** A
fonte `posse` de `nome_sdr` (dono no fim da fase SDR) tinha uma trava: se o
nome coincidisse com o `nome_closer` eleito, era descartado. Desde 21/09 essa
trava não vale quando o dono tem `nome_cargo_foto.cargo = 'SDR'` — é SDR de
fato, mesmo que também apareça como Closer. Caso de origem: marca sem Closer
(Instituto do Autismo), onde a SDR agenda e move o deal pro funil Closer sem
trocar o responsável.

**Passagens ≥ Deals únicos, sempre.** Os dois modos leem o histórico de eventos;
a deduplicação do modo único é por `(deal, ciclo, mês)` **depois** dos filtros.
Não usar `rn_deal_etapa_mes` do banco: a partição ignora funil.

**Aging é safra; Atual é estoque.** Os dois modos fazem a MESMA leitura — a
etapa CORRENTE de cada deal vivo (`eh_ciclo_atual` + `status_atual = 'Em
andamento'`, etapa por `currentStage`) — e diferem só no recorte: **Aging** só
conta quem tem `data_novo_mql` dentro do período filtrado (a safra), **Atual**
conta todo negócio em aberto e ignora o período. Antes de 17/09/2026 o Aging
lia `vw_deal_etapa_periodos` sem nenhum recorte de período e devolvia
praticamente a mesma lista do Atual. Deal sem MQL fica fora do Aging (não há
data de criação de lead para comparar) — em Prospecção Ativa isso pode zerar
o modo, e é o resultado correto: nada foi criado no período.

**O funil não é monotônico.** Deals pulam etapas: em ago/26, Pré-Contrato (3) >
Comitê (2). Taxa de passagem acima de 100% é normal, exibida com seta pra cima.

**Marca do evento não é confiável.** `deal_eventos.marca` (e portanto
`vw_funil_etapas_v2.marca`) é um retrato denormalizado gravado na ingestão:
nulo em ~17% dos eventos de ago/26, e 0% preenchido na origem
`api_backfill_stage_history`. A marca confiável é a do **deal** —
`vw_funil_vendas.marca` no dashboard, `deal_snapshot.marca` no SQL (é o que a
RPC do relatório diário já faz). Nunca filtrar evento por marca.

**Deal sem marca é invisível.** As views exigem marca preenchida. Deals sem
marca no RD não aparecem no dashboard, nem no Consolidado. **Exceção:** deal
no funil Odonto Legacy (`deal_snapshot.id_funil = 68b84341646c55001ed64e4f`)
sem Marca vira `'Odonto Legacy'` em `vw_funil_vendas` e em
`vw_funil_etapas_v2.marca_deal` — o funil é exclusivo da marca.

**Só quem é do time aparece pelo nome nas visões por pessoa, e as tabelas
por pessoa fecham com os cards.** "Do time" = ativo em `nome_cargo_foto`
(o hook lê o cadastro inteiro, de qualquer cargo). Quem não é (inativo, ou
fora do cadastro) entra numa linha só, **"Ex-integrantes"** (sem nome, sem
posição, por último, com a soma das metas de quem saiu), nas tabelas de SDR e
Closer da Performance, no popup por pessoa dos cards, na tabela "Por Closer"
do MeetRox, na "Perda por responsável" e no mini-gráfico "Por SDR/Por Closer"
dos pop-ups; e fica fora das opções dos filtros de SDR/Closer. Nas tabelas da
Performance, negócio sem responsável entra em **"Sem SDR"/"Sem Closer"**, e
pessoa ativa fora do cargo da tabela aparece pelo nome (Vanessa e Sarah fechando
como Closer, Bruna e Douglas como SDR). Com isso cada coluna da tabela soma o
card, inclusive com "Deals criados no período" (venda pela safra do MQL, igual
`countSales`). Linhas de grupo e de pessoa fora do cargo só aparecem com número
no período. O nome continua na tabela de negócios dos pop-ups. Regra em
`src/lib/equipe.ts` + `classificador` de `performanceRows.ts`. Pessoa nova tem
que entrar no cadastro, senão cai em "Ex-integrantes". A Campanha de Metas não
usa essa regra: lá o piloto é quem tem meta no mês. Exceção: quem tem meta só na marca `Geral` (caso da Paula, dez/26) compete e aparece com a meta dele, mas a meta não entra na soma do time (`soCompete`, `useMetasClosers.ts`).

**Reunião ≠ Diagnóstico desde a LIVE (nov/2026).** O Diagnóstico segue contando
pessoas; as reuniões (sessões) contam cada R1 individual como 1 e cada LIVE como 1
(`resumirReunioes`, a partir dos MESMOS eventos de Diagnóstico do card). A LIVE conta
no período em que aconteceu e, no filtro e na tabela de Closer, para quem a conduziu;
na tabela de SDR, 1 para cada SDR que tinha negócio nela. Negócio LIVE sem gravação
vira "LIVE estimada" (Closer + dia do Diagnóstico). A linha só aparece quando
Reuniões ≠ Diagnósticos.

**Autoagendamento: o SDR não leva o crédito** (desde 07/12/2026, vale de 01/12/2026
em diante, nunca antes). Quando o lead agenda sozinho (Origem do Agendamento =
"Autoagendamento (página)", "Bot WhatsApp" ou "Consultor IA"), tudo que acontece no
ciclo **a partir do agendamento** sai do SDR (SQL, Diagnóstico, SAL, No Show, venda,
perda em etapa SDR) e vai para "Sem SDR" nas tabelas por pessoa; o que veio antes (o
MQL de um lead que a SDR já trabalhava) continua dela. Quando a própria página criou o
negócio, o corte é o início do ciclo (o MQL também sai). O instante é calculado no
banco (`vw_ciclo_autoagendamento`): página que criou o negócio → início do ciclo;
senão o evento `mudanca_origem_agendamento` (ou a entrada na SQL do SDR a ±5 min, se
vier antes); senão a 1ª entrada na SQL do SDR do ciclo atual. Com filtro de SDR na
barra, `recortarCreditoSdr` apaga das linhas as datas depois do corte, para cards,
funil, Atual e pop-ups fecharem com a linha da pessoa. A Corrida de Performance também
segue (RR de autoagendamento "não pontua", com o motivo no extrato).

**No autoagendamento, o SQL conta no agendamento.** Nesse ciclo a entrada na "Reunião
Agendada SQL" do **SDR** conta como SQL (`sql_conta = true`), e a passagem para a do
Closer que só confirma não conta de novo (`sql_conta = false`); reagendamento depois
de No Show conta normalmente. No Funil Atual, negócio com corte parado na SQL do SDR
conta no SQL. Nos outros ciclos a trava de sempre ("só no funil do Closer") não muda.

**Período em curso termina hoje**, não no último dia. Senão o mês corrente
compete com meses fechados e todo indicador parece em queda.

**Repasse da taxa de franquia: vale a versão da DATA DA VENDA.** Em algumas
marcas só parte da taxa fica com a We Scale (Inpot 60%, Eletrovias 70%; o resto
vai pra marca). As % vivem em versões imutáveis com data "vale a partir de"
(`vw_repasse_taxa`); cada venda usa a de maior vigência ≤ `data_venda` em
Brasília, e venda anterior à 1ª versão usa a 1ª. Versão nova só pode começar
depois da última, então nunca reescreve histórico antes dela. Marca sem %
cadastrada conta 100% We Scale. **Metas continuam sobre a taxa cheia**
(`meta_financeira` é bruta), e "Receita" segue sendo a taxa cheia em todo
lugar; o valor We Scale/Marca aparece ao lado. Configuração: aba "Repasse das
taxas" em Configuração das Metas (`/metas?aba=repasse`), escrita só pela Edge
Function `gravar-repasse` com `acao.repasse-editar`.

---

## 5. Arquitetura da aba Visão Macro

```
src/lib/metrics.ts            camada ÚNICA de contagem (12 etapas, toggles, trava de venda)
src/lib/periodo.ts            granularidade, range de período e multi-seleção (puro, testado)
src/lib/aging.ts              agregação dos modos Aging e Atual — etapa corrente do deal vivo (puro, testado)
src/lib/fonteMapping.ts       normaliza utm_source em grupos
src/lib/funnelTypes.ts        tipos de vw_funil_vendas
src/lib/funilFilterOptions.ts opções cruzadas de Marca/Fonte/Sub-fonte (compartilhado Visão Macro + Performance)
src/lib/metaRitmo.ts          ritmo acumulado + meta do dia (usado pelo MetaRitmoCard)
src/lib/performanceRows.ts    agregação por SDR/Closer (aba Performance)
src/lib/equipe.ts             quem é do time (`nome_cargo_foto.ativo`); o resto vira a linha "Ex-integrantes" nas visões por pessoa
src/lib/reunioesCloser.ts     reuniões do MeetRox por tipo R1–R5: recorte pelos filtros da barra + agregação por Closer/marca (puro, testado)
src/constants/claraCortes.ts  datas do relatório Clara × bot: data de corte por marca (entrada da Clara em produção), janela e data da decisão (16/02/2027)
src/lib/relatorioClara/       relatório Clara × bot (puro, testado): leads.ts (quem entra e em que grupo), estatistica.ts (diferença ajustada por marca × canal + oscilação semanal), montar.ts (o que a página desenha)
src/hooks/useClaraLeads.ts    lê vw_clara_lead pela RPC clara_leads_json
src/pages/RelatorioClara.tsx  página /relatorios/clara (guia própria, sem menu, permissão da aba Relatórios)
src/lib/paginacao.ts          busca paginada em paralelo (count na 1ª página), repete página que falha — exige ORDEM TOTAL na query
src/lib/cacheConsulta.ts      cache em memória entre abas + dedup de carga em voo (usado por useReunioesCloser/useRepasseTaxas)
src/lib/aoVivo/colecao.ts      bases ao vivo, parte pura: monta as linhas, aplica mudanças, comparadores de ordem (testado)
src/lib/aoVivo/definicoes.ts   colunas/chave/ordem de dash_vendas e dash_etapas + recorte por origem (testado)
src/lib/aoVivo/baseAoVivo.ts   base no navegador: memória → IndexedDB → dash_base, depois só dash_mudancas (testado)
src/lib/aoVivo/canal.ts        aviso ao vivo (Realtime) + conferência de 30 s/5 min, ao voltar pra aba e no Atualizar (testado)
src/lib/aoVivo/armazemLocal.ts IndexedDB `ws-dashboard-ao-vivo` (só aceleração; falha vira "nada guardado")
src/lib/aoVivo/basesVendas.ts  liga as duas bases ao Supabase, ao canal e ao login (logout apaga)
src/lib/aoVivo/guardaLocal.ts  quem pode guardar a base no navegador (todas as marcas) + limpeza no logout, carregado com o app
src/hooks/useBaseAoVivo.ts     useSyncExternalStore das bases + status do canal
src/components/ui/AoVivoIndicador.tsx  selo "Ao vivo" (Visão Macro, Performance, Análise de Perda)

src/contexts/SharedFiltersContext.tsx   filtros compartilhados, persistidos em localStorage
src/components/ui/FilterBar.tsx         barra sticky
src/components/ui/TrapFunnel.tsx          funil visual (trapézios, custo, repetidos) — compartilhado com Performance
src/components/ui/FunilCompletoSection.tsx bloco do funil completo (12 etapas) em Performance
src/components/ui/MultiSelect.tsx         multi-seleção estilo Excel — usada pela barra E pelos filtros dos popups
src/components/ui/DateRangePicker.tsx     calendário + atalhos (Hoje/Ontem/...) pro filtro de Dia
src/components/ui/StageDealsDrawer.tsx    popup de deals de uma etapa (clique no funil) — filtros MultiSelect por marca/funil/fonte/SDR/closer, opções vêm sempre do próprio recorte
src/components/ui/RepeatedDealsDrawer.tsx popup de repetidos — por etapa ou "todas as etapas" (modo Passagens)
src/components/ui/SimpleDealsDrawer.tsx   popup leve (sem filtro) dos quadrantes de KPI — Receita, Fechamentos, Vendas por fonte
src/components/ui/dealDrawerShared.tsx    BarList/topBreakdown/StatusBadge/cell/fmtData usados pelos popups acima
src/components/ui/MetaRitmoCard.tsx       card de métrica com barra de ritmo + meta do dia
src/components/ui/ReunioesMeetroxSection.tsx bloco "Reuniões no MeetRox" (Performance › Closer): cards R1–R5, tabela tipo × Closer/marca, popup com link da gravação; LIVE conta como R1, marcada
src/lib/reunioesLive.ts          reuniões (sessões) ao lado do Diagnóstico: LIVE conta 1 (`resumirReunioes`, `mostrarReunioes`; puro, testado)
src/hooks/useReuniaoLive.ts      lê vw_reuniao_live (fora do dash_*; `pronto` = carregou sem erro)
src/components/ui/ReunioesLinha.tsx   "em N reuniões · M de LIVE" (degrau Diagnóstico da Visão Macro, cards de Diagnóstico da Performance)
src/components/ui/ReunioesDrawer.tsx  pop-up das reuniões: LIVEs com negócios e comparecimento, Diagnósticos de LIVE fora do recorte, R1 individuais
src/lib/reunioesGraficos.ts      gráficos do pop-up de Reuniões (rosca Individual × LIVE, marca, Closer, SDR) e o filtro deles (puro, testado)
src/components/ui/GraficosReunioes.tsx + useGraficosReunioes.ts  faixa de gráficos do pop-up de Reuniões
src/lib/gravacoesDeal.ts          gravações do MeetRox por negócio: agrupa, rótulo e dica dos botões (puro, testado)
src/hooks/useGravacoesDeal.ts     lê vw_deal_gravacoes (só com o pop-up aberto)
src/components/ui/GravacoesDeal.tsx  botões "R1/LIVE/…" e a célula da coluna "Gravações" dos pop-ups de deal (menos Análise de Perda)

src/lib/distribuicao/regras.ts  tipos das vw_distribuicao_* + textoBarreira/diffRegra/desvios (puro, testado)
src/hooks/useDistribuicao.ts    lê vw_distribuicao_painel/_regras/_atribuicoes/_disponibilidade/_saude/_campos_vistos
src/hooks/useGravarDistribuicao.ts  escrita via Edge Function gravar-distribuicao (publicar regra, disponibilidade, reprocessar)
src/pages/DistribuicaoLeads.tsx + src/components/distribuicao/*  aba Distribuição de Leads (só Administrador)
src/pages/BloqueioLeads.tsx + src/components/bloqueio/*  aba Bloqueio de Leads (aba.bloqueio-leads); lógica em src/lib/distribuicao/bloqueio.ts
supabase/functions/gravar-bloqueio-lead/  escrita autenticada da lista de bloqueio
supabase/functions/distribuir-lead/   webhook RD Marketing → RPCs → POST /deals (rd.ts tem os IDs de campo do CRM)
supabase/functions/gravar-distribuicao/  escrita autenticada da configuração
docs/sql/2026-10-16-distribuicao-leads.sql  todo o SQL aplicado (tabelas, RPCs, views) com os testes
src/hooks/useFunilVendas.ts   base ao vivo de vw_funil_vendas (dash_vendas): sem filtro de data, origem recortada no cliente
src/hooks/useFunilEventos.ts  base ao vivo de vw_funil_etapas_v2 (dash_etapas)
src/hooks/useMetasPerformance.ts  metas por colaborador/mês + `useMetaResumo` (meta por marca, soma vários meses, sem quebra por pessoa)
src/hooks/useMetasTimeResumo.ts   meta do time por marca (SDR+Closer) — sem consumidor desde 01/10/2026
src/hooks/useReunioesCloser.ts    lê vw_closer_reunioes inteira (sem filtro de data — recorte em reunioesCloser.ts)
src/lib/repasseUnidades.ts        aba Repasse (unidades em repasse): KPIs, esteira de Status, cadastro a conferir (repetidas por Levenshtein), funil e matriz das negociações (puro, testado)
src/lib/repasseUnidadesApi.ts     chamada à Edge Function ler-repasse-unidades (403 → ErroSemAcesso)
src/hooks/useRepasseUnidades.ts   useRepasseUnidades/useRepasseNegocios: cache por usuário, descarta resposta velha
src/pages/RepasseUnidades.tsx + RepasseNegociacoes.tsx + src/components/repasse/*  as duas sub-abas
supabase/functions/espelhar-repasse-rd/ + ler-repasse-unidades/  sincronização RD → banco e leitura autenticada
src/lib/repasse.ts                repasse da taxa de franquia: versão vigente na data da venda + divisão We Scale × marca (puro, testado)
src/hooks/useRepasseTaxas.ts      lê vw_repasse_taxa; publicarRepasse() grava pela Edge Function gravar-repasse
src/components/ui/DivisaoReceita.tsx  linha "We Scale / Marcas" dos cards de receita + bloco com quebra por marca
src/components/metas/RepasseTaxas.tsx aba "Repasse das taxas" da Configuração das Metas (em vigor, histórico, versão nova)
src/lib/metaRecorte.ts            meta dos cards da Performance: marcas × filtro de SDR/Closer
src/lib/relatorioMarca.ts         relatório da marca (Vendas › Relatórios): período, comparação, contagens e destaques (puro, testado)
src/pages/RelatorioMarca.tsx      /relatorios/:slug — o relatório numa guia própria, período no link
src/lib/mtdSeries.ts              séries acumuladas dia a dia do Comparativo MTD da Performance (mesmas regras dos cards, testado)
src/components/ui/ComparativoMtdChart.tsx  gráfico "Comparativo Month-to-Date" (Performance › SDR e Closer)
src/lib/mtd.ts                    visão MTD da Performance: fator da meta até hoje + mesmo trecho do mês anterior (puro, testado)
src/lib/corridaPerformance.ts     Corrida de Performance (Campanha de Metas): 1 lançamento por RR/venda com cada fator; o card de cada pessoa é a soma deles (puro, testado)
src/lib/corridaDados.ts           linhas de vw_funil_vendas → unidades da Corrida + "não pontuou" (quem não tem meta no mês, campo vazio); limites do mês em Brasília (puro, testado)
src/lib/corridaExtrato.ts         o porquê de cada fator em português, a conta da linha, motivo de não pontuar e a situação de um negócio + ciclo (puro, testado)
src/hooks/useCorridaPerformance.ts  dados do mês da Corrida: cards, extrato, "não pontuou" e realizado do Grid dos SDRs
src/hooks/usePontosDoNegocio.ts   Corrida do mês da RR/venda de UM negócio (cache de 2 min por mês), pro link "pontos" dos pop-ups
src/components/corrida/ExtratoCorrida.tsx   extrato de pontos (Campanha de Metas › Corrida): visões SDR/Closer, filtro por pessoa, "Não pontuou"
src/components/corrida/PontosDoNegocio.tsx  link "pontos" nos 4 pop-ups de negócio + janela com quanto o negócio deu (ou por que não deu)
```

### Os controles da barra

| Controle | Efeito |
|---|---|
| **Origem** (ao lado do título, não na barra) | Inbound × Prospecção Ativa. Filtrado **no servidor** — as opções de todos os outros filtros passam a derivar só do recorte ativo |
| Marca | multi-seleção estilo Excel. Todas marcadas == Consolidado. 2+ marcas: busca sem filtro no servidor e filtra no cliente |
| Período | granularidade (dia/mês/trimestre/ano) + quais períodos (multi-seleção estilo Excel, exceto no modo Dia) |
| Fonte / Sub-Fonte | `fonte_macro` / `utm_source` normalizado (Sub-Fonte cai no campo do RD quando `utm_source` é vazio). **Opções vêm dos dados, nunca de lista fixa** — e desde 31/08 **cruzadas** com os demais filtros ativos (Marca, Fonte, a outra) **+ a janela de período**: só aparece o valor que produz ≥1 deal no funil do recorte atual. O valor já selecionado sempre fica na lista (escape hatch) |
| SDR / Closer | `nome_sdr` / `nome_closer`, multi-seleção. Desde 04/09 também cruzados nesse mesmo esquema — inclusive um com o outro (escolher um SDR restringe as opções de Closer aos dele, e vice-versa) |
| Vendas | Negócios × Unidades |
| Deals criados no período | Off = data da etapa · On = safra de MQL |
| Contagem | Deals únicos × Passagens |
| Origem do agendamento | `origem_agendamento` (vazio = "SDR manual"), multi-seleção. Opções vêm dos dados, cruzadas com os outros filtros. Recorta o negócio inteiro |
| Tipo de R1 | Todos × Individual × Live (`tipo_r1`). Recorta o negócio inteiro: com Live o funil só mostra negócios de R1 em LIVE, desde o MQL. Também restringe as opções dos outros filtros. Não se aplica ao bloco do MeetRox |

Modos do card do funil: **Performance** (volume que passou no período,
`TrapFunnel`), **Aging** (negócios **criados no período** que seguem em aberto,
e onde estão hoje) e **Atual** (**todos** os negócios em aberto e onde estão
hoje, ignora o período) — os dois últimos renderizam `EtapaLeadtimeList`, não o
funil visual: uma etapa por linha, na mesma sequência do Performance, com 2
médias — tempo parado NESSA etapa e tempo em andamento no funil inteiro (desde
o MQL). Aging e Atual saem da MESMA função (`computeEtapaAtual`, em
`aging.ts`), lendo só `vw_funil_vendas`: a etapa corrente do deal e as datas da
própria linha. A única diferença é o `PeriodWindow` — o Aging passa a janela
(safra por `data_novo_mql`), o Atual passa `null`. Desde 11/09 a Visão Macro mostra as **12 etapas completas** do
catálogo (`STAGE_ORDER` — MQL → Tentando Contato → Contato Efetivo →
Interesse Reunião → Conexão → SQL · Reunião Agendada → Diagnóstico → SAL →
Oportunidade → Comitê → Pré-Contrato → Fechamento) em todos os 3 modos —
mesmo funil completo usado em Performance (antes a Visão Macro escondia
Tentando Contato e Interesse Reunião, um subconjunto de 10).

**Multi-seleção de período é união exata, não intervalo.** Selecionar Junho +
Agosto mostra só esses dois meses — Julho não entra, mesmo estando entre os
dois. `SharedFiltersContext.ranges` carrega essa união (um `DateRange` por
período selecionado, cada um truncado em "hoje" individualmente se estiver em
curso); `range` continua existindo só como caixa delimitadora pra textos e
consultas de servidor de intervalo único (ex.: mídia). Com 2+ períodos
selecionados, a comparação "vs. período anterior" some da tela — não há
"anterior" bem definido pra um conjunto não-contíguo.

### Linha do Tempo do deal

```
src/lib/timeline/tipos.ts       tipos da timeline (Momento, Fase, Timeline, etc.) — nenhuma lógica
src/lib/timeline/eventos.ts     deal_eventos → momentos brutos (etapa/no_show/perda/ganho/troca/mudança)
src/lib/timeline/tarefas.ts     db_tarefas_sdr → momentos (instante = conclusão ou prazo)
src/lib/timeline/reunioes.ts    DB_Reunioes_MeetRox → momentos (liga ao deal por id_deal ?? crm_deal_id)
src/lib/timeline/cadencias.ts   vw_deal_timeline_cadencias → entrada/saída de cadência e WhatsApp automático (só enviado/erro)
src/lib/timeline/montar.ts      momentos brutos das 4 fontes → Timeline (ciclo, fusão de handoff, camada, desvio, desfecho, fases)
src/lib/timeline/historico.ts   Timeline → lista ciclo → dia → itens (tarefas do dia juntas, eco da retomada fora, filtros) + donosDaFase
src/lib/timeline/layout.ts      cores e formatos de data/duração (rotuloDia, fmtDias, horaBR…)
src/lib/timeline/kanban.ts      card do quadro da lista /linha-do-tempo

src/hooks/useDealTimeline.ts    busca as 5 fontes em paralelo (eventos/tarefas/reuniões/cadência/ciclos), tolera falha parcial

src/components/timeline/DealHeader.tsx     cabeçalho (marca, origem, fonte, resgate, responsáveis, KPIs)
src/components/timeline/ResumoCiclos.tsx   faixa do negócio: fases proporcionais ao tempo, intervalo perdido entre ciclos, quem estava com ele
src/components/timeline/HistoricoDeal.tsx  lista de tudo o que aconteceu, com filtros por tipo e detalhe que abre no lugar
src/components/timeline/DetalheMomento.tsx detalhe de um item (tarefa, perda, reunião com scorecard, cadência, troca)

Rotas: /linha-do-tempo (lista de deals) e /linha-do-tempo/:idDeal (história de UM deal).
```

Quatro regras que já custaram tempo pra achar:

- **Lê VIEW (`vw_deal_timeline_eventos`/`_tarefas`/`_reunioes`/`_cadencias`), nunca tabela
  crua.** E a view tem que rodar com os direitos do dono do começo ao fim: se
  alguma view no meio for `security_invoker` sobre tabela com RLS, o anon recebe
  0 linhas sem erro (foi o que apagou a linha do tempo de 16 a 17/11, ver
  histórico). `supabaseVendas` nunca autentica (login vive no Marketing) — toda
  consulta ao Supabase de Expansão roda como role `anon`. `deal_eventos` tem
  RLS ligado e zero políticas; `db_tarefas_sdr`/`DB_Reunioes_MeetRox` têm 1
  política cada, só pra `authenticated`. Ler a tabela direto volta vazio sem
  erro nenhum — foi assim que a 1ª versão da tela renderizou em branco pra
  todo mundo. As 3 views (`docs/sql/2026-09-16-linha-do-tempo-views.sql`)
  rodam com os direitos do dono e contornam o RLS por baixo, mesmo padrão dos
  outros 7 hooks de Vendas (nenhum lê tabela crua).
- **Reunião liga ao deal por `coalesce(id_deal, crm_deal_id)`** —
  `id_deal` só está preenchido em 8 de 1.550 linhas de `DB_Reunioes_MeetRox`;
  o vínculo de verdade é `crm_deal_id`.
- **Dois momentos consecutivos na mesma etapa só fundem se ficarem a menos de
  5 minutos um do outro.** Medido em `deal_eventos`: 1.833 de 2.699 repetições
  consecutivas de etapa acontecem em ≤1 minuto — é o handoff SDR→Closer
  emitindo a mesma etapa 2x — enquanto 396 acontecem com mais de 1 dia de
  diferença e são reentrada de verdade na etapa, que não pode ser fundida.
- **Etapa que o catálogo não conhece vira nó cinza com o nome cru, nunca
  some.** Assim a história do deal não fica com buraco quando `resolveStage`
  não reconhece o rótulo (funil legado, digitação diferente no RD, etc.).

---

## 6. Deploy

`main` é protegida. Todo trabalho passa por PR; o merge dispara o deploy
automático (build + rsync para a VPS), que leva ~45s.

```bash
git checkout -b feat/nome-curto     # ou fix/, docs/, refactor/, chore/
# ... mudanças ...
git commit -m "feat(vendas): descrição em pt-BR"
gh pr create --base main
# CI passar -> merge -> deploy automático
```

Convenções em `CONTRIBUTING.md`. Commits em pt-BR, Conventional Commits.

**Cache do navegador (desde 19/10/2026).** O nginx da VPS
(`/opt/dashboard/nginx.conf`, cópia versionada em `deploy/nginx.conf`) manda
`Cache-Control: no-cache` no `index.html` e em toda rota do app, e
`immutable` de 1 ano só nos JS/CSS com hash em `/assets`. O deploy **não**
sincroniza esse arquivo: mudou `deploy/nginx.conf`, aplicar na VPS à mão
(`cat > nginx.conf`, nunca `mv`/`cp` por cima: é bind mount de arquivo e
trocar o inode deixa o container no arquivo antigo), depois
`docker exec dashboard-app-1 nginx -t && docker exec dashboard-app-1 nginx -s reload`.

### Papéis de acesso (RBAC frontend)

Dois papéis, guardados em `auth.users.raw_app_meta_data` no Supabase de
Marketing:

- `admin` (default): time interno, vê tudo. É o que qualquer usuário sem
  `role` explícito ganha — fail-safe.
- `marca`: pessoa da marca cliente (ex.: franqueado Inpot). Vê SÓ Visão
  Geral (fixada na própria marca) e Saúde da Marca > [minha marca].

**Como cadastrar um novo usuário `marca` (ex.: Inpot):**

**Opção A (recomendada) — Supabase Studio:**
1. Studio (projeto Marketing) → Authentication → Users → **Add user**
   → "Create new user" com email e senha (marca "Auto Confirm User").
2. SQL Editor → rodar:
   ```sql
   UPDATE auth.users
   SET raw_app_meta_data = raw_app_meta_data
     || '{"role":"marca","marca":"inpot"}'::jsonb
   WHERE email = 'pessoa@inpot.com.br';
   ```
   O `marca` é o **slug** de `BRAND_LIST` (`inpot`, `oral-unic`, `viva`, etc.).

**Opção B (via SQL direto — cuidado com armadilha):** SE criar user via
`INSERT INTO auth.users` direto no SQL, ATENÇÃO: o GoTrue quebra com
"Database error querying schema" no login se os campos de token forem
NULL — ele espera **string vazia**. Sempre setar `confirmation_token`,
`recovery_token`, `email_change`, `email_change_token_new`,
`email_change_token_current`, `reauthentication_token`, `phone_change`
e `phone_change_token` como `''` (não deixar `NULL`), `is_super_admin`
como `NULL` (não `false`), e `raw_user_meta_data` como
`{"email_verified": true}`. Caiu na primeira tentativa de criar Elen +
Camila (11/09/2026) — precisou UPDATE depois. Studio (Opção A) trata
esses defaults sozinho.

3. Login normal em https://dashboard.srv1816822.hstgr.cloud — a sidebar
   já mostra só o que aquela marca pode ver.

**Bugs a evitar:**
- `raw_user_meta_data` é editável pelo próprio usuário via API. NÃO use
  esse campo pra role — só `raw_app_meta_data` (Service Role only).
- `role=marca` sem `marca` definida = estado inválido; `useAuth` faz
  fallback pra admin nesse caso pra não travar o dashboard em limbo.

**Limite conhecido (aceito):** MVP frontend-only. Um usuário `marca`
determinado poderia abrir DevTools, forçar state e ver dados de outra
marca. Aceitável pra franqueado legítimo. Fase 2 (RLS backend) trava
isso no banco quando o time achar necessário.

---

## 7. Armadilhas do ambiente (custaram tempo)

**A pasta está no OneDrive.** Build local leva minutos porque o OneDrive
intercepta cada I/O, e o dev server do Vite chega a travar. Para build e teste,
copie o `src/` para disco local:

```bash
rsync -a --delete "$PWD/src/" ~/ws-dashboard-build/src/
cd ~/ws-dashboard-build && npm run build && npx vitest run    # ~300ms
```

**`tsc --noEmit` é mais permissivo que `tsc -b`.** O build de produção usa
`-b` e pega import não usado. Sempre valide com `npm run build`.

**`overflow: hidden` mata `position: sticky`.** Torna o elemento container de
rolagem. Use `overflow-x: clip` (já corrigido no `AppLayout`).

**Python do sistema não tem certificados raiz.** Scripts que chamam API externa
devem usar `curl` via `subprocess`, não `urllib`.

**API do RD Station CRM**: token vai em **query param** `?token=`, nunca em
header Authorization. Campos obrigatórios vazios (ex.: Marca) fazem qualquer
`PUT` falhar com 422 — o erro vem em `deal_required_custom_fields`. `PUT` de
custom fields faz **merge**, não substitui os demais.

**Paginação por OFFSET exige ORDEM TOTAL.** O PostgREST limita 1000 linhas por
request; se a ordenação tiver empate (ex.: só `order=dia`), páginas vizinhas se
sobrepõem e linhas se repetem/somem — de forma **determinística**, então nunca
parece flutuação. Em 15/09 isso escondia 81 eventos/mês. Desempate até a chave
(ou todas as colunas selecionadas). Use `buscarTodasPaginas` (`paginacao.ts`).

**Origem nova de sync = entrar na lista de `processar_deal_evento`.** Todo
caminho que chama `registrar_stage_history` antes de `processar_deal_evento`
precisa ter o seu `p_origem` em `v_etapa_vem_do_historico`. Senão a segunda
função grava a mesma etapa de novo (data = `updated_at`, ms a minutos depois)
e o modo Passagens mostra "repetidos" que não existem no RD. Foi o que a
`espelhar-rd` (`api_espelho_edge`) fez de 31/08 (modo live) a 29/09: 2,5 mil passagens
fantasmas.

**Lentidão: medir antes de mexer no banco.** `response.origin_time` nos
`edge_logs` (query_logs) mostra o tempo do servidor; comparar com o tempo no
cliente. curl abre TLS por request e distorce — medir com Node `fetch`
(keep-alive), que se comporta como o browser.

**Carregamento filtrado de Marketing (02/10/2026).** `useMediaData`, `useLeads`
e `useVendasFunil` compartilham `useConsultaFiltrada` + `consultaFiltrada.ts`:
cache em memória de 60s por fonte/filtros, deduplicação em voo, cancelamento
quando não há consumidores, descarte de respostas antigas e timeout de 60s
por carga paginada. Refresh manual/polling de 5min forçam revalidação; logout
ou troca de usuário limpa o cache. `enabled: false` impede consultas extras.
Não confundir com os hooks novos de Vendas (`useFunilVendas`/`useFunilEventos`).
As fontes, filtros SQL e ordem existentes foram preservados; medir latência
e revisar a ordenação total da paginação separadamente com acesso autorizado.

**Hook com `await` + `setState` precisa descartar resposta velha.** Trocar
filtro rápido dispara várias consultas, e a rede devolve fora de ordem. Se o
hook não confere depois do `await` que a chave (meses, origem, filtros) ainda
é a ativa, a resposta mais lenta de uma seleção intermediária fica na tela até
recarregar a página. Padrão: `chaveAtiva` (`useMetaResumo`)
ou `useConsultaFiltrada`. O `cancelled` que muitos hooks têm só barra o polling
depois de desmontar, não protege a resposta. Em 15/10 o card de meta somou
Jul+Set com só Setembro selecionado.

**`new Date('YYYY-MM-DD')` (sem hora) parseia como meia-noite UTC, não meia-
noite local.** Formatar isso em Brasília (UTC-3) devolve o dia ANTERIOR.
Só afeta colunas `date` puras (ex.: `vw_funil_etapas_v2.dia`) — colunas
`timestamptz` sempre chegam com hora e não têm esse problema. `toLocalDate`
(`dateUtils.ts`) já trata isso: string no formato `YYYY-MM-DD` passa direto,
sem conversão de fuso.

**Inline style não aceita media query.** O app inteiro é `style={{…}}`. Pra
layout que muda por tamanho de tela (ver `src/styles/responsive.css`):
1. valor que muda (padding da página, colunas estreitas) → token CSS lido via
   `var(--page-pad-x)` no inline;
2. grade que muda de colunas → classe `rs-grid rs-cols-N` / `rs-split`, **sem**
   `gridTemplateColumns` inline (o inline ganha da classe e anula o corte);
3. estrutura que muda (menu vira gaveta, filtros viram painel) →
   `useMediaQuery(MQ_COMPACTO)` de `src/hooks/useMediaQuery.ts`.
Grade `auto-fit` de cards: `minmax(min(240px, 100%), 1fr)` — sem o `min()` ela
estoura em tela mais estreita que o mínimo. Tabela de colunas fixas: embrulhe
em `rs-scroll-x` com `minWidth` no miolo (card com `overflow: hidden` corta sem
avisar). Cortes: celular ≤ 640px, compacto (celular + tablet em pé) ≤ 1023px.

---

## 8. Pendências conhecidas

- [ ] **SDR dono por poucos minutos antes de passar pro Closer some do dash** (11/12/2026). O
  espelho lê o RD de 5 a 15 min e posse menor que isso não vira `troca_responsavel`: o
  `handoff` credita o dono anterior ou o SDR fica vazio. Em dez/26, 3 de 66 agendamentos (todos
  da Cassiana), corrigidos em `atribuicao_manual_ciclo`. Solução de fundo: gravar o dono de cada
  webhook do RD (a sequência real está em `bronze.rdcrm_webhook_journal` do oralunic_dw)
- [ ] **Origem do Agendamento obrigatória (retroativo feito em 07/12/2026).** Junior: deixar o campo
  visível e obrigatório nas etapas da spec (seção 4.1: Reunião Agendada SQL e No Show do SDR e da
  Prospecção Ativa, Reunião Agendada SQL do Scale Partner e todas as etapas do Closer), avisar o time
  ("SDR manual" ao agendar; não trocar a Origem de negócio da página), apagar no RD os 8 negócios de
  teste (A/B/C do E2E e A–E da cadência 49) e, no dia seguinte, conferir se o bot das outras marcas ainda
  consegue pôr negócio na SQL do SDR (se o RD recusar, tirar a obrigatoriedade só dessa etapa).
  Gabriel: criar e mandar na conversão os campos da R1 (data e hora ISO, ID, status, link, Closer)
- [ ] **Agendamento direto (07/12/2026): congelar o corte do crédito do SDR.** `vw_ciclo_autoagendamento`
  decide pelo valor ATUAL de "Origem do Agendamento": se alguém trocar a Origem de um negócio criado ou
  movido pela página (ou ele for perdido e reagendado pelo SDR num ciclo novo), o ciclo da página volta
  a creditar o SDR. Proposta: gravar o corte numa tabela quando ele é decidido e nunca desfazer. Também
  aberto: formulário e página do mesmo lead com segundos de diferença podem criar um 2º negócio (travas
  diferentes por regra), e os `campo_*` da regra 67 esperam a 1ª conversão real da página

- [ ] **Teste Kebabs: segmentação "kebabs_multistep" no RD Marketing.** Deu deal duplicado em
  19/11 (ver histórico). O fluxo foi desativado; se alguém criar outro fluxo de "Criar Negociação"
  em cima dessa lista ou da conversão, todo lead da Kebabs volta a virar dois deals. O deal da
  distribuição já nasce com Cidade/Estado (a LP pergunta), então PUT por API funciona
- [ ] **Aposentar o paliativo do resgate da Corrida** (`ehRetomada`/`pesoDaUnidade` em
  `corridaPerformance.ts`, negociação reaberta = 2 pts) quando o projeto que muda o RD para Contato ×
  Negociação entrar em vigor: o resgate passa a nascer como negociação nova no mesmo contato, com Fonte
  Macro = Resgate, e a fonte já dá os 2 pts. Prompt do projeto em
  `docs/superpowers/prompts/2026-11-03-super-prompt-crm-contato-negociacao.md` (pasta principal, não
  commitado); tarefa do Junior no Notion com prazo em 05/11. Ver entrada de 03/11 (2)
- [ ] **Corte de mês em UTC nos outros hooks da Campanha de Metas:** `useMetasClosers`,
  `useRealizadoPorMarca` e `useHistoricoAtingimento` filtram `data_venda` com `mesRef` e `…T23:59:59` sem
  fuso, e o banco lê em UTC: venda das 21h à meia-noite do último dia do mês (Brasília) cai no mês
  seguinte. A Corrida já usa `limitesDoMes` (-03:00) desde 03/11. Nenhuma venda nessa faixa desde set/26
  (conferido em 03/11), então nada muda hoje

- [ ] **Lisô Laser sem bot e sem dono no RD Conversas (27/10):** o fluxo "(Lisô Laser) Bot - M1 regiao +
  CRM" foi **despublicado** do número "Lisô Laser 09" (5547991923409), não excluído: segue salvo em
  Automação de conversas (para religar: ⋮ → Publicar no canal → ligar esse WhatsApp → Salvar). Ele
  respondia qualquer mensagem fora de atendimento, mexia na etapa do deal pelos webhooks do n8n
  `mover-crm-*` e jogava na fila do setor "Lisô Laser - Novos MQLs". A Bruna **não vai ter usuário** no
  RD Conversas (decisão do Junior), então mensagem que chega no número da Lisô cai na fila de espera
  geral e alguém com acesso precisa atender ou repassar; `cadencia.sdr_carteiras` não se aplica a ela.
  Em aberto: os 46 deals abertos da Lisô com a Xayane (passar para a Bruna move o MQL desses deals para
  o nome dela no painel, porque deal aberto em etapa de SDR mostra o dono atual)
- [ ] **Reconciliação da cadência travada não avisa ninguém.** Em 23 e 26/10 a rodada das 06h
  ficou `em_andamento` sem fim e só se descobriu pelos leads parados no RD (entrada de 26/10).
  Falta um alerta (ex.: `pg_cron` que avisa no Teams quando a rodada do dia útil não fecha em
  90 min). Também: os disparos em `erro` do Tallos não têm reenvio automático
- [x] ~~Bot do WhatsApp do Odonto Legacy no RD Conversas levava o deal ao funil antigo~~ — RESOLVIDO
  em 26/10 11h20: o bot passou a chamar os webhooks genéricos do n8n, os mesmos das outras marcas
  (entrada de 26/10). O funil Odonto Legacy foi apagado no RD no mesmo dia. Os 3 workflows
  `-odonto`/`-os` do n8n da We Scale ficaram sem uso: desativar
- [x] ~~Repasse da taxa: Odonto Legacy, Scale Partner e Instituto do Autismo sem %~~ — confirmado pelo Junior em 22/10: 100% We Scale, cadastradas na V1
- [ ] **Distribuição de leads: sobras da virada.** As 10 marcas estão em `ativo` (19/10) e a
  caixa reserva está no ar. Falta: (1) a "OdontoScale > CRM (Limpo)" (LP antiga,
  `odontoscale_multistep`, 4 conversões de 20 a 22/10) **segue ativa** porque a distribuição não
  conhece esse evento; em 26/10 passou a criar o deal no SDR / Novo MQL (antes ia direto para o
  funil Odonto Legacy, apagado no mesmo dia). Conferir na próxima conversão se o deal chega com
  Marca = Odonto Legacy e entra na cadência 3; desativar quando o Gabriel trocar a LP; (2) IDA: a barreira lê
  `cf_capital_text` ("Menos de R$ 550k"), confirmar na 1ª conversão; (3) Beauty Connection
  agora grava Marca = "Beauty Connection" no deal (a automação antiga gravava Lisô Laser);
  (4) conferir no RD a segmentação da Oral Unic ("Até R$ 200.000" virou deal na automação
  antiga); (5) Brunno fora de `nome_cargo_foto` (responsável padrão em branco no editor);
  (6) limpar deals/leads de teste (inclusive `teste.caixa.a/b@exemplo-wescale.com`), o fluxo
  "TESTE COF distribuição (apagar)" e desligar a regra Teste.
- [ ] **Transferência de carteira** (SDR de férias/saída: transferir no RD os deals
  em etapas iniciais e as reuniões agendadas no período, pelos mesmos pesos) —
  segunda entrega da distribuição de leads, decisão do Junior em 16/10
- [x] ~~Segmentações "Entrada Chatbot - <marca>" sem uso~~ — seguem em uso: a automação da COF continua disparando por elas (decisão de 19/10)
- [ ] **Entrega 2 do controle de acessos: blindar os dados no banco.** Hoje a permissão vale no app e em `gravar-meta`; as 21 views `vw_*` de Expansão aceitam SELECT da chave anon sem sessão (`supabaseVendas.ts` usa `persistSession: false`) e 18 tabelas de Marketing têm policy pra anon/public. Precisa: Expansão validar o usuário do Marketing (JWT/claims) e usar `tem_permissao` nas views/RLS. Parte de Marketing exige OK do Gabriel. As RPCs `dash_base`/`dash_mudancas` (abas de Vendas ao vivo, 03/11) entram no mesmo pacote: são `security definer` executáveis pelo anon, com os mesmos dados das views
- [ ] **Desligar cadastro público no Supabase de Marketing** (Auth → "Allow new users to sign up"). Conta criada por fora cai em "sem acesso", mas não deveria nem existir
- [ ] **E-mail de convite e de "Esqueci minha senha" usam o SMTP padrão do Supabase** — remetente genérico, texto em inglês e limite baixo de envios/hora (o mesmo limite vale pros dois fluxos; estourou, a tela de esqueci senha pede pra esperar). Configurar SMTP próprio + template em pt-BR, e cadastrar `https://dashboard.srv1816822.hstgr.cloud/definir-senha` em Auth → Redirect URLs

- [ ] **Closer com cargo SDR puro contamina o filtro/eleição de `nome_sdr`** — o inverso do fix de 04/09 (que travou o lado Closer). Medido: 568 ciclos com `nome_sdr` = nome de Closer ativo (Rômulo 216, Jéssica 181, Giullia 97, Douglas 49, Aurélio Briano 23), concentrados em funis legados (`Odonto Scale`, `Get it`, `Inpot`/`Lisô Laser` como nome de funil — não a marca). Pode ser fato histórico real (closer atual trabalhou como SDR antes da reforma de funis de agosto), não necessariamente bug — precisa validar caso a caso com o Junior antes de aplicar a mesma trava, que aqui teria bloqueio muito mais amplo
- [ ] **Views de Expansão comparam funil por NOME, não por ID** — renomear
  SDR, Closer ou Prospecção Ativa no RD quebra Visão Macro/Performance/Perda
  e a classificação Inbound × Prospecção Ativa (allowlist de `vw_funil_vendas`,
  `vw_deal_origem_comercial`, camada SDR/Closer em `vw_deal_ciclo`). Trocar os
  literais por `id_funil` (ver entrada de 21/09)
- [ ] **`rd_funis_etapas` desatualizada = eventos sem nome** — `registrar_stage_history`
  resolve nome de etapa/funil por essa tabela; etapa ausente vira evento com
  `nome_etapa`/`id_funil` nulos, invisível pra todas as views. Funil ou etapa
  nova no RD = cadastrar a etapa nessa tabela **e** o nome cru em
  `etapa_canonica` (sem o 2º, o evento ganha nome mas não conta em etapa
  nenhuma). Em 15/10 só restam sem nome etapas de funis fora do dashboard:
  Beauty Connection
  (`6ab14ed684645500206bee30` a `…34`, 22) e Funil de teste (6). A Oportunidade
  do Odonto Legacy (`6a724afc6886670020b2cb83`) foi resolvida em 15/10
- [x] ~~`wf_5` usa janela fixa de 60 min, não o watermark~~ — RESOLVIDO (conferido
  em 15/10): o checkpoint de `sync_execucao` anda de `watermark_anterior` para
  `novo_watermark`, e na volta da queda de 07/10 (71 min parado) ele retomou
  exatamente de 13:40, processando os adiados nas rodadas seguintes
- [ ] **Metas não separam Inbound de Prospecção Ativa** — `DB_Metas_Performance` não tem a dimensão, então o card de Meta mostra a meta CHEIA nos dois lados do toggle. No toggle Prospecção Ativa isso vira meta inteira contra R$ 0 realizado. Decisão do Junior em 27/08 foi deixar assim por ora; separar quando o time lançar meta de prospecção
- [ ] **Metas hardcoded** em `src/constants/metasVendas.ts` — `DB_Metas_Performance` já tem o dado. Viva diverge: 1 no código, 0 no banco
- [ ] **Campanha de Metas sem guarda de resposta atrasada** — `useMetasClosers`,
  `useMetasSDRs`, `useMetaPorMarca`, `useRealizadoPorMarca`, `useCorridaPerformance`
  e `useHistoricoAtingimento` gravam o resultado depois do `await` sem conferir
  o mês ativo, o mesmo defeito corrigido em `useMetaResumo` em 15/10. Trocar de
  mês rápido no seletor pode deixar números de outro mês na tela até recarregar.
  `useSemanasCampanha` já tem a guarda
- [ ] **Escrita aberta pra chave anon** — `atributos_legado` e `atribuicao_manual`
  (overrides de SDR/Closer/origem) estão sem RLS e com INSERT/UPDATE/DELETE pra
  anon; `invocar_marca_put`, `invocar_aplicar_plano` e `invocar_auditoria_marca`
  (SECURITY DEFINER, ferramentas da auditoria de marca de 18/09) são executáveis
  por anon e chamam Edge Functions com a `service_role`. Nem o front nem o job do
  TI dependem disso (o job usa `service_role`). Junior deixou pra depois (15/10).
  `_backup_correcao_closer_20260807` também segue sem RLS
- [ ] **RPCs de previsão (`calcular_previsao_*`) podem derrubar o banco** — Monte
  Carlo em SQL, executáveis por anon, chamadas da rede do escritório (provável
  app antigo do Lovable; o dashboard não usa). Foram o maior consumo na queda de
  07/10 (ver entrada de 15/10). Opções: `statement_timeout` por função, revogar
  anon ou desligar o app
- [ ] **`wf_8` grava ~200 alertas falsos por dia em `sync_dlq`** ("15% dos deals
  divergentes", enquanto o espelho mede 0 a 5) e o `wf_6` não grava em
  `divergencias_sync` desde 18/09. Ninguém lê nenhum dos dois
- [ ] **Automação de No Show não disparou em 2 de 17 entradas** desde 02/10 (dois
  deals da Eletrovias, 08/10 e 12/10, seguem com a Jéssica). A RPC
  `sdr_historico_no_show` devolve a Sarah certinho, então a falha é no disparo do
  n8n — não dá pra ver daqui: o MCP do n8n desta máquina é a instância pessoal
  do Junior, não `n8n.wescale.com.br`
- [x] ~~Cadastro de pessoas (`nome_cargo_foto`) defasado~~ — RESOLVIDO em 15/10: Thaina Freitas
  cadastrada como Closer (Oral Unic, com ID do RD e e-mail — o bloco do MeetRox passa a
  mostrar "Thaina Freitas"); Alberto Faria (ex-gerente, saiu em out/26) como `Gestor` inativo;
  Vanessa Daniel confirmada como `SDR` puro pelo Junior. Segue aberto só: Paula Marinheiro
  sem reunião no MeetRox em outubro (processo, não cadastro)
- [x] ~~PR #242 (meta MQL → SQL fixa no código)~~ — RESOLVIDO em 15/10: a meta saiu do código
  e foi pra Configuração das Metas (etapa MQL); ver entrada de 15/10 (2)
- [ ] **`main` sem proteção** — a seção 6 diz que é protegida, mas a API do GitHub
  mostra `protected: false`; os 17 PRs de 05 a 14/10 entraram sem review
- [ ] **Anon key do Supabase de Marketing exposta** no histórico do git (repo é público) — rotacionar
- [ ] **~50 deals sem marca** no CRM, invisíveis no dashboard
- [ ] **`fonte_macro` em branco** em parte da base — melhorou de 100% (abr) para 35% (ago), mas é preenchimento na origem
- [x] ~~Linha do Tempo em branco até rodar o script das views~~ — RESOLVIDO em 16/09: views `vw_deal_timeline_eventos/_tarefas/_reunioes` aplicadas no Supabase de Expansão (migration `linha_do_tempo_views_bloco_a_e_b`). Junior optou por rodar os blocos A **e** B, então anotação de tarefa e resumo de reunião ficam legíveis por quem tiver a anon key — decisão consciente dele, registrada aqui porque amplia a pendência da anon key exposta
- [ ] **Aba Relatórios (11/11) só aparece pro Administrador** até alguém marcar `aba.relatorios` nos tipos de acesso (Usuários & Acessos › Tipos de acesso). Painel novo do Metabase não aparece sozinho: entra em `src/constants/relatoriosMetabase.ts`
- [ ] **Aba Linha do Tempo só aparece pro Administrador até rodar `docs/sql/2026-09-16-acesso-linha-do-tempo.sql`** no Supabase de Marketing — os demais papéis não têm a permissão `aba.linha-do-tempo`
- [ ] Dados de Expansão no Supabase ainda não usados: `DB_Metas_Conversao`, `DB_Valor_Franquia`, motor de cadências (`db_tarefas_sdr` e `DB_Reunioes_MeetRox` passaram a ser usados pela Linha do Tempo, 16/09; `DB_Reunioes_MeetRox` também pela Performance › Closer, 01/10)
- [ ] **Closers gravam reunião de venda sem tipo de call no MeetRox** — em set/26 foram 52 sem tipo contra 86 tipadas (Jéssica 35, Douglas 15), muitas com título de venda ("Devolutiva Comitê", "Alinhamento Contrato", "Finalização"). Ficam fora da contagem R1–R5 do bloco "Reuniões no MeetRox"; o próprio bloco lista elas. Correção é de processo (classificar a call no MeetRox), não de código
- [ ] **Closer novo some com o nome do MeetRox** em `vw_closer_reunioes` até ganhar uma linha no CTE `pessoa` da view (e-mail → nome do RD) ou e-mail em `nome_cargo_foto` — senão aparece como "Fulano Sobrenome Completo" e não casa com o filtro de Closer da barra
- [x] ~~`processar_deal_evento` sem tratamento pra perda duplicada no mesmo dia~~ — RESOLVIDO em 01/09 (entrada "Bug real de perda duplicada corrigido"); conferido em 15/10 que a função trata `unique_violation` do índice `ux_deal_eventos_perda_por_dia`
- [ ] **Páginas de Marketing ainda não responsivas** — Visão Geral, Saúde da Marca, Meta & OKRs e S&OP herdaram o menu em gaveta e a barra do topo compacta (14/09), mas as grades internas seguem com colunas fixas e quebram no celular. São do Gabriel; aplicar o mesmo padrão `rs-*` da seção 7 quando ele quiser
- [ ] **Chave `service_role` do Supabase de Expansão e token do RD circularam em texto plano** (JSONs de workflow do n8n, exportados pra debug em 25/08). `service_role` ignora RLS por completo — rotacionar as duas quando der

---

## 9. Histórico de mudanças

### 2026-12-18 (2) — Relatório Clara × bot: corte na data de entrada da Clara em produção, por marca

Datas oficiais do TI, enviadas pelo Junior: **Eletrovias 02/12, Inpot 04/12, Lisô Laser 04/12, B2Case 05/12,
Viva 15/12 e Oral Unic 15/12/2026** (00h de Brasília; bot até a véspera, Clara a partir do dia; sem transição).
Substituem o corte único de 14/12 (entrada anterior). A janela da decisão vai do corte de cada marca a 08/02
(veredito em 16/02), então entram também as versões da Clara anteriores à v5 (08/12 e 10/12). O termômetro do
Odonto Legacy ficou em 04/12. "Depois do corte" (leads fora do veredito) agora segue o corte da marca do lead.

Na Eletrovias, os leads da LP nova de 02 a 08/12 ficaram sem cadência (bug do Ingresso) e só foram abertos em 08/12:
a regra das 24 h tira esses da conta (21 leads "abertos mais de 24 h depois" em 18/12).

Conferido em 18/12 (SQL sobre `dash_vendas`/`dash_etapas` × página, 6/6 marcas iguais nos dois lados). Bot:
Eletrovias 866 / 14,2%, Inpot 218 / 15,6%, Lisô 150 / 2,7%, B2Case 205 / 7,3%, Viva 112 / 3,6%, Oral Unic 106 /
3,8%. Clara com 7 dias completos: Eletrovias 12 (4 SQL), Inpot 7 (0 SQL). SQL em 7 dias Clara 21,1% × bot 20,0%
no mix da Clara, faixa de −20,3 a +22,3 pontos (pouco dado; 1 de 4 semanas fechada, a 4ª fecha em 04/01).

### 2026-12-18 — Relatório Clara × bot: corte em 14/12 em todas as marcas, visível na tela

Pedido do Junior, enquanto o Maicon não manda as datas oficiais: **data de corte 14/12/2026 para as 6 marcas**
(antes do corte = lado do bot; a partir dele = lado da Clara; sem transição). Substitui as datas por marca tiradas
do Ingresso da Cadência e o início da Clara em 15/12 (entrada de 17/12 (2)); a janela da decisão passa a ser
14/12 a 08/02, veredito em 16/02. O termômetro do Odonto Legacy usa o mesmo corte. Lead antes do corte que já foi
atendido pela Clara (Eletrovias desde 02/12, Inpot e B2Case desde 04–05/12) fica fora dos dois lados.

A data de corte de cada marca aparece no topo da página (bloco "Data de corte", com a explicação e uma linha por
marca), no cabeçalho e na tabela por marca (coluna "Data de corte"). Quando as datas oficiais chegarem, mudam só os
cortes em `src/constants/claraCortes.ts` (`fimBot`/`inicioClara` podem ser diferentes; o meio vira transição).

Conferido em 18/12 (SQL sobre `dash_vendas`/`dash_etapas` × página, 6/6 marcas iguais): lado do bot com 7 dias
completos Eletrovias 889 / 14,3%, Inpot 218 / 15,6%, Lisô 150 / 2,7%, B2Case 207 / 7,2%, Viva 112 / 3,6%,
Oral Unic 106 / 3,8%. Clara: 30 leads desde 14/12, nenhum com 7 dias ainda.

### 2026-12-17 (2) — Relatório Clara × bot na aba Relatórios

Pedido do Junior: decidir se a Clara (IA que abre a conversa no WhatsApp, no lugar do bot) fica.
Desenho e decisões em `docs/superpowers/specs/2026-12-17-relatorio-clara-vs-bot-design.md` (plano em
`docs/superpowers/plans/2026-12-17-relatorio-clara-vs-bot.md`). Página `/relatorios/clara` (guia própria,
mesma permissão de `/relatorios`), cartão "Clara × bot" na aba Relatórios.

**Decisões do Junior:** a Clara só fica se for **claramente melhor**; decisão **uma só para as 6 marcas**
(Eletrovias, Inpot, Lisô Laser, B2Case, Viva, Oral Unic); só conta a Clara da **versão de 15/12** (v5); veredito
em **data marcada, 16/02/2027**, com os MQL da Clara de 15/12 a 08/02. Antes disso a tela diz "parcial".

**Regras (chamadas minhas, escritas em "Como ler"):** lead novo = Inbound, ciclo 1, sem outro negócio com o mesmo
e-mail ou telefone nos 365 dias antes, sem duplicado/teste. Lado do bot: MQL dos 90 dias antes do fim do bot na
marca (Eletrovias desde a 1ª LIVE, 04/11), conversa aberta pelo bot. Quem abriu vem de `cadencia.disparos`
(abertura da Clara = disparo "pulado" com motivo da Clara). **Abertura só conta em até 24 h da criação do
negócio:** em set/26 metade das aberturas do bot saiu 5 a 20 dias depois (cadência entrando no ar) e esses leads
quase nunca agendavam; de out em diante 98% saem em até 24 h, mediana de 2 min. Régua principal: SQL (funil do
Closer, com autoagendamento) em até 7 dias; trava: reunião realizada em até 21 dias. Diferença ajustada por marca
× canal (formulário da Meta, anúncio, Google, outros), faixa de 90% unilateral inflada pela oscilação semanal do
bot; nenhuma palavra antes de 4 semanas da Clara fechadas (a 4ª fecha em 18/01). Termômetro: Odonto Legacy (sem
Clara). Conferência: Eletrovias só formulário da Meta (a LP nova entrou junto com a Clara).

**Banco:** view `vw_clara_lead` + RPC `clara_leads_json()` (~0,65 s; paginar recalcularia a view a cada página).
As tarefas da Clara em `db_tarefas_sdr` vêm com `updated_at_rd` nulo: o filtro usa `prazo`.

**Conferido em 17/12** (SQL sobre `dash_vendas`/`dash_etapas` × página, 6/6 marcas iguais): lado do bot com
7 dias completos Eletrovias 869 / 14,2%, Inpot 218 / 15,6%, Lisô 150 / 2,7%, B2Case 205 / 7,3%, Viva 105 /
3,8%, Oral Unic 99 / 4,0%. Clara: 21 leads desde 15/12, nenhum com 7 dias ainda. Visto renderizado com dado real
numa rota sem login só na cópia de build (removida), em 1440×900 e 375×812.

**Pendente:** as datas de fim do bot por marca saíram do fluxo "Ingresso na Cadência"; quando o Maicon (TI)
mandar as oficiais, trocar só `fimBot` em `src/constants/claraCortes.ts`.

### 2026-12-15 (4) — Paula Marinheiro compete na Campanha de Metas sem mexer nas metas (V3 de dezembro)

Pedido do Junior, depois de falar com a Paula: as metas **não mudam** (Inpot segue 2 vendas, SDRs iguais); a
Paula só entra na Campanha de Metas e no Modo TV para competir com o time, com meta de 2 vendas.
Tentativa anterior (V2, id 29: Inpot 2 → 4 vendas, Xayane 18 → 35 SQL) foi **descartada** logo em seguida; fica
guardada, inativa. Publicada e ativada a **V3** (`meta_versao` id 30, "Meta de dezembro + Paula na competição"):
tudo igual à V1 (id 28; conferido linha a linha, e 66/66 itens da distribuição semanal) mais **uma linha extra em
`linhas_espelho` / `DB_Metas_Performance`**: Paula Marinheiro, Closer, marca **`Geral`**, 2 vendas, R$ 149.800,
4 Oportunidades. A marca `Geral` já é ignorada pelas telas de Performance, Visão Macro, Metas por Marca e
conversões (`MARCAS_EXCLUIR`), e a linha não está em `meta_marca`/`meta_pessoa`, então a distribuição de leads
e a Configuração das Metas não a enxergam. **Código** (`useMetasClosers.ts`, `CampanhaMetas.tsx`,
`CampanhaMetasTv.tsx`): closer cujas metas do mês estão todas na marca `Geral` ganha `foraDaMetaDoTime`
(`soCompete`); ele aparece no ranking, nos cards e na TV com a meta dele, mas a **meta do time (R$ / un) não o
soma** (`metaDoTime`). O realizado dele soma normalmente (são vendas reais). **Atenção:** a linha da Paula só
existe na V3; ao publicar uma versão nova pela Configuração das Metas ela some (o editor não conhece a marca
`Geral`) e tem que ser recolocada. Para tirar a Paula da competição: reativar a V1 (`ativar_meta_versao(28, ...)`).

### 2026-12-15 — Paula Marinheiro volta a Closer no cadastro

Pedido do Junior: a Paula segue gerente, mas está tocando negociações e precisa aparecer no dashboard e
na competição. `nome_cargo_foto` id 19: `Gestor` → `Closer` (rollback da mudança de 04/11), ainda ativa.
`mv_deal_ciclo_enriquecido` refeita e `dash_sincronizar(true)` rodado. Ela tem 20 ciclos como Closer
(7 abertos, 1 venda em dez/26). Volta às opções de Closer da Configuração das Metas e à reunião sem tipo
do bloco do MeetRox. A competição lista quem tem linha em `DB_Metas_Performance` no mês: a meta dela entrou na V3
(ver entrada seguinte).

### 2026-12-15 (3) — Aba Repasse mostra o histórico da unidade e a linha do tempo do negócio

Pedido do Junior. Nome da unidade (sub-aba Unidades) abre a gaveta "Histórico" com tudo que mudou na
empresa desde 15/12; nome do negócio (sub-aba Negociações e pop-up da matriz) abre a "Linha do tempo"
com os eventos de `deal_eventos` (etapas, perdas com motivo e anotação, retomadas, trocas de
responsável, funil e unidade). Duas views novas (`docs/sql/2026-12-15-repasse-historico-tela.sql`),
lidas pela mesma Edge Function, com a mesma checagem de login e permissão. Verificado com dado real:
o negócio de Porto Belo mostra as duas perdas (26/10 e 10/12), a retomada e as trocas entre Paula e
Sandra; a primeira gravação real do histórico foram 3 empresas de teste criadas no RD às 15h52.

### 2026-12-15 (2) — Repasse com histórico de tudo; funil Repasse fora da base de eventos de Vendas

Pedido do Junior: o mesmo nível de detalhe de Vendas para negócios e empresas. Negócios já tinham
(estão em `deal_eventos` como qualquer negócio do RD); faltava o nome de etapa em 245 eventos
antigos do funil Repasse (preenchido pelo id, como no Scale Partner em 21/09). Empresas: tabela
`repasse_unidade_mudanca`, com toda mudança de campo vista pela sincronização, e
`repasse_unidade_negocio_mudanca` para o vínculo negócio → empresa.

**Efeito colateral achado e corrigido no mesmo dia:** com o nome preenchido (e para todo evento
novo desde o cadastro das etapas no PR #388), os eventos do funil Repasse ganharam `etapa_canonica`
e entraram em `vw_funil_etapas_v2` (+236 linhas, 215 como Novo MQL). Nenhuma tela de Vendas mudava
(todas cruzam com `vw_funil_vendas`, e nenhum negócio de Vendas tem evento no funil Repasse), mas o
S&OP e as fontes por marca leem a view direto. A view passou a excluir o funil Repasse: 32.775
linhas, igual a antes; `vw_funil_vendas` com o mesmo md5 (11.307 linhas).

### 2026-12-15 — Aba Repasse: unidades em repasse e os interessados nelas

Pedido do Junior (vindo da sessão do Processo de Repasse): levar o repasse de unidades para o
dashboard, numa aba nova no nível de Vendas. Decisões dele no brainstorming: só administradores por
enquanto (ele ajusta em Usuários & Acessos); o Status vem do campo "Status" da Empresa (não mais o
Segmento); só entram empresas com "Repasse OU" no nome; duas visões (Unidades e Negociações);
leitura só por uma Edge Function que confere login e permissão; empresas repetidas aparecem e são
marcadas "Repetida". Regras na seção 3 ("Repasse de unidades").

**Banco** (`docs/sql/2026-12-15-repasse-unidades.sql`, migrations `repasse_unidades` e
`repasse_unidades_revisao`): 4 tabelas `repasse_unidade*`, 2 funções de gravação, 2 views (só
service_role), as 11 etapas do funil Repasse em `rd_funis_etapas` (111 → 122 linhas; eram os ~220
eventos sem nome da pendência de 15/10) e o pg_cron. `vw_funil_vendas` igual antes/depois (11.303
linhas, mesmo md5), `v_cadencia_etapas_ativas` também (52).

**Primeira carga (15/12):** 48 empresas "Repasse…" (36 OU, 5 LISO, 4 INPOT e 3 de teste da outra
sessão), 218 negócios ligados. A aba mostra 34 unidades OU: Status vazio em todas no RD, Data de
entrada vazia em todas (vale a criação da empresa, marcada "estimada"). Negociações: 211 abertas
(Petrolina 116, São Bernardo 94, Jacarepaguá 1), 1 ganha, 6 perdidas. Cadastro a conferir pegou as
repetidas (Ribeirão/Riberão Preto; Santa/Santana de Parnaíba ×3) e 3 sem UF no nome.

**Revisão independente** do branch: sem Critical; 4 Important corrigidos (nome fora do padrão
sumia; prejuízo mensal virava "—"; a data da mudança de Status podia herdar um `updated_at` antigo
do RD; pessoa limitada a marcas conseguia ler chamando a função direto). Minors ficaram anotados no PR.

Verificado: build + 1.457 testes (+39) + oxlint; vista renderizada com dado real e login de
administrador (desktop e 375 px), pop-up da matriz conferido (Petrolina · Novos Leads = 110).


### 2026-12-11 (3) — 4 agendamentos da Cassiana creditados a ela; correção manual por ciclo

Pedido do Junior: a Cassiana resgatou Carlos Japiassu e Mariana Lima | Salvador/BA em 10/12 e o
dash creditava os dois à Xayane. Dois motivos, provados pelos webhooks do RD guardados no
oralunic_dw (`bronze.rdcrm_webhook_journal`), pelas tarefas e pelas anotações no RD:

- **Posse de minutos.** Carlos (`6b0795e1adde44001d3d92ce`): a Cassiana assumiu da Xayane às
  11:53:23, agendou às 11:56 e a automação passou pra Jéssica às 11:57:21. O espelho lê de 5 a
  15 min e só viu Xayane → Jéssica; o `handoff` deu Xayane. Conferindo os 66 agendamentos de
  dezembro com o dono no RD na hora de agendar, mais 2 dela: Donizete - Santo André SP
  (`6b130881d1f7e6001efc0e0c`, 04/12) e Gilberto Suguino - São Vicente SP
  (`6b19adb0ae1d0f001dac0388`, 09/12), criados por ela e levados ao Closer em 3 a 6 min. A posse
  virou Jéssica "desde sempre" e o SDR ficava vazio.
- **Legado em ciclo novo.** Mariana (`6a40272af9635c00018cdac6`, ciclo 2): no RD o dono ficou
  Rômulo do começo ao fim (a troca que a Cassiana diz ter feito não foi gravada; o "Closer
  responsável" também é Rômulo). A Xayane vinha do `atribuicao_legado` de 06/08 (ciclo de
  julho), que `vw_deal_eventos_ciclo` aplica a todo evento de SDR do negócio, até ao de 10/12.

**Banco** (`docs/sql/2026-12-11-override-sdr-por-ciclo.sql`): tabela nova
`atribuicao_manual_ciclo` (RLS ligado, sem policy) e `vw_deal_ciclo` com ela na frente de
`atribuicao_manual` (regra na seção 4). `atribuicao_manual` não servia: vale para todos os
ciclos e teria passado o SQL, o Diagnóstico e o SAL de julho da Mariana pra Cassiana. Com a
tabela vazia, `vw_deal_ciclo` deu o mesmo md5 linha a linha (13.520 ciclos). Depois dos 4
registros, em `vw_funil_vendas` (11.233 linhas) só esses 4 ciclos mudaram, e só o SDR; o ciclo
de julho da Mariana segue Xayane. Backup em `_backup_viewdefs`
(`vw_deal_ciclo_pre_override_ciclo_20261211`). O DW do TI não copia a tabela nova.

Efeito em dez/26: Cassiana +4 SQL e +2 Diagnóstico (Donizete e Gilberto), Xayane −2 SQL. Se o
Carlos der No Show, a automação devolve pra Cassiana (`sdr_historico_no_show` lê o `nome_sdr`
do ciclo atual).

**Ficou com a operação:** a Mariana segue no nome do Rômulo no RD (dono e "Closer
responsável"). A Cassiana foi avisada para trocar pro Closer da reunião.

### 2026-12-10 (2) — Paulo Gervásio: perda de 02/12 inativada, vale só a de 10/12

Pedido do Junior: a Xay perdeu o negócio por engano em 02/12 ("Praça sem
viabilidade") e o reabriu no mesmo dia. Deve contar só a perda de 10/12
("Pediu exclusão (LGPD)"). Inativados com `inativar_eventos` (nada apagado) os
3 eventos da ida e volta: 165777 (perda de 02/12), 165930 (eco da retomada em
Tentando Contato) e 165931 (`deal_retomado`). O negócio volta a ter 1 ciclo só:
MQL em 01/12, perdido em 10/12 por LGPD. Conferido em `vw_funil_vendas` e em
`dash_vendas` (ciclo 2 virou lápide). Desfaz com
`reativar_eventos(array[165777,165930,165931], '<quem>')`.

### 2026-12-10 — Safra: perda de negócio reaberto volta a contar

Pedido do Junior, a partir do Paulo Gervásio de Azevedo (Inpot,
`6b0f19cad7426f001dfd3b4a`): perdido em 02/12 ("Praça sem viabilidade"),
reaberto pela Xay no mesmo dia e perdido de novo em 10/12 ("Pediu exclusão
(LGPD)"). Como a 2ª perda foi em outro dia, é ciclo 2 (regra mantida). Com
"Deals criados no período" desligado apareciam as duas perdas; ligado, só a 1ª.

**Causa:** na safra, a perda entra pelo `data_novo_mql` da linha, e o ciclo
reaberto que não passa de novo por Novo MQL não tem MQL próprio, então nunca
entrava em período nenhum.

**Fix** (`rowsInLoss`, `metrics.ts`): na safra, ciclo 2+ sem MQL herda o MQL
mais antigo do mesmo negócio entre as linhas do recorte, a mesma regra do
`mqlEfetivo` dos cards de leadtime. Ciclo com MQL próprio usa o dele; ciclo 1
sem MQL continua fora. Vale na Análise de Perda e nos cards de tempo de ciclo
(Visão Macro e Performance). Com a data da etapa (botão desligado) nada muda.
Venda e etapas na safra seguem pelo MQL da própria linha (fora do pedido).

Efeito (Inbound, perdas na safra): set/26 1.334 → 1.352, out/26 1.278 → 1.296,
nov/26 868 → 875, dez/26 (até 10/12) 50 → 51. O Paulo conta 2 perdas em dezembro.

### 2026-12-09 — Pop-ups de deal: coluna "Etapa atual" ao lado do Funil

Pedido do Junior. O pop-up de deals do funil (`StageDealsPanel`: clique numa etapa da
Visão Macro e da Performance, cards e metas da Performance) mostrava o funil em que o
negócio está hoje e ganhou a etapa em que ele está hoje, com o nome do RD. `nome_funil`
vem do `deal_snapshot` em todo ciclo, mas `etapa_funil` só é a etapa atual na linha do
ciclo em vigor: em ciclo antigo (negócio perdido e retomado) é a etapa daquele ciclo (102
de 162 linhas de ciclo antigo diferem do RD em 09/12). Por isso a coluna lê a linha
`eh_ciclo_atual` do mesmo negócio na base ao vivo (`mapaEtapaAtual`/`etapaAtualDoDeal` em
`src/lib/etapaAtual.ts`, testado; hook `useEtapaAtualPorDeal`), sem consulta nova nem
mudança de banco. Os outros pop-ups (Receita/Fechamentos, Repetidos, Reuniões, Perda,
extrato da Corrida) não mostram funil e ficaram como estavam.

### 2026-12-08 — Agendamento direto: campos da R1 ligados

Gabriel criou no RD Marketing 5 campos de texto (Data e hora da R1, Status da R1, Link da R1, ID do
agendamento, Closer responsável) e no RD CRM 3 de texto (Data e hora da R1 `6b180649…8f48`, Link da R1
`6b1806c5…0f49`, ID do agendamento `6b1806c3…9034`). A regra da página ganhou a v2 (id 72) com os nomes
`cf_` (só o agendamento mudou, conferido) e a `distribuir-lead` passou a gravar os 3 de texto no PUT da
R1 (Data e hora em "dd/mm/aaaa hh:mm", Brasília; no "só anota", data, hora, status, link e ID do
agendamento novo). Na tela de combinação de campos do RD (conexão com o RD Marketing), Junior pediu e
foram ligados Data e hora, Link e ID (82 combinações); Status e Closer não combinam (texto no
Marketing, seleção no CRM), e não precisam: quem grava é a distribuição. Falta o 1º agendamento real
(teste do Gabriel) para conferir o fluxo da página.

### 2026-12-07 (3) — Retroativo da "Origem do Agendamento" no RD

Parte do agendamento direto (spec, seção 4.6). Antes de o campo virar obrigatório, ele foi preenchido no
RD em todos os negócios das etapas de agendamento em diante (plano `_origem_agendamento_20261207`, com o
valor que o dashboard já mostrava: SDR manual, Closer direto ou Não identificado), junto com os
obrigatórios vazios da etapa (Fonte Macro, Tipo de R1, Cidade/Estado, Closer), pela Edge Function
`preencher-campos-rd`.

Rodou na noite de 07/12, das 22h às 23h57 (horário pedido pelo Junior): pg_cron
`retro_origem_agendamento_20261207` chamando `retro_origem_proximo_lote()`, que só roda das 22h às 5h de
Brasília, desliga o disjuntor com motivo próprio, manda 1 lote de 40 por vez e, ao terminar, religa o
disjuntor e se desagenda. 39 lotes: 1.532 aplicados (1 deles no teste da tarde), 0 recusas (o No Show
também aceitou), 0 motivos de perda alterados, 12 só no banco. Disjuntor religado às 23h57, sem escrita
de automação (`rd_escrita_propria`, `automacao_rate_guard`) nem troca de dono nos negócios do lote. O
sync gravou 58 `mudanca_origem_agendamento` e 26 `mudanca_fonte_macro`.

Conferido às 00h14 de 08/12: o espelho tem os 1.532 com o valor do plano; nos 1.260 ciclos atuais desses
negócios o dashboard mostra exatamente o valor do plano; a Fonte dos 45 preenchidos segue "Sem
Classificação". O md5 dos ciclos de antes de dezembro mudou (`24ecb2dd…` → `42e4de5f…`; mesmas 10.969
linhas; SDR manual 1.206 → 1.207) por trabalho do time depois da medição, não pelo retroativo: o negócio
`6b072d88157a0c001f08e01c` (Eletrovias, criado em novembro) foi agendado em 07/12 às 19h16 com "SDR
manual". Só 2 negócios antigos tiveram movimento real nesse intervalo.

**Não apagar `_origem_agendamento_20261207`:** `vw_funil_vendas` lê `fonte_preenchida` dela. Próximos
passos do Junior na seção 8.

### 2026-12-07 (2) — Distribuição: agendamento direto pela página da VSL do Odonto Legacy

Pedido do Junior (desenho em `docs/superpowers/specs/2026-12-07-agenda-direta-odonto-legacy-design.md`):
quem agenda a R1 pela página da VSL (`legacy.oralunic.com.br/odonto-legacy/agendamento`) vira negócio
na Reunião Agendada SQL do SDR, com a Sarah, para ela confirmar. Regras na seção 3 ("Agendamento
direto pela página").

**Banco** (`docs/sql/2026-12-07-distribuicao-agenda-direta.sql`, migrations
`distribuicao_agenda_direta` e `distribuicao_agenda_direta_reabrir`): `distribuicao_regra` +
`agendamento` e `time_da_marca` (a trava de imutabilidade passou a cobrir também
`reconversao_mesmo_sdr`); `distribuicao_publicar_regra` copia as duas da versão anterior quando não
vêm; `distribuicao_deals_abertos` + `id_etapa`, `id_funil`, `origem_agendamento`; funções puras
`distribuicao_agendamento_caso`, `distribuicao_ja_agendou`, `distribuicao_agendamento_pronto` (21
testes só de leitura); `distribuicao_processar` trocado por 5 trechos conferidos (o resto igual);
`distribuicao_fechar` (mover/anotar = `atribuido`) e `distribuicao_reabrir` (refaz falha de etapa).
Backups em `_backup_viewdefs` (`*_pre_agenda_direta_20261207`). Cadência 49 deixa de fora negócio
com a fonte "Autoagendamento (página)" (`source_id not_equals`, condição 240,
`docs/sql/2026-12-07-cadencia-49-autoagendamento.sql`).

**Edge Function** `distribuir-lead` v14 (`agendaDireta.ts`, `agendamento.ts`, `rd.ts`): criar, mover
e anotar; o PUT da etapa leva `deal_stage_id` na raiz do corpo e um GET confere a etapa. **Tela:** o
Reprocessar da aba Distribuição de Leads também aparece para negócio que não mudou de etapa.

**Teste de ponta a ponta** (regra de teste 66, marca Teste no funil SDR real, dona Xayane): criar
com data, criar sem data, mover (do funil de teste para a SQL do SDR, dono e Cidade mantidos) e
formulário depois do agendamento (duplicado + anotação) e novo agendamento de quem já estava na SQL
(só anota: data e status novos, 1 ligação) saíram como o esperado no RD: etapa, fonte, campos,
anotação e tarefas (ligação no expediente, WhatsApp na véspera às 18h e 2 h antes). A SQL do SDR
aceita a mudança pela API (sem questionário). Sem COF/e-mail D0. No "só anota", os lembretes de
WhatsApp da data antiga continuam abertos (a SDR ajusta). Regra de teste desligada (id 68); os
negócios "TESTE agenda direta E2E A/B/C (apagar)" (`6b171815c07ddf001d873d96`,
`6b17181515470f001d3f97ed`, `6b171816c07ddf001d873db1`) ficam para apagar no RD.

**Revisão final** (revisor novo): a função passou a conferir no RD antes de mover ou anotar (v15;
`funil_esperado` na SQL), testado de verdade com a regra de teste. Ficaram de fora, por serem raros:
formulário e página do mesmo lead com segundos de diferença (pode criar 2º negócio) e o corte do
crédito decidido pelo valor atual do campo (se alguém trocar a Origem de um negócio da página, o
ciclo volta a creditar o SDR; o time não deve trocar a Origem de negócio da página). Seção 8.

**No ar:** regra 67 `Odonto Legacy · agenda direta` (ativa; time da marca `Odonto Scale`, Sarah
100%; campanha e responsável padrão da regra 64). Os nomes `cf_` da página (data, status, link, ID e
Closer da R1) entram numa versão nova da regra quando chegar a 1ª conversão real; até lá o negócio
nasce sem data e com alerta no Teams.

### 2026-12-07 — Origem do agendamento: autoagendamento não credita o SDR

Pedido do Junior, junto com a criação de negócio pela página de agendamento da VSL do
Odonto Legacy (`agendadiretalegacy_multistep`; desenho em
`docs/superpowers/specs/2026-12-07-agenda-direta-odonto-legacy-design.md`). Regras na
seção 4 ("Autoagendamento") e o filtro na seção 5.

**Banco** (`docs/sql/2026-12-07-origem-agendamento.sql`): `event_fields_config` passa a
registrar "Origem do Agendamento"; view nova `vw_ciclo_autoagendamento`;
`vw_funil_vendas` + `origem_agendamento`, `sdr_sem_credito_desde` (e
`data_agendamento_reuniao_sql` na entrada da SQL do SDR nesses ciclos);
`vw_funil_etapas_v2` + `credita_sdr`, `sql_conta`; `dash_colunas` com as 4 colunas, na
mesma transação do `dash_sincronizar(true)`. Backups em `_backup_viewdefs`
(`*_pre_origem_agendamento_20261207`). Conferido: ciclos antes de dezembro com md5 de
SDR/agendamento idêntico ao de antes; `vw_funil_etapas_v2` igual linha a linha à
definição antiga; só 1 linha mudou (o autoagendamento da Oral Unic de 05/12, SQL na
entrada da SQL do SDR). Custo: +130 ms em `vw_funil_vendas` e +150 ms em
`vw_funil_etapas_v2`, só no `dash_sincronizar`.

**Front:** `src/lib/creditoSdr.ts` (`sdrCreditado`, `eventoCreditaSdr`); `buildSdrRows`,
Corrida (`separarRrs`, `agregarRealizadoSdr` em `corridaDados.ts`), "Perda por
responsável", pop-up de etapa (gráfico e filtro "Por SDR"), Atual/Aging e o recorte com
filtro de SDR (`recortarCreditoSdr` nas 4 páginas). Filtro "Origem do agendamento" na
barra (`origemAgendamentoDe`, `funilFilterOptions`).

### 2026-11-24 (4) — Reuniões no MeetRox: LIVE conta como R1

Pedido do Junior. O bloco "Reuniões no MeetRox" (Performance › Closer) conta
gravações pelo tipo de call, e 7 das 8 LIVEs de novembro foram gravadas sem tipo:
caíam em "Sem tipo", fora do total, e a Jéssica aparecia com 21 R1 (abaixo do
Douglas) tendo conduzido as 8 sessões. Agora a gravação que é sessão de LIVE em
`vw_reuniao_live` (reconhecida pela regra da R1, nunca pelo título) conta como R1,
marcada "LIVE": no card R1 ("· N de LIVE"), na célula R1 da tabela e no pop-up.
Em "Deals únicos" a LIVE nunca é juntada com outra gravação do mesmo negócio.
Feito no cliente (`marcarLives`, `reunioesCloser.ts`, testado), sem mexer em
`vw_closer_reunioes`: `vw_reuniao_live` depende dela. A "Cancelado: LIVE" de 17/11
segue sem tipo (não é sessão). Novembro até 24/11, Consolidado: R1 56 → 63
(8 de LIVE), Jéssica 21 → 28, sem tipo 56 → 49, total 84 → 91.

Verificado: build + 1.309 testes (3 novos) + oxlint, e visto com dado real numa
cópia com rota sem login (removida).

### 2026-11-24 (3) — Pop-up de Reuniões com gráficos; gravação do MeetRox em todo pop-up de deal

Pedido do Junior, olhando o pop-up de Reuniões em produção.

**Gráficos no topo do pop-up de Reuniões:** rosca Individual × LIVE (quantidade e
%; LIVE estimada conta como LIVE), Por Marca, Por Closer e Por SDR. A unidade é a
reunião: uma LIVE conta 1, e 1 para cada marca ou SDR que tem negócio nela (as
barras de marca e SDR podem somar mais que o total, igual à coluna REUNIÕES da
tabela de SDR). Clicar filtra a lista, estilo Excel, como nos outros pop-ups; a
seção "Diagnósticos de LIVE que não contam aqui" some com filtro. Regras em
`reunioesGraficos.ts` (testado).

**Coluna "Gravações" em todo pop-up de deal** (etapa do funil, cards da
Performance, Receita/Fechamentos/Vendas por fonte, Repetidos, Reuniões e extrato
da Corrida), menos a Análise de Perda, como pedido: um botão por gravação ("R1",
"R2", "LIVE", "Gravação" sem tipo), da mais antiga para a mais nova, que abre o
MeetRox. View nova `vw_deal_gravacoes` (seção 3): só reunião de venda (o conjunto
de `vw_closer_reunioes`), ligada ao negócio pelo vínculo do MeetRox ou pelo e-mail
nos convidados. ~1,4 mil linhas, 0,26 s; o pop-up só busca quando abre. Em
novembro, 50 das 62 R1 individuais do Consolidado têm a gravação; as outras 12 não
têm gravação ligada (nem vínculo do MeetRox, nem o e-mail do lead nos convidados).

**R1 de negócio LIVE** (`vw_reuniao_live`): vale primeiro a gravação em grupo
(convidados de 2+ negócios), e só sem ela a primeira gravação. Rodrigo Cordova
teve R1 individual com o Douglas em 16/11 (sem Diagnóstico), foi para a LIVE de
24/11 e virou Diagnóstico depois dela; a R1 do Douglas aparecia como LIVE. Só esse
negócio mudou. No mesmo dia o Junior corrigiu no RD o negócio da Odonto Legacy
marcado LIVE por engano (`6afdea548c44a80022673efc`). Novembro até 24/11: 72
reuniões, 10 de LIVE (eram 73 e 12). Sobram 2 LIVEs estimadas (negócio LIVE sem
gravação): 18/11 (3 negócios, provável LIVE de 17/11 gravada como "Cancelado: LIVE:
ELETROVIAS", que o MeetRox ligou a só 1 deles) e 23/11 (2, provável LIVE de 19/11
à noite com o Diagnóstico movido depois do feriado). Estimar pela última LIVE
gravada do mesmo Closer ficou para decisão do Junior.

Junto: chave repetida ("Marca" duas vezes com o repasse) no cabeçalho do pop-up
de Receita. Verificado: build + 1.306 testes (11 novos) + oxlint, e visto com dado
real numa cópia com rota sem login (removida).

### 2026-11-24 (2) — Reuniões (sessões) ao lado do Diagnóstico: LIVE conta 1

Pedido do Junior: com a R1 em grupo da Eletrovias (LIVE), 1 reunião gera vários
Diagnósticos, e o Brunno olhava as reuniões pelo Diagnóstico. O Diagnóstico ficou
igual; ao lado dele entrou "em N reuniões · M de LIVE" (degrau Diagnóstico do funil da
Visão Macro, modo Performance; rodapé dos dois cards de Diagnóstico da Performance;
coluna REUNIÕES nas tabelas de SDR e Closer), com pop-up das LIVEs (convidados,
Diagnósticos, % comparecimento, negócios), dos Diagnósticos de LIVE que contam em outro
período ou para outro Closer, e das R1 individuais. Design e decisões em
`docs/superpowers/specs/2026-11-24-reunioes-live-design.md`.

**Como cruza:** view nova `vw_reuniao_live` (seção 3), pelo e-mail do negócio
(`deal_contatos`) nos convidados da gravação (`DB_Reunioes_MeetRox.attendees`). O
título da gravação não decide: só conta gravação que foi a R1 de um negócio marcado
LIVE, então treinamento, live de marketing ou LIVE de R2 não entram. Testado sem olhar
o título: achou exatamente as 8 "LIVE: ELETROVIAS" de novembro. ~0,12 s, com as
gravações materializadas (sem isso o Postgres refazia `vw_closer_reunioes` por
Diagnóstico, 0,43 s, e cresceria até o limite de 3 s do anon). Se a view estourar,
a linha some sem aviso (`pronto` falso): medir de novo se a tela parar de mostrar.

**Novembro/26 (até 24/11, Inbound, Consolidado):** 106 Diagnósticos em 72 reuniões, 11
de LIVE (8 gravadas + 3 estimadas). Com "Tipo de R1 = Live": 45 Diagnósticos em 11
reuniões. Closer Jéssica 65 em 35; Douglas 26 em 23 (3 Diagnósticos dele vieram de LIVE
da Jéssica). 6 negócios LIVE sem gravação: 5 Eletrovias (leads que entraram por link,
sem convite por e-mail; há uma gravação de 18/11 sem título nem convidados) e 1 Odonto
Legacy marcado LIVE por engano.

Verificado: build + 1.295 testes (18 novos), conferência da view no banco e visto
renderizado com dado real (rota de prévia sem login só numa cópia, removida).

### 2026-11-24 — Gráficos Por Marca e Por pessoa em todos os pop-ups de deals

Pedido do Junior: todo pop-up de deals tem que ter os dois gráficos do topo
(marca e pessoa), como o pop-up da etapa do funil. Faltavam em três:
**Análise de Perda** (`PerdaDealsDrawer`, pessoa = "Por Responsável", quem
estava com o negócio na etapa em que ele foi perdido, a mesma coluna da
tabela), **Receita/Fechamentos/Vendas por fonte** (`SimpleDealsDrawer`, "Por
Closer") e **Repetidos** (`RepeatedDealsDrawer`, dono da etapa repetida: "Por
SDR" ou "Por Closer", "Por Responsável" quando o pop-up mistura etapas; o "Por
Etapa" continua ao lado).

Mesmo comportamento do `StageDealsPanel`: clicar numa barra filtra a tabela
(clicar de novo tira, "Limpar filtro" zera), cada gráfico segue o filtro do
outro, e quem saiu do time vira a barra "Ex-integrantes". A linha Total soma só
o que está filtrado; o cabeçalho segue com o total do recorte. Reabrir o pop-up
com outra lista zera o filtro. Código compartilhado:
`useGraficosMarcaPessoa.ts` (filtro puro testado + hook) e
`GraficosMarcaPessoa.tsx`. Fora do escopo: pop-up de reuniões do MeetRox
(lista reuniões, não deals) e o extrato da Corrida.

Verificado: build + 1.277 testes (4 novos) e visto renderizado com dado
sintético numa página temporária (removida antes do commit).

### 2026-11-23 (2) — Acessos: pessoas por tipo, ação "Bloquear leads" e "Visualizador"

Pedido do Junior depois de validar o Bloqueio de Leads em produção.

- **Ação "Bloquear leads"** (`acao.bloqueio-leads-editar`): a aba `aba.bloqueio-leads` passa a ser
  só ver (lista e histórico); bloquear, mudar marcas e desbloquear exige a ação, na tela e na Edge
  Function `gravar-bloqueio-lead` (v3). Administrador segue com tudo (acesso total).
- **Tipos de acesso › Pessoas**: botão em cada tipo abre quem tem o tipo (situação, marcas, último
  acesso) com a troca de tipo ali mesmo (mesma regra da aba Usuários, função `trocarPapel`).
- **"Acesso total (legado)" → "Visualizador"**: é tipo padrão (`sistema`) e o gatilho
  `acesso_papeis_protege` não deixa renomear, nem pela tela. SQL para o SQL Editor do Marketing em
  `docs/sql/2026-11-23-acesso-visualizador.sql` (desliga o gatilho só durante o UPDATE e confere que
  o tipo não tem ação). Em 23/11 o tipo tinha 11 telas, nenhuma ação e 33 pessoas (alguém tirou as
  ações às 11h25 do mesmo dia). Rodado pelo Junior no mesmo dia. A descrição entrou com os acentos
  quebrados porque o `pbcopy` sem locale UTF-8 converteu o texto; corrigida no SQL seguinte, que
  escreve os acentos como `E'\u00f3'` (script só ASCII).
- **"Validação Dashboard - Somente leitura"**: tipo criado em 17/09/2026 19h35 (Brasília) junto com a
  conta `validacao.dashboard@wescale.com.br` (conta 1 s depois, vínculo 2 s depois), sem
  `convidado_por`, ou seja, por script com a chave de serviço, não pelo convite da tela. 11 telas e
  nenhuma ação ("conferência dos indicadores"); último acesso 27/09/2026. Nada no repositório registra
  quem criou; `acesso_papeis` não guarda autor. **Excluídos** a pedido do Junior no mesmo dia (a conta
  em `auth.users`, com acesso e sessões, e o tipo): `docs/sql/2026-11-23-acesso-remove-validacao.sql`,
  rodado por ele no SQL Editor; conferência deu 0 conta e 0 tipo. Se algum robô de QA do Gabriel usava
  essa conta, ele para de entrar.

### 2026-11-23 — Bloqueio de Leads: e-mail por marca que não vira negociação

Pedido do Junior a partir da Xay (SDR): um lead sem perfil (3 negócios na Inpot desde abril,
todos perdidos por "Fora do perfil (ICP)") segue se cadastrando na LP e cada conversão vira negócio
novo. O suporte do RD sugeriu filtrar a automação do RD Marketing por segmentação, mas desde 19/10
quem cria o negócio é a nossa distribuição, alimentada por webhook sem filtro: o bloqueio tinha
que morar aqui. Medido: dos 2.019 negócios criados pela distribuição desde 19/10, 68 eram de lead
já perdido antes, 13 com último motivo "Fora do perfil" ou "Dados inválidos".

**Decisões do Junior:** só por e-mail; marcas escolhidas no bloqueio e alteráveis depois; histórico
de tudo (bloqueio, alteração, desbloqueio, quem, quando, motivo); aba própria liberável por tipo de
acesso, começando só com o Administrador. Regras na seção 3 ("Bloqueio de Leads").

**Banco** (`docs/sql/2026-11-23-bloqueio-de-leads.sql`): tabelas, RPC, consulta, 3 views, CHECK de
`distribuicao_atribuicao.resultado` com `bloqueado` e patch por trechos em `distribuicao_processar`
(md5 da definição viva conferido). Antes de aplicar, tudo rodou numa cópia em `pg_temp` (tabelas
temporárias e cópia da função): 18 casos, inclusive bloqueado só numa marca, e-mail com maiúscula,
desbloquear e converter em menos de 10 min, rebloqueio e log imutável. Depois de aplicar, as 3
conversões reais seguintes passaram normalmente (atribuída, duplicada e barrada).

**Revisão independente** antes do merge: (1) a `vw_distribuicao_lead_negocios` deixava a chave anon
baixar todos os contatos do CRM; virou a RPC `distribuicao_lead_negocios(email)`; (2) duas pessoas
salvando o mesmo e-mail com a tela desatualizada desfaziam a mudança uma da outra; a RPC agora confere
as marcas que a tela mostrava; (3) a Edge Function passou a recusar conta limitada a marcas, como o
front; (4) resposta atrasada da recarga e painel "onde apareceu" com dado de outro e-mail. Achado
descartado: "motivo de perda vazio para a anon" (conferido com `set role anon`, vem preenchido). O
conector recusou `DROP`: a view antiga e a versão de 4 parâmetros da RPC ficaram sem permissão para
ninguém além do dono; apagar de vez é opcional (comandos no SQL de ajustes).

**Tela** (`/bloqueio-leads`, menu Vendas): botão Bloquear e-mail (mostra onde o e-mail já apareceu,
por marca), lista com marcas, desde quando, última alteração, tentativas barradas e negócios no RD,
histórico geral e painel do lead com linha do tempo única (conversões desde 16/10, negócios no RD
de qualquer época e ações de bloqueio). Na Distribuição de Leads: resultado "Bloqueado" na legenda
e no filtro, e passo novo em "Como a distribuição funciona". Visto renderizado com dado real numa
cópia de prévia sem login (1440 e 375 px). Nenhum e-mail foi bloqueado na entrega: o primeiro (o do
pedido) fica para o Junior ou a Xay, para o autor no histórico ser quem bloqueou.

### 2026-11-19 — Kebabs: 3 campos que faltavam e deal duplicado no funil SDR

Primeiros leads da LP (3 reais da campanha do Facebook + testes). A distribuição criou todos no
Funil de teste com a Cassiana, e eles entraram na cadência 50. Dois problemas:

- **3 campos não iam para o deal** (faturamento mensal, investimento inicial, "daqui a 6 meses"):
  o perfil do lead (`payload.contact`, o que a `distribuir-lead` lê) usa o nome inteiro do campo,
  e a lista do Gabriel tinha o nome cortado (é o nome que vai no evento do formulário). **Regra 65**
  (Kebabs v2) com os nomes inteiros. Os 7 deals que já existiam foram preenchidos pela
  `corrigir-deal-rd` (plano `_corrige_deal_20261119`). Conferido por GET nos 8 deals: todas as
  respostas da LP iguais no CRM, contato com e-mail e telefone ligado.
- **Deal duplicado no funil SDR com a Xayane.** O fluxo "kebabs_multistep" do RD Marketing
  (criado em 18/11 12:24, gatilho = lista "kebabs_multistep") tinha a ação "Criar Negociação no
  CRM", funil SDR, Novo MQL, distribuindo para a equipe "Kebabs" do CRM. Cada conversão virava dois
  deals. Fluxo **desativado** a pedido do Junior; os 6 duplicados abertos (0 interações) perdidos
  com "Duplicado" pela `perder-deals-rd` (plano `_perda_duplicado_kebabs_20261119`); 2 já estavam
  perdidos. Os 8 duplicados saíram do dashboard por `dashboard_deal_oculto` (lote
  `Kebabs duplicado`), senão contavam como MQL da Kebabs no funil SDR. Os deals do Funil de teste
  com nome/e-mail de teste ou e-mail `@wescale.com.br` já ficam fora pela regra de teste de
  `vw_deal_eventos_ciclo`: no dashboard a Kebabs mostra só os leads reais.

### 2026-11-18 — Kebabs ligada: regra de distribuição e cadência

O Gabriel terminou a LP e a conversão `kebabs_multistep` (2 testes dele chegaram às 12h17 e
12h28 e foram ignorados por falta de regra). **Regra 63** publicada em `ativo`: Funil de teste /
Novo MQL, Marca "Kebabs", sem barreira, `time_proprio` Cassiana Lavall 100%, responsável
padrão Junior, `reconversao_mesmo_sdr = false`, sem COF, nota ou tarefa, e os 9 campos do
formulário em `campos_extra` (delivery, cozinha, faturamento, papel, investimento de R$ 10 mil,
capital, tempo de abertura, "daqui a 6 meses" e Instagram). **Cadência 50 ligada.**

### 2026-11-17 (4) — Teste da marca Kebabs no Funil de teste (preparação)

Pedido do Junior: a Kebabs (kebabs.wescale.com.br) vai testar até 100 MQLs com o nosso
time, no "Funil de teste" do RD, só até o agendamento (depois o lead vai pro comercial
da Kebabs). Sem barreira de MQL, SDR Cassiana, responsável padrão Junior, sem WhatsApp
automático. SQL em `docs/sql/2026-11-17-kebabs-teste.sql`.

- **RD:** a opção "Kebabs" já existia no campo Marca. `ajustar-marca-rd` v3 aceita
  `?acao=campo&opcao=X&depois=Y` (antes a opção nova era fixa no código).
- **Distribuição:** coluna `distribuicao_regra.reconversao_mesmo_sdr` (padrão true). Com
  false, lead que tem deal aberto com outro SDR vai mesmo assim pro time da regra; a
  anotação "este MQL já tem deal aberto" continua. `distribuicao_publicar_regra` mantém o
  valor da versão anterior quando o payload não traz o campo (tela atual não traz).
- **Cadência 50** "Kebabs (teste)", **desligada**: Funil de teste, Novo MQL e Tentando
  Contato, só Marca = Kebabs; dias 1, 2, 4 e 5 da SDR (dia 3 vazio), cada um com 4
  ligações + 1 Whats manual, Pesquisa no D1 (21 tarefas). Perde por conclusão.
- **Banco do dashboard:** 12 etapas do Funil de teste em `rd_funis_etapas` (conferidas na
  API do RD); tabela `dashboard_funil_teste_marca` + `vw_funil_vendas` passa a incluir
  deal desse funil com marca liberada. Hash das linhas da view idêntico antes/depois
  (10.198, 77 ganhos, R$ 3.687.228,98). Backup em `_backup_viewdefs`
  (`vw_funil_vendas_pre_funil_teste_20261117`, `fn_distribuicao_*_pre_kebabs_20261117`).
- **Front:** marca `Kebabs` com rótulo "Kebabs (EM TESTE)", `vendasOnly` (fora da Visão
  Geral/Saúde da Marca), entra no Consolidado de Vendas como as outras (decisão do Junior);
  SQL na etapa do Funil de teste.
- **Ganho no Funil de teste vira "Encerrado (teste)"** em `vw_funil_vendas` (sem data de
  venda nem valor): os SDRs podem dar ganho no agendamento sem criar venda no dashboard.
  Migration `funil_teste_ganho_nao_conta`; backup `vw_funil_vendas_pre_ganho_teste_20261117`.
  Hash das linhas, 77 ganhos e R$ 3.687.228,98 iguais depois.

### 2026-11-17 (3) — Linha do Tempo vazia desde 16/11; tela refeita em lista com tudo o que aconteceu

Junior abriu a linha do tempo do Alberto Cardoso (`6ad353df18e4e30001c9677d`,
Eletrovias, resgatado em 05/11) e a pista mostrava só uma faixa "MQL" de 31 dias.

**Causa:** a mudança de 16/11 (inativar evento em vez de apagar) criou
`eventos_ativos.deal_eventos` com `security_invoker = true`. As views públicas
que o navegador lê como `anon` passaram a checar a RLS de `deal_eventos` (ligada,
sem política) como anon: **0 linhas, sem erro**. Medido como anon:
`vw_deal_timeline_eventos` 0 (12 com o dono), `vw_funil_etapas_v2` 0, e
`vw_funil_vendas.origem_comercial` com os **1.572 de Prospecção Ativa como
Inbound**. As abas de Vendas não sofreram (leem `dash_vendas`/`dash_etapas`,
montadas pelo banco); sofreu toda leitura direta do navegador (Linha do Tempo,
`vw_closer_reunioes` → origem, `useCorridaPerformance` etc.).

**Fix no banco** (`docs/sql/2026-11-17-eventos-ativos-direitos-do-dono.sql`):
`eventos_ativos.deal_eventos` com `security_invoker = false`, que é o
comportamento de antes de 16/11. O schema não é exposto na API
(`pgrst.db_schemas = public, graphql_public, cadencia`), então anon continua sem
ler eventos direto; inativados seguem fora. Conferido como anon: Alberto 12
eventos, Prospecção Ativa 1.572.

**Cadência na linha do tempo:** view nova `vw_deal_timeline_cadencias`
(`docs/sql/2026-11-17-linha-do-tempo-cadencia.sql`): entrada e saída de
cadência (`cadencia_execucoes`) e WhatsApp automático (`cadencia.disparos`),
só metadado, só deal visível no dashboard. 11 ms por deal como anon.

**Tela nova** (pedido do Junior: mostrar tudo, sem poluição): saiu a pista em
SVG com zoom de 3 níveis (nós alternando acima/abaixo, tarefas só no zoom
máximo). Entraram (1) faixa do negócio, com as fases proporcionais ao tempo, o
intervalo em que ficou perdido antes do resgate e quem estava com ele em cada
fase (`donosDaFase`, pelas trocas de responsável), e (2) lista em ordem
cronológica, um bloco por ciclo (o 2º em diante com selo Resgate), um dia por
linha: etapas, perda com motivo, reabertura, trocas de responsável/funil/marca,
cadência, WhatsApp automático, reuniões e tarefas (as do mesmo dia numa linha,
que abre a lista). Filtros por tipo e detalhe que abre no lugar. O que o RD
grava até 2 min antes da reabertura vai para o ciclo novo, e o eco da etapa da
retomada não aparece. Cabeçalho: "Origem:"/"Fonte:" (antes dois chips
"Inbound") e chip Resgate.

Verificado: build + testes (historico.test.ts monta o Alberto com os eventos
reais) e a tela vista com dado real em desktop e 375 px (Alberto e um negócio
ganho com 3 reuniões) numa rota de prévia sem login, removida antes do commit.

### 2026-11-17 (2) — Resgate visível nos pop-ups de deal; Corrida segue a mesma regra

Pedido do chefe do Junior: ver nos pop-ups de deal quais negócios foram resgate,
com o leadtime geral e o pós-reativação. Antes só existia "Data da última
reativação"; o "Leadtime" de negócio reaberto media às vezes desde a criação
(127 de 134 ciclos 2+ não têm MQL no ciclo) e às vezes desde um MQL novo do
ciclo 2 (7 casos).

**Regra** (seção 3, `eh_resgate`): reabertura em dia diferente do da perda.
Medido: 134 ciclos 2+, 28 reabertos no mesmo dia da perda, **106 resgates**.
Metade dos reabertos volta em menos de 7 dias (mediana 5 dias parado).

**Banco** (`docs/sql/2026-11-17-resgate.sql`, migration `funil_vendas_eh_resgate`):
`vw_funil_vendas` ganhou `data_perda_anterior` e `eh_resgate` no fim (join por
`id_lead` + `ciclo - 1` em `vw_deal_ciclo_enriquecido`, índice único);
`dash_colunas('vendas')` e `COLUNAS_VENDAS` também. Simulado antes em temp view:
10.180 linhas, colunas antigas idênticas (md5). Backup em `_backup_viewdefs`
(`vw_funil_vendas_pre_resgate_20261117`).

**Pop-ups** (etapa, Receita/Fechamentos/Vendas por fonte, Análise de Perda,
Repetidos): selo "Resgate" ao lado do nome (passar o mouse: "Perdido em …,
reaberto em … · N dias parado"); "Leadtime" virou **Leadtime geral** (ciclo 1:
desde o MQL; ciclo 2+: desde a criação original) e **Leadtime pós-reativação**
(desde a reabertura, só em resgate). Pop-up de etapa ganhou o filtro **Novo ×
Resgate**. Componentes em `dealDrawerShared.tsx` (`SeloResgate`, `CelulasLeadtime`).

**Corrida**: os 2 pts de resgate passaram de `ciclo > 1` para `eh_resgate`
(`pesoDaUnidade(fonte, resgate)`, saiu `ehRetomada`). Saem do bônus as
reaberturas no mesmo dia da perda: 2 SQL e 1 RR em set/26, 1 SQL e 1 RR em
out/26, nada em nov/26 — a Corrida recalcula, então set/out podem mudar
alguns décimos.

Verificado: build + 1.233 testes, e os pop-ups vistos com dado real numa rota de
prévia sem login (removida antes do commit).

### 2026-11-17 — Toggle "Tipo de R1" (Todos · Individual · Live) nas abas de Vendas

Pedido do Junior: a Eletrovias passou a fazer a R1 em LIVE (reunião em grupo) em
nov/2026, e o SDR preenche o campo "Tipo de R1" do RD ao agendar. Regra em
`tipo_r1` (seção 3): campo = LIVE → LIVE; qualquer outra coisa → Individual.

**Preenchimento retroativo no RD:** 103 negócios da Eletrovias foram agendados
na Reunião Agendada SQL do Closer em novembro (até 17/11); 24 estavam sem o campo
(agendados antes de ele virar obrigatório, até 09/11). 19 classificados pela
reunião do MeetRox (convidado de "LIVE: Eletrovias" = LIVE, R1 própria =
Individual; decisão do Junior seguir a pista) e gravados pela Edge Function nova
`preencher-tipo-r1` (plano em `_tipo_r1_20261117`, RLS ligado; 19/19 conferidos
por GET, motivo de perda dos 3 perdidos intacto). Os 5 sem pista o Junior
confirmou com os SDRs e preencheu na mão (conferidos no RD).

**Banco** (`docs/sql/2026-11-17-tipo-r1.sql`): coluna `tipo_r1` no fim de
`vw_funil_vendas` e em `dash_colunas('vendas')`, na mesma transação do
`dash_sincronizar(true)`. Checksum da view idêntico antes/depois (10.180 linhas,
77 ganhos, R$ 3.687.228,98, mesmo md5 de chaves/responsáveis/etapa/marca/origem).
Backup em `_backup_viewdefs` (`vw_funil_vendas_pre_tipo_r1_20261117`).

**Front:** `tipoR1` no `SharedFiltersContext` (persistido, padrão Todos, entra no
Limpar), controle "Tipo de R1" na `FilterBar` depois do Closer, filtro em
`buildScopeFilter` e em `funilFilterOptions` (Visão Macro, Performance, Análise de
Perda e Linha do Tempo). Os eventos herdam o recorte pelo escopo do ciclo, como
os outros filtros. O teste que compara `dash_colunas` com `COLUNAS_VENDAS` só
aceitava `[a-z_]` e passou a aceitar dígito.

### 2026-11-13 — Relatório do Odonto Legacy dentro do dashboard, para qualquer período

Pedido do Junior: o Brunno pede o relatório semanal do Odonto Legacy em dias diferentes, e
ele era montado à mão (HTML) a cada pedido. Agora fica em **Vendas › Relatórios** (seção
"Relatórios do dashboard", acima dos painéis do Metabase): "Abrir" leva a
`/relatorios/odonto-legacy` numa guia nova, fora do menu (mesmo padrão do Modo TV) e com a
mesma permissão da aba Relatórios. Atalhos no cartão: "Este mês" e "Mês passado".

**Período no link** (`?de=AAAA-MM-DD&ate=AAAA-MM-DD`): dá para abrir o fechamento do mês
passado numa guia e o começo do mês em outra. Barra no topo com as datas, atalhos (Este mês,
Mês passado, Últimos 7/30 dias), Copiar link e Imprimir/PDF (a barra some na impressão). Sem
período = do dia 1 até hoje; "até" depois de hoje encosta em hoje. **Comparação**: mês inteiro
contra o mês inteiro anterior; até 31 dias, as mesmas datas um mês antes (01–12/11 × 01–12/10);
mais que isso, o mesmo número de dias logo antes.

**Mesmo layout do HTML** (CSS do relatório preso em `.rm`, fontes Bricolage/IBM Plex): KPIs,
4 destaques em texto, funil atual (foto de hoje), funil de performance, safra do período,
MQL por canal, perdas por motivo e etapa da perda. Os destaques são montados só com os
números (`leiturasRelatorio`); não há análise escrita à mão.

**Números** (`src/lib/relatorioMarca.ts`, puro e testado) sobre as bases ao vivo da Visão
Macro (`useFunilVendas`/`useFunilEventos`, Inbound, marca `'Odonto Scale'`), com as funções de
`metrics.ts`/`aging.ts`/`perdaRows.ts`. Única regra própria: MQL e funil de performance **sem
os negócios perdidos como Duplicado** (o mesmo lead entrando de novo; ver o lote de 09/11 em
`memory/odonto-legacy-multistep-em-lotes`), e o relatório mostra quanto o dashboard conta com
eles. Conferido com dado real contra os relatórios feitos à mão: 01–12/11 MQL 50 × 64, SQL 2,
safra 41 abertos/9 perdidos; outubro 9 SQL, 3 vendas, R$ 58.958, 222 perdas (128 por fim da
cadência, 132 em Tentando contato). Marca nova = 1 item em `RELATORIOS_MARCA`.

Verificado: build + 1.148 testes (17 novos em `relatorioMarca.test.ts`) + oxlint e visto renderizado com
dado real numa rota de prévia sem login (removida antes do commit), em 1280×900 e 375×812, nos
temas claro e escuro.

### 2026-11-11 — Aba Relatórios (Vendas) com os painéis do Metabase

Pedido do Junior: centralizar no dashboard os relatórios avulsos que o Maicon
monta no Metabase (`metabase.wescale.com.br`, banco oralunic_dw do TI). Aba nova
**Vendas › Relatórios** (`/relatorios`, permissão `aba.relatorios`): um cartão
por painel, com descrição, filtros, data da última alteração, botão "Abrir" e
atalho direto para cada aba do painel (`/dashboard/<id>?tab=<id>-<slug>`), tudo
abrindo o Metabase numa aba nova (precisa de login lá). Painéis listados (lidos
em `GET /api/dashboard` em 11/11): 8 Marketing, Pré-vendas e Vendas (8 abas),
7 Marketing e Vendas V2 (15 abas), 5 Cockpit antes e depois (4 abas) e 6
WhatsApp: consumo e custo. Ficaram de fora o exemplo "E-commerce Insights" e o
"Teste CRM" (vazio). Link extra para a coleção 34 "Bases para explorar".

A lista é fixa em `src/constants/relatoriosMetabase.ts`: o navegador não tem
chave do Metabase, então não consegue buscar a lista sozinho. Nenhuma chave nem
link público vai pro código (o repo é público).

**Ver o painel dentro do dashboard (próximo passo, não feito):** o Metabase está
com `enable-embedding` desligado e `enable-public-sharing` ligado. Link público
(`/public/dashboard/<uuid>`) mostraria os dados a qualquer um com a URL, sem
login, e a URL ficaria no repo público: descartado. O caminho seguro é o
embedding estático: ligar o embedding no Metabase (config do Maicon), guardar a
chave de embedding num segredo e assinar a URL do iframe numa Edge Function que
confere a permissão `aba.relatorios`.


### 2026-11-10 (3) — Alerta pós-LIVE no Teams (criado e retirado no mesmo dia)

Depois da análise "Cassiana com mais agendamentos e menos pontos", foi criado um alerta diário
no Teams com os convidados de LIVE ainda em Reunião Agendada SQL do Closer (PR #336). No
mesmo dia o Junior pediu para tirar: não quer alerta, prefere pedir a lista quando precisar.
O pg_cron `alerta_pos_live` foi removido. A view `vw_alerta_pos_live`, as funções
`alertar_pos_live()`, `alerta_pos_live_mensagens()` e `sem_acento()` e a tabela
`alerta_pos_live_envio` continuam no banco, sem uso e fechadas para anon e authenticated
(o `drop` foi recusado na sessão). O SQL que criou tudo saiu do repositório. Se for apagar:
`drop function alertar_pos_live(), alerta_pos_live_mensagens(); drop view vw_alerta_pos_live;
drop table alerta_pos_live_envio; drop function sem_acento(text);`.

**Achado no teste:** o fluxo do Power Automate de `teams_alertas_url` está **suspenso**
("WorkflowTriggerIsNotEnabled"). Nenhum alerta do banco chega ao Teams, inclusive os da
distribuição de leads (erro, responsável padrão, silêncio); o de silêncio falhou toda hora
em 10/11. Religar em Workflows/Power Automate pelo dono do fluxo.

**Como achar à mão os negócios que já deviam ter saído de Reunião Agendada SQL:** RD
`GET /deals?deal_pipeline_id=69380937219fc3001702b9b5&deal_stage_id=69b1badfe1def700137f1b89&closed_at=false`
(`next_task` = data da reunião) e `GET /tasks?deal_id=` para quem não tem tarefa aberta;
convidados de LIVE por `DB_Reunioes_MeetRox.attendees` × `deal_contatos.email`; presença
pela transcrição (cada fala vem como `mm:ss - Nome (Cliente):`; quem não falou não aparece).

### 2026-11-10 (2) — Análise de Perda sem o quadrante "Perda Evitável"

Pedido do Junior. Saiu o card escuro "Perda Evitável" (% de perdas por motivo
de processo × fit/momento); o card escuro ficou com Negociações Perdidas e
Receita Perdida, em 2 colunas. `computeEvitavel` foi removida (sem outro
consumidor). A classificação Processo × Mercado continua nas abas do card
"Motivos de perda". PR #335.

### 2026-11-10 (2) — Performance ganha o "Comparativo Month-to-Date"

Pedido do Junior: o gráfico de linha da Visão Geral também nas abas SDR e
Closer da Performance. Card novo logo abaixo dos cards de números, antes da
tabela por pessoa: mês de referência (linha cheia, cor da aba) contra os 3
meses anteriores (tracejados), acumulado dia a dia nos mesmos dias, seletor de
métrica, Linha × Barras (por dia) e tooltip por dia.

- **Métricas:** SDR = MQL (Lead em Prospecção Ativa), SQL, Diagnóstico, SAL,
  No Show (cair é bom: a variação fica verde ao cair); Closer = Fechamentos
  (segue Negócios × Unidades), Receita, COF, SAL, Diagnóstico. A escolha fica
  guardada no navegador por aba.
- **Regra** (`mtdSeries.ts`): cada ponto é o número que o card daria com o
  período "dia 1 até o dia N" (teste compara ponto a ponto com
  `countStage`/`countStageEvents`/`countSales`/`sumRevenue`). Deals únicos =
  1ª passagem do (deal, ciclo) no mês. Segue todos os filtros da barra, menos
  "Deals criados no período" (é sempre pela data da etapa; o card avisa).
- **Mês de referência:** o mês selecionado (até hoje se em curso, inteiro se
  fechado) ou, em trimestre/ano/dia, o mês do fim do período. O Visão Geral não
  foi tocado (é do Gabriel); o componente é próprio da Performance.
- Cores dos meses anteriores (violeta, magenta, azul) validadas no validador
  de paleta junto com a cor de cada aba (`#D9822B` SDR, `#1A9E97` Closer).

Conferido com dado real (cópia de prévia sem login): set/26 Inbound
Consolidado = cards (MQL 1.343, SQL 145, Diagnóstico 91, SAL 52, No Show 41);
nov/26 Closer = cards (2 fechamentos, R$ 59,9 mil); celular sem rolagem lateral.
Build + 1.121 testes (6 novos).

### 2026-11-10 — Análise de Perda separa SDR, Closer e Todos

Pedido do Junior: dividir a análise de perdidos entre Pré-vendas (SDR) e Vendas
(Closer). Toggle **Todos · SDR · Closer** ao lado do Inbound × Prospecção Ativa
(`CamadaPerdaToggle` + `useCamadaPerda`, escolha guardada no navegador),
recortando a página inteira: KPIs, motivos, etapas, heatmap, responsável,
marca, popups e CSV.

**Regra** (`camadaDaPerda`, `perdaRows.ts`): camada = etapa em que o negócio foi
perdido, pela mesma `stageOwnerRole` da "Perda por responsável": até a Reunião
Agendada SQL e No Show é SDR; do Diagnóstico em diante é Closer. Lê o NOME da
etapa (`resolveStage`), não `currentStage`: a perda na Reunião Agendada SQL do
funil do SDR entra como SDR (antes ficava fora da lista por responsável).
Ajuste no mesmo dia (PR #334), porque Todos (239) não fechava com SDR (220) +
Closer (18): a etapa de agendamento do Scale Partner foi renomeada no RD para
"Negociação" e saía do catálogo. Agora a etapa da perda (`etapaDaPerda`) é
reconhecida pelo id (`IDS_ETAPA_SQL`, metrics.ts) quando o nome é desconhecido, e
etapa desconhecida de vez cai em Closer se o negócio já teve reunião realizada
ou etapa posterior, senão SDR: **Todos = SDR + Closer, sempre**. A lista "Onde e
quando se perde" também passou a usar a etapa pelo nome (a trava "Reunião
Agendada SQL só no Closer" é pra contar agendamento, não pra dizer onde caiu) e
soma o total de perdas. Conferido: 240 = 222 + 18; em aberto 1.224 = 1.158 + 66.

**Base da taxa:** Todos e SDR sobre MQL; Closer sobre **Diagnóstico** do período
(`etapaBaseDaCamada`), também na "Perda por marca". "Em aberto" vira "Em aberto
no SDR/Closer" (negócio vivo parado numa etapa da camada). Com SDR ou Closer no
topo, o seletor interno da "Perda por responsável" some.

Closer 41,9% sobre Diagnóstico em nov/26 (até 10/11, Inbound, Consolidado).
Build + 1.122 testes. PRs #332 e #334.

### 2026-11-10 — Resumo de engajamento dos disparos de WhatsApp

A aba Gastos de WhatsApp usa a permissão `aba.gastos-whatsapp` no catálogo de Marketing, no menu e no gateway. O papel Acesso total (legado) recebe somente a leitura da tela para usuários sem restrição de marca.

O quadro de eventos mostra mensagens lidas e cliques em botões antes de expandir cada linha. A tabela detalha os valores por modelo/dia. Medições incompletas aparecem com cobertura, sem duplicar cliques únicos de URL ou séries espelhadas.

### 2026-11-09 — Identificação na Lista de MQLs de Marketing

As leituras de negociações de novembro em diante e de outubro para Inpot, B2Case e Viva passam a projetar nome e e-mail do contato vinculado por ID e conta. A lista mantém uma linha por negociação. A migração das views e a atualização dos serviços são separadas da publicação do frontend.

### 2026-11-09 — Inscrições nas lives de Odonto Legacy

A prévia da S&OP substitui o perfil dentista/clínica a partir de outubro por inscrições externas únicas na série de Zoom Odonto Legacy. Os oito relatórios de outubro e novembro compartilham a mesma lista. Os totais respeitam as datas de cadastro confirmadas e excluem equipe e cancelamento. A lista de inscrição não informa presença por encontro.

### 2026-11-09 — Leitura de WhatsApp em produção

O serviço `dashboard-whatsapp-ouro` lê duas funções da ouro com uma credencial dedicada. Renova os agregados de forma automática e reconfirma permissões antes de atender a cada solicitação. O aceite de outubro comparou os dados do serviço com a prévia conciliada. A ativação da interface usa `VITE_WHATSAPP_OURO_ENABLED` na pipeline.

### 2026-11-09 — Gráficos de consumo de WhatsApp na prévia

Gráficos de custo diário, custo por marca e mensagens por dia usam a fotografia privada e os filtros da página. Os gráficos compartilham o fundo dos cartões e a paleta do dashboard. Resumo por marca mostra cobertura e horário da última observação válida em Brasília. Outubro conferido com 26.991 enviadas, 26.042 entregues e R$ 9.393,80 estimados.

### 2026-11-09 — Classificação de outubro na prévia de WhatsApp

A conciliação por conta, modelo e dia transferiu 10.930 envios do saldo pendente para rotina e eventos. O consolidado e os oito filtros de marca foram conferidos na prévia autenticada com o modelo 228 da ouro. Outubro soma 4.400 de rotina, 13.298 de eventos e 9.293 a classificar. Alteração local, sem publicação.

### 2026-11-09 — Pop-ups com totais e gráficos que seguem os filtros; tabela de SDR com metas, delta e No Show; visão MTD

Pedido do Junior (a Xay não conseguia ver rápido quantos deals de Eletrovias eram dela num pop-up).

**Pop-ups de deals.** Os mini-gráficos "Por Marca" e "Por SDR/Closer" do pop-up de etapa
(`StageDealsPanel`: Visão Macro, funis e cards da Performance) passaram a seguir os filtros do
próprio pop-up, menos o do campo do gráfico (`filtrarStageDeals(…, exceto)`, estilo Excel): com
SDR = Xayane, "Por Marca" mostra os deals de cada marca que são dela. A barra marcada fica em
destaque e as outras esmaecidas; clicar de novo na barra tira o filtro. Título de cada gráfico
com o total. Os 4 pop-ups (etapa, KPI, perda, repetidos) ganharam a linha **Total** fixa no rodapé
da tabela (`LinhaTotal`/`totaisDeals`): deals, unidades, taxa de franquia (e valor/We Scale/marca
no pop-up de KPI; repetições no de repetidos).

**Tabela de SDRs (Performance).** Colunas agrupadas SQL / Diagnóstico / SAL com Real, Meta e Δ
(realizado − meta, verde/vermelho), **No Show** por SDR (eventos "No Show" creditados ao SDR do
ciclo, a mesma contagem do card "SQL → No-show") e linha Total. Meta de Diagnóstico =
`meta_reuniao_realizada`, de SAL = `meta_volume_sal`. A meta do Total é a soma crua arredondada
uma vez (igual aos cards); a de cada pessoa é arredondada pra cima.

**Visão MTD.** Seletor "Mês inteiro × MTD" acima das tabelas de SDR e Closer (só com 1 mês
selecionado). No MTD: metas da tabela viram "meta até hoje" (meta do mês × dias corridos ÷ dias
do mês, a mesma régua do "esperado até hoje" dos cards, `janelaMtd` em `src/lib/mtd.ts`) e entra
um quadro comparando o mês até o último dia da janela com o mesmo trecho do mês anterior
(SDR: MQL, SQL, Diag, SAL, No Show; Closer: Diag, SAL, COF, Fechamentos, Receita), com as mesmas
contagens dos cards. Meta de faturamento da tabela de Closer também vira "até hoje" no MTD.

Verificado: build + 1.105 testes (9 novos) e visto com dado real numa rota de prévia sem login
(removida): nov/26 Consolidado, tabela de SDR = cards (MQL 540, SQL 63, Diag 33, SAL 10; metas
261/157/100, até hoje 79/48/30); MTD 01–09/11 × 01–09/10 (SQL 63 × 44); pop-up de Contato
efetivo com SDR = Xayane: Eletrovias 49, Inpot 13, B2Case 8, Lisô 4 (= 74).

### 2026-11-04 (3) — Campanha de Metas: fotos sem o nome da escuderia de F1

Pedido do Junior. Os cards de Closer e de SDR mostravam o nome da equipe de F1
(McLaren, Aston Martin, Mercedes AMG Petronas, Mercedes SDR) em cima da foto.
`VendedorFoto` (`CampanhaMetas.tsx`) deixou de desenhar esse rótulo. A faixa
colorida à esquerda da foto continua. O campo `escuderia` segue em `pilotos.ts`,
sem uso na tela. Build + testes; não visto renderizado (exige login).

### 2026-11-04 — Fotos compartilhadas entre páginas e avatares

A auditoria anterior ao merge encontrou os dois retratos apenas no mapa local
dos cards da Campanha. Preparada associação única pelos nomes completos,
com renderer de imagem que preserva as iniciais em falha de carregamento.
Cobertura: Campanha (cards, cinturão e trilhas), extrato, modo TV, time da
Configuração de Metas e Performance de Vendas. A imagem aprovada é a mesma;
avatares pequenos focam o rosto. Nenhum cadastro, consulta, meta ou cálculo
alterado. Prévia local de 14 combinações em desktop/celular, recuperação após
falha e foto F1 existente preservada; 1.081 testes existentes aprovados com
configuração fictícia, sem acesso ao banco. Sem merge ou publicação.

### 2026-11-03 — Nomes completos das fotos da Campanha

A tela autenticada de produção mostrou o card de Thaina Freitas com iniciais,
e a leitura dos elementos confirmou Cassiana Lavall. O mapa anterior usava
somente os primeiros nomes. Corrigidas as duas chaves em `fotosCampanha.ts`,
preservando os retratos aprovados e as demais associações. Nenhum cadastro,
meta, cálculo ou imagem alterado. Fechamento da publicação e QA no vault e
AGENTS.md.

### 2026-11-03 — Fotos de Cassiana (SDR) e Thaina (Closer)

Dois retratos derivados das fotos fornecidas por Gabriel, seguindo o uniforme
preto/dourado e o fundo de octógono da Campanha. Acrescentados apenas os dois
assets e suas associações em `fotosCampanha.ts`. Base `1d237ea`/PR314 em
cópia isolada; checkout principal preservado. Build, oito testes existentes
de fotos, lint e prévia com o componente real `VendedorFoto` em 1200 e 390 px
aprovados; imagens carregadas em 1024×1536, sem erro ou rolagem horizontal.
Nomes/cargos são informação do usuário, sem leitura/escrita de tabelas.
Gabriel aprovou os retratos e autorizou PR/publicação em 03/11. O fechamento
no vault e em AGENTS.md registra merge, deploy e verificação viva separados.
TV, perfis F1, outras páginas e cálculos preservados.

### 2026-11-03 (7) — Abas de Vendas instantâneas e ao vivo

Pedido do Junior: as abas de Vendas demoravam muito para carregar; queria algo
instantâneo que acompanhasse o banco em tempo real.

**Medido antes** (logs do Supabase e navegador): a Visão Macro levava **~14 s**.
Cada página de `vw_funil_etapas_v2` recalculava a view inteira (~0,9 s com o
banco ocioso, p50 1,1 s e até 2,7 s com carga; 25 páginas por carga) e a 1ª às
vezes estourava os 3 s do anon (500 e nova tentativa). `vw_funil_vendas`: 8
páginas, p50 0,6 s cada. Cada navegador baixava as duas bases inteiras ao abrir
e de novo a cada 5 min: 13,7 mil requisições por dia só em `vw_funil_vendas`
(3 mil delas cargas completas do escritório), ~81 min/dia de banco nas duas
views, fora o REFRESH da matview a cada 2 min (4,5 s, ~54 min/dia).

**Banco** (`docs/sql/2026-11-03-dashboard-vendas-tempo-real.sql`, aplicado):
`dash_vendas`/`dash_etapas` = cópia linha a linha das duas views, com a versão
em que cada linha mudou e lápide por 30 dias. `dash_sincronizar()` (pg_cron
`dash_sincronizar`, a cada minuto; **job 19 do REFRESH desativado**, não
apagado) só trabalha quando alguma fonte mudou (ou a cada 30 min): REFRESH da
matview, MERGE só das linhas mudadas e aviso pelo Realtime. Rodada sem mudança:
~0,03 s; com mudança: 7–9 s. Leitura: `dash_base` (base inteira num JSON, as
duas em ~0,5 s) e `dash_mudancas` (~70 ms). Regras na seção "Abas de Vendas ao
vivo".

**Navegador** (`src/lib/aoVivo/`): abre da memória (troca de aba), do IndexedDB
(reabrir, marcado com o usuário) ou do banco (1º acesso) e depois só busca o
que mudou. `useFunilVendas`/`useFunilEventos` mantêm a mesma interface; as duas
origens vêm juntas e trocar Inbound × Prospecção Ativa ficou instantâneo. Selo
"Ao vivo" ao lado do Exportar na Visão Macro, Performance e Análise de Perda.

**Depois:** 1ª abertura num navegador ~1 s (dev server: deals 0,86 s, eventos
1,03 s); reabrindo ~0,5 s; troca de aba e de origem na hora. Do banco à tela
até ~1 min.

**Conferido:** `dash_*` = views linha a linha (0 diferenças, consulta no fim do
SQL); no navegador as linhas, os valores e a **ordem** que chegam pelo caminho
novo são idênticos aos das views (7.751 + 1.572 deals, 24.273 eventos); em 20
min de mudanças reais chegaram 2 avisos (~1 s depois de cada sincronização) e a
base montada por partes terminou igual a uma base nova (9.323 deals, 26.160
eventos). Build + 1.070 testes (44 novos). A lápide (linha que some da view)
está coberta por teste com banco falso; não apareceu caso real na validação, e
o teste com dado real foi recusado (mexia em `dashboard_deal_oculto`).

**Revisão independente** antes do merge achou e corrigiu: laço infinito
quando o Supabase fecha o canal sozinho (o `removeChannel` devolve outro
`CLOSED` na hora; com a biblioteca real eram 378 chamadas, agora 2); IndexedDB
que não responde travava a carga (agora 3–5 s de prazo); parada da
sincronização no banco ficava invisível (agora o selo mostra "Atrasado");
apelido de marca mudado deixava a base guardada errada (agora invalida
sozinho). Também: avisos no máximo 1 a cada 5 s por painel e espalhados até
1,5 s (o canal é público), base guardada só para quem vê todas as marcas,
logout limpa em qualquer tela e não baixa nada de novo.

**Rollback:** `select cron.alter_job(19, active := true);`,
`select cron.unschedule('dash_sincronizar');` e reverter o PR.

### 2026-11-03 (2) — Corrida de Performance: negociação retomada vale 2 pts (paliativo do resgate)

Pedido do Junior, depois do extrato no ar (entrada abaixo). No RD a Fonte
Macro quase nunca é trocada para Resgate quando o SDR reabre uma negociação
perdida (out/26: 1 de 11 reuniões realizadas em negociação reaberta estava
como Resgate). Paliativo: **negociação retomada (perdida e reaberta em outro
dia = `vw_funil_vendas.ciclo > 1`) vale 2 pts como Resgate, qualquer que seja
a Fonte Macro**, nas duas trilhas (Fonte Resgate já valia 2 pts pro Closer).
`pesoDaUnidade`/`ehRetomada` em `corridaPerformance.ts`; o lançamento ganhou
`retomada`. A velocidade não muda: o ciclo novo não tem data de MQL e fica
neutro, como antes.

Na tela: a régua "Como a pontuação funciona" ganhou a linha "2 pts ·
Negociação retomada (resgate), qualquer que seja a Fonte Macro"; o extrato
mostra "2 pts · Negociação retomada (resgate) · no RD: Inbound" e a conta
"2 pts (negociação retomada) × …"; o chip "Fonte 2 pts" do card virou "Peso 2
pts" (conta fonte de 2 pts e retomada). Retroativo, porque a pontuação é
calculada na hora.

Antes → depois (ciclo mensal, conferido na tela com dado real, igual à
simulação em SQL de 03/11): set/26 Sarah 75,3 → 80,5 (3 RR retomadas), Xayane
50 → 52,3 (1), Thiago 21,7 → 21,7; Closers iguais. out/26 Xayane 57 → 60 (2),
Sarah 48,1 → 54,1 (4 + 1 que já era Resgate), Douglas 3,5 → 4,7 (venda
retomada da Elaine, Inpot: 1,2 → 2,4; passa a Bruna, 4,5), Jéssica 26,1 e
Bruna 4,5 iguais. Build + 1.026 testes + oxlint.

**É temporário.** Vale até o projeto que muda o RD para Contato × Negociação,
em que o resgate vira negociação nova no mesmo contato com Fonte Macro =
Resgate (que já vale 2 pts pela fonte). Prompt do projeto em
`docs/superpowers/prompts/2026-11-03-super-prompt-crm-contato-negociacao.md`
(pasta principal, não commitado); tarefa do Junior no Notion com prazo em
05/11. Quando o projeto entrar em vigor, aposentar o paliativo (pendência na
seção 8).

### 2026-11-03 — Corrida de Performance: extrato de cada ponto e "pontos" nos pop-ups de negócio

Pedido do Junior depois da auditoria das regras da Corrida: transparência total
de cada ponto pro time. Nenhuma regra de pontuação mudou; os números dos cards
são os mesmos (conferido abaixo).

**Motor.** `corridaPerformance.ts` passou a gerar **lançamentos**
(`lancamentosSdr`/`lancamentosCloser`): 1 por RR (SDR) ou por venda (Closer),
com negócio + ciclo, peso da fonte, unidades no dia e bônus, faixa de ticket,
datas e faixa da velocidade, pontos por unidade e pontos. O card de cada
pessoa (`LinhaTrilha`) agora é a soma deles (`somarLancamentos`), então extrato
e card não divergem: teste novo garante soma das linhas = pontos, volume,
ticket médio e mediana do card. Só o total é arredondado (1 casa), como antes.
Na trilha Closer a venda é **uma linha** com "× N unidades" (venda de 2
unidades = 2 no placar e já conta 2 unidades no dia pro bônus, igual antes).

**Extrato** (Campanha de Metas › Corrida, botão "Ver extrato dos pontos" em
cada card de trilha, ou clique na linha da pessoa, que já abre filtrado nela):
gaveta com as visões SDR e Closer, na mesma janela da página (round(s) ou
mês), filtro por pessoa (cada chip mostra o total, igual ao card) e uma
seção por pessoa com data, negociação (link RD + Linha do Tempo, marca), os 4
fatores com o porquê e a conta ("1 pt (Inbound) × 1,75 (Oral Unic) × 1,5
(agendou 0,4 dia após o MQL) = 2,63 pts"). No fim, **"Não pontuou"**: RR/venda
da janela que não entrou pra ninguém, com o motivo (campo vazio no RD, pessoa
sem meta no mês na versão em vigor, nome fora do cadastro). Em out/26 são as
19 RR do Thiago (saiu da meta na versão de 23/10) e 1 da Vanessa Daniel.

**Pop-ups de negócio** (Visão Macro, Performance, Análise de Perda e
repetidos: `StageDealsDrawer`/`StageDealsPanel`, `SimpleDealsDrawer`,
`PerdaDealsDrawer`, `RepeatedDealsDrawer`): link **"pontos"** ao lado de
"linha do tempo". Abre quanto aquele negócio + ciclo deu ao SDR (pela RR) e ao
Closer (pela venda), com os fatores e o total da pessoa no mês, ou o motivo de
não ter dado: sem reunião realizada, sem venda, venda desfeita, antes de
setembro/2026, responsável vazio, sem meta no mês. Como o bônus depende das
outras RR/vendas do dia, o link carrega o mês inteiro da Corrida (mesmas
consultas e mesma conta, `usePontosDoNegocio`, cache de 2 min por mês).

**Mês em Brasília.** As 4 consultas de `useCorridaPerformance` usavam os
limites do mês em UTC: RR/venda entre 21h e meia-noite do último dia (Brasília)
caía no mês seguinte e sumia do round 4/5. Agora `limitesDoMes` usa -03:00.
Conferido no banco: nenhum caso desde setembro, nenhum número mudou. O rótulo
de vários rounds também passou de "Voltas 2, 5" para "Rounds 2, 5".

Conferido com dado real numa rota de prévia sem login (fora do commit),
extrato × card pessoa a pessoa: set/26 Sarah 42 RR = 75,3, Xayane 24 = 50,
Thiago 14 = 21,7 (12 não pontuaram: 6 da Vanessa, 6 sem SDR); Jéssica 11,
Bruna 9, Douglas 8, Aurélio 3,5 (2 vendas sem Closer); out/26 Xayane 57,
Sarah 48,1, Jéssica 26,1, Bruna 4,5, Douglas 3,5; rounds 2 e 5 de out/26
também batem. Pop-up visto nos casos: venda retomada (2,25 pts à Xayane em
set + 1,2 ao Douglas em out), venda de 15 unidades, RR do Thiago em out, venda
de agosto, venda sem Closer, negócio sem RR. Celular: gaveta em tela cheia,
tabela rolando de lado (`rs-scroll-x`). Build + 1.020 testes + oxlint.

### 2026-10-30 — Visão Geral fora do ar: negócio sem contato derrubava a ouro de Legacy

Junior viu "Erro ao carregar período selecionado · Não foi possível consultar a ouro
de Legacy" na Visão Geral (e o gráfico de MQL vazio). O gateway `legacy-ouro` (VPS,
`/opt/wescale-legacy-ouro-20261027`) recusava a leitura de leads com 409
`commercial_identity_incomplete`: dois negócios Odonto Legacy criados à mão pela
Thaina no Closer em 30/10 (`6ae4d3d452cb43002352e7c3`, `6ae4c2220e98500028bf9889`,
sem contato no RD, Fonte Macro Prospecção Ativa) não estavam na lista fixa de
exceções (`PENDING_CONTACT_DEALS`, só os 2 de 26/10). O refresh de 4 em 4 min
falhava, o cache passava de 5 min e toda leitura virava 503.

Fix nos gateways Legacy e Eletrovias (mesma trava): negócio criado no CRM sem
contato nunca vira pessoa, sai das linhas e entra na contagem
`accepted_missing_contact`, sem lista de IDs. App instalado à mão na VPS (backup em
`app.py.bak-20261030` em cada pasta) e containers reiniciados: Legacy 183 leads
(4 sem contato), Eletrovias 1.798 (1). Oral Unic, Lisô e Scale Partner têm regra
própria e não foram mexidos. Os gateways não são publicados pelo deploy: mudar
`server/*_ouro/app.py` exige copiar pra VPS e `docker restart dashboard-<marca>-ouro`.

### 2026-10-30 (2) — V7 de outubro: meta da Xayane 30% menor

Decisão do chefe do Junior, depois da revisão das metas de SDR de outubro. Versão 7
(`meta_versao` id 21, "v7 outubro · Xayane −30%") publicada e ativa, montada a partir
da V6 (id 20) direto no banco com `publicar_meta_versao`. Meta da Xayane × 0,7,
arredondada pro inteiro mais próximo marca a marca:

| Marca | SQL | Diagnóstico | SAL | Ligações |
|---|---|---|---|---|
| Inpot | 54 → 38 | 35 → 25 | 23 → 16 | 1.247 → 873 |
| Eletrovias | 51 → 36 | 29 → 20 | 19 → 13 | 2.795 → 1.957 |
| B2Case | 42 → 29 | 24 → 17 | 15 → 11 | 1.862 → 1.303 |
| Total | 147 → 103 | 88 → 62 | 57 → 40 | 5.904 → 4.133 |

Sarah, Closers (COF, vendas, receita) e semanas iguais à V6. Nas 3 marcas, SQL,
Diagnóstico, SAL e Ligações viraram `fixo` (soma das SDRs) e o MQL da marca ficou
`fixo` no valor da V6 (Inpot 234, Eletrovias 505, B2Case 207): a meta de marketing não
cai junto. Efeito: a meta de conversão MQL → SQL da Performance nessas marcas cai
(Inpot 23% → ~16%). Eletrovias passou de 50/50 para Xayane 42 / Sarah 58 (só pra tela
da Configuração das Metas; `linhas_espelho` tem os números exatos). Distribuição semanal
da Xayane reescalada mantendo o total. Conferido em `DB_Metas_Performance`. Até 30/10 a
Xayane fica em 43% de SQL (44/103), 45% de Diagnóstico e 58% de SAL. V6 continua
guardada.

### 2026-10-30 — Meta de MQL deixa de ser dos SDRs

Pedido do Junior: a meta de MQL existe, mas é da marca (marketing). O SDR trabalha
depois que o MQL chega, então não leva meta de MQL.

- **Configuração das Metas:** a etapa MQL continua no funil da marca, mas sai de
  `ETAPAS_SDR` (`configMetas.ts`). Não é mais repartida pelo peso: some dos cartões
  do time, da tabela "Metas por pessoa" (inclusive em versões antigas, que gravaram
  `meta_mql` no espelho), da tabela de semanas por pessoa e das linhas gravadas em
  `DB_Metas_Performance` (`meta_mql` vai sempre vazio). Meta de MQL sozinha não pede
  SDR no time.
- **Performance:** a meta de conversão MQL → SQL agora sai da etapa MQL da marca na
  versão ativa (`fetchMetaMqlMarcas` em `useMetasPerformance.ts`: taxa, ou número fixo
  repartido pela fatia de SQL do SDR filtrado). Sem a etapa, cai no `meta_mql` antigo.
  Em outubro dá o mesmo valor de antes (~20,6% no consolidado).
- **Dado de outubro:** `meta_mql` das 6 linhas de SDR em `DB_Metas_Performance` foi
  limpo depois do deploy. Valores antigos: Xayane Inpot 234, Eletrovias 253, B2Case
  207; Sarah Eletrovias 252, Oral Unic 154, Viva 0. As versões publicadas (imutáveis)
  ainda guardam o número no `linhas_espelho`: reativar uma delas regrava a coluna,
  mas nada no dashboard lê mais esse campo por SDR.

### 2026-10-28 — Deals duplicados no RD: mesmo contato, mesmo SDR e anotação

Queixa dos SDRs ao Junior. **Causa** (desde a virada da distribuição em 19/10): (1) a
`distribuir-lead` mandava `contacts[]` em todo `POST /deals`, e o RD cria contato novo mesmo
com e-mail já cadastrado: o lead aparecia duas vezes na busca, um contato por deal (a automação
antiga do RD Marketing reaproveitava o contato; conferido na API). (2) Reconversão depois de
10 min sempre virava deal novo e o SDR era sorteado de novo: o Humberto (Eletrovias) estava no
Closer com a Jéssica e ganhou deal no SDR com a Xayane 43 min depois.

**Números** (19/10 a 28/10, 450 deals da distribuição): 38 de lead que já tinha deal (29 por
e-mail, isto é, contato duplicado; 9 só por telefone), 24 na mesma marca (20 com deal aberto) e
14 em outra marca. Mesma marca antes da virada: 4,3% dos deals (62 de 1.454, 14/09–19/10);
depois: 5,7% (27 de 472). Odonto Legacy foi a mais afetada (9 de 48). O bloqueio de 10 min
funcionou (95 barrados).

**Decisões do Junior:** deal novo sempre, mas no mesmo contato; vai para o SDR que já atendeu
(nunca o Closer); anotação com o deal aberto e o que identificou (E-mail, Telefone ou E-mail e
Telefone); vale com deal aberto em qualquer funil; o dashboard continua contando cada deal
separado (já era assim: o grão é o deal, nunca o contato); todas as regras descritas na aba.

**Banco** (`docs/sql/2026-10-28-distribuicao-reconversao.sql`): `distribuicao_tel_chave`,
`distribuicao_deals_abertos` (espelho + deals que a própria distribuição criou e o espelho ainda
não trouxe; 11 ms), índices em `deal_contatos`, colunas `reconversao`/`contato_rd`/
`contato_reaproveitado` em `distribuicao_atribuicao`, `distribuicao_processar` com a regra (depois
da barreira; SDR do deal aberto mais recente que seja elegível) e `vw_distribuicao_config`.
Backup das definições em `_backup_viewdefs` (`*_pre_reconversao_20261028`).

**Edge Function** `distribuir-lead` v12: `contato.ts` (busca por e-mail, liga ao contato, plano B
cria contato) e a anotação da reconversão. Testado no Funil de teste: deal ligado ao contato
antigo, contato com os 2 deals, anotação criada. Achado no caminho: a **listagem** de anotações
da API (`GET /activities`) mostra acento quebrado em toda anotação criada por API, mas o texto
está gravado certo (`last_note_content` do deal confere). `jsonAscii` escapa o corpo por garantia.

**Retroativo** (função de uso único `corrigir-duplicados`, tabelas `_retro_contatos_20261028` e
`_retro_notas_20261028`, RLS ligado): 27 leads ficaram com um contato só (deals movidos para o
contato ligado ao RD Marketing; os duplicados ficaram vazios e **não foram apagados**: ids em
`contatos_esvaziados`, pra apagar na tela do RD se quiser) e 24 deals abertos de lead com outro
deal aberto ganharam a anotação, com rodapé dizendo que o responsável não foi trocado. 0 erros.

**Aba Distribuição de Leads:** seção "Como a distribuição funciona" com todas as regras na ordem
do processo (números lidos de `vw_distribuicao_config`) e, no registro de leads, "Já tinha deal
aberto" e "Ligado ao contato que já existia no RD". Verificado: build + vitest + oxlint e visto
renderizado com dado real numa rota de prévia sem login (removida antes do commit).

Ficaram no Funil de teste do RD 3 deals criados hoje e 1 contato vazio de teste (Teste Caixa A/B, "TESTE
contato reaproveitado (apagar)").

### 2026-10-27 (2) — Lisô Laser sem meta de SDR (V6) e a Bruna como SDR nos negócios dela

Decisão do chefe do Junior: a Xayane não tem mais meta de SDR da Lisô em outubro, mas o que ela fez
na marca continua contando; a Bruna aparece como SDR nos negócios que ela trabalhar, sem virar SDR.

**Metas:** V6 de outubro (`meta_versao` id 20, ativa), cópia da V5 com as etapas de SDR da Lisô "sem
meta" e a Xayane fora do time da marca. Closer da Lisô (Bruna, 1 venda) e as outras 6 marcas
idênticos (md5 conferido). `DB_Metas_Performance` de outubro: 15 → 14 linhas, as 14 iguais às de
antes. Realizado da Xayane na Lisô em outubro igual antes e depois: 80 MQL, 4 SQL, 1 Diag, 1 SAL. A
Configuração das Metas aceita marca sem SDR com as etapas "sem meta", então novembro já nasce assim.
Ativar a V6 reiniciou o contador da distribuição das marcas que seguem a meta (só pesa na
Eletrovias, 50/50).

**Painel:** `vw_deal_ciclo` ganhou a fonte de SDR `distribuicao` (seção 4). 0 diferenças nos 11.204
ciclos ao aplicar; testado com rollback: lead distribuído para a Bruna e sem SDR passa a mostrar
Bruna. SQL: `docs/sql/2026-10-27-liso-sem-sdr-v6-e-sdr-distribuicao.sql`.

**RD Conversas:** o bot "(Lisô Laser) Bot - M1 regiao + CRM" era o fluxo padrão do número da Lisô e
respondia qualquer mensagem fora de atendimento, mexendo na etapa do deal via n8n. Despublicado do
número "Lisô Laser 09" (Publicar no canal → desligar → Salvar), sem excluir: o fluxo segue salvo e os
outros 6 números continuam com o bot deles (conferido pela API). A Bruna não terá usuário no RD
Conversas; ver pendência na seção 8.

### 2026-10-27 — Lisô Laser sem bot e leads novos só para a Bruna; histórico da configuração das cadências

Pedido do Brunno via Junior: tirar o bot da Lisô Laser (cadência só com tarefas manuais) e mandar
os leads novos só para a Bruna, mesmo ela sendo Closer, sem afetar as outras marcas. Antes de mexer,
o Junior pediu histórico de tudo o que muda na configuração das cadências.

**Histórico:** não existia (só `cadencia.templates_historico`, troca de template por marca). Criado
`cadencia.config_historico` (seção 3), com a foto do estado de 27/10 antes das mudanças abaixo.
Testado: UPDATE grava só o campo que mudou, mudança só no `atualizado_em` é ignorada, UPDATE no
histórico é recusado.

**WhatsApp automático da Lisô:** a Lisô usa a cadência 6 ("SDR - Tentativa de Contato", compartilhada
com B2Case, Inpot, Oral Unic, Eletrovias, Viva e IDA) e a 13 (Conexão). Cada dia tem template do bot
(`tipo = template`, Tallos `sent_by: 'bot'`) + "Whats manual" + ligações. Mexer nos passos mudaria as
outras marcas, e desativar os templates da Lisô viraria uma tarefa a mais por dia. Saída: "Liso Laser"
saiu de `cadencia.disparo_controle.marcas_habilitadas` (registro 461 do histórico). Os disparos da Lisô
passam a `pulado` ("marca nao liberada"); ligações, pesquisa e WhatsApp manual seguem. Vale para as 47
execuções ativas da Lisô (46 da Xayane) e para as novas. Efeito colateral: o deal da Lisô não sai mais
sozinho de Novo MQL para Tentando Contato no 1º envio; quem atende move.

**Distribuição:** o time vinha da meta de outubro (Lisô = Xayane 100%) e o `time_proprio` da regra
só valia para marca sem meta. Uma versão nova das metas zeraria o contador de todas as marcas e mudaria
a meta da Xayane. Em vez disso `distribuicao_time_da_marca` passou a dar prioridade ao `time_proprio`
quando preenchido (seção 3) e a regra da Lisô foi publicada em v5 (id 60), igual à v4 com
`time_proprio = Bruna 100%`. Conferido: as outras 11 regras com o mesmo time, peso e contador antes e
depois. Função anterior em `_backup_viewdefs`
(`fn_distribuicao_time_da_marca_pre_time_proprio_prioritario_20261027`). SQL:
`docs/sql/2026-10-27-distribuicao-time-proprio-prioritario.sql`.

**Tela de Distribuição:** o editor dizia que o time próprio "só vale para marca sem meta" e só listava
SDRs (a Bruna não aparecia; reabrir a regra da Lisô mostraria outro nome). Agora o texto explica que o
time próprio vale no lugar da meta, a lista traz todas as pessoas ativas com usuário no RD (SDRs
primeiro, cargo entre parênteses) e quem já está no time continua na lista mesmo se sair do cadastro.
Rótulo da fonte: "time próprio da regra". Build + 879 testes + oxlint; tela não vista renderizada
(exige login de Administrador).

**RD Conversas:** existe a automação "(Lisô Laser) Bot - M1 regiao + CRM" (WhatsApp); os templates da
Lisô têm `flow_bot` apontando para um fluxo. A sessão caiu antes de ver o gatilho dela e se a Bruna tem
carteira e acesso ao canal da Lisô. A Bruna não está em `cadencia.sdr_carteiras`, então a
`conversas-carteira` não põe os contatos dela na carteira dela (ver pendência).

### 2026-10-27 — Detalhe da versão: metas de cada pessoa abertas por marca

Pedido do Junior, em cima da entrada de 26/10: em "Metas por pessoa" ele via só
o peso em cada marca e o total. Agora as tabelas de SDR e Closer têm uma linha
por pessoa × marca (marca, peso e as metas daquela marca) e, quando a pessoa
atua em mais de uma marca, uma linha **Total**. As duas tabelas ficaram uma
embaixo da outra; lado a lado, a do Closer saía cortada à direita.

`DetalhePessoa.marcas` passou a carregar `valores` e `faturamento` de cada marca,
lidos da linha de `linhas_espelho` daquela marca. Nas versões do Hub tudo é
inteiro e as linhas somam o total. Na V1 de setembro (importada da planilha) as
metas são quebradas: a linha da marca mostra o valor com 1 casa (Sarah SQL
30,8 + 27,5 + 15,4) e só o total arredonda pra cima (74), como a Performance.
Pessoa com uma marca só não ganha linha Total, e a linha dela já usa o número
arredondado.

Conferido renderizado com dado real (cópia local sem login, removida): V5 de
outubro, Sarah na Eletrovias 252 / 50 / 30 / 18 e Xayane 253 / 51 / 29 / 19,
somando os 505 / 101 / 59 / 37 do funil da marca; V1 de setembro fechando nos
totais da Performance; 375 px sem rolagem horizontal da página. Build + 916
testes + oxlint.

### 2026-10-27 — Dados Partner corrigidos sem alterar layout

PR286 corrige o PR284 já mesclado, por solicitação de Gabriel: remove a folha adicional e seu
CSS; atualiza os seis indicadores da folha existente. Fonte informada27/10,
janela15/08–19/10 explícita. Consultas semanal/eventos preservadas no mesmo
período por decisão do usuário. Estrutura JSX e estilos idênticos à base;
testes cobrem cards, leitura integral, outras marcas e limites do snapshot.
Sem publicação. A prévia da folha adicional anterior foi superada.

### 2026-10-27 — Funil do SDR na Performance ganha a caixa de No-show

Pedido do Junior: o funil MQL → SAL da aba Performance › SDR não mostrava No-show.
Entrou a mesma caixa tracejada da Visão Macro, saindo logo depois do SQL. O número
é `strip.noShow` (`countStageEvents(eventos, 'No Show', …)`), o mesmo do card
"SQL → No-show", então funil e conversão batem. O clique abre o popup de deals pela
mesma `dealsInStage(…, 'performance')` das outras etapas do funil. Diferença
conhecida: a caixa da Visão Macro conta pela data de No Show na linha do deal
(`countStage`), a da Performance conta por evento, como o resto da página.

Verificado: `npm run build` + `npx vitest run` (858 testes) em worktree fora do
OneDrive. App exige login, não visto renderizado.

### 2026-10-27 — Limpeza da cadência encerrava a execução recém-criada (snapshot atrasado)

Achado na conferência de 27/10 depois do incidente de 26/10 (entrada abaixo). O Ingresso cria a
execução assim que o RD avisa a mudança de etapa, mas o `deal_snapshot` leva alguns minutos para
mostrar a etapa nova; a Limpeza (n8n, a cada 15 min) lia `cadencia.v_execucoes_a_encerrar` com o
snapshot antigo e encerrava a execução que acabou de nascer como `saiu_da_etapa`. Em 30 dias, **88
execuções encerradas em menos de 1 h sem o deal ter mudado de etapa**: 81 da cadência 13 (Conexão,
113 de 244 encerradas em até 30 min), 4 da 3 (Legacy) e 3 da 6 (SDR, que corta o WhatsApp). A
reconciliação das 06h recolocava o lead no dia seguinte; perdia-se o dia de tarefas. Caso de
27/10: deal Eletrovias entrou em Conexão às 09h09, execução criada 09h09, encerrada 09h15.

**Correção (view, sem mexer no n8n):** `saiu_da_etapa` não vale enquanto a execução tem menos de 1 h
**e** o snapshot é mais velho que ela (`data_atualizacao < criado_em − 2 min`). Snapshot já
atualizado fica com `data_atualizacao` ≥ criação (o Ingresso cria tarefas no RD logo depois, o que
mexe no `updated_at`), então quem saiu de verdade continua sendo encerrado; o atraso máximo é 1 h.
`deal_fechado` segue sem trava. SQL em `docs/sql/2026-10-27-cadencia-limpeza-trava-snapshot.sql`;
versão anterior em `_backup_viewdefs` (`cadencia.v_execucoes_a_encerrar_pre_trava_snapshot_20261027`).

### 2026-10-26 — Cadência: reconciliação diária morria desde a migração de funis; leads sem 1º WhatsApp

Junior viu leads parados em SDR / Novo MQL sem a mensagem do bot (achou que fosse o Supabase
de Expansão, com a fatura atrasada; **não foi**: espelho, wf_5, distribuição e disparador
rodaram o fim de semana inteiro).

**Duas falhas em cadeia:**
- **17 deals criados com o disjuntor de webhooks desligado** (janelas da migração: 23/10 22h →
  24/10 09h e 24/10 20h–21h; 15 em Novo MQL e 2 que o bot passou pra Interesse Reunião)
  nunca passaram pelo Ingresso. Nada falhou: o webhook foi descartado de propósito e a
  **reconciliação das 06h** deveria pegá-los ("enrola quem não tem execução").
- **A reconciliação morria.** O nó "📥 Buscar Deals Ativos" listava no RD **todos** os deals de
  cada par funil+etapa (abertos e fechados) e filtrava no código. A migração pôs ~2.500 deals
  perdidos nas etapas do SDR (Novo MQL foi de ~280 para 1.885 deals): a listagem passou de
  ~6,8 mil para ~9,3 mil deals (~58 MB, 76% em campos personalizados) e o n8n caía. Sexta
  (rodada 64) não fechou e hoje (65) morreu na listagem: **nenhuma mensagem/tarefa do dia foi
  criada para quem já estava na cadência**.

**Correção (n8n, workflow "Cadência - Reconciliação Diária das Tarefas", `ncKVw09sUgIg04FUaMuqP`):**
v2.5 do nó Buscar: `closed_at=false` na listagem do RD (só abertos: 800 deals em vez de 9,3 mil;
busca de ~3 min para 49 s) e cada deal guarda só o que a rodada usa (campo personalizado vira
`{id, label, value}`). A v2.4 (só o filtro) rodou manualmente e travou o n8n no meio (o disparador
parou de 10h06 a 10h22). JSONs no Downloads do Junior (carregam chaves, **nunca** no repo).
Rodada 66 (v2.4, interrompida) foi fechada à mão como `concluida` para a trava de 2 h não
barrar a nova. Rodada 67 (v2.5, manual, 10h31–11h17) fechou sozinha: 800 deals, 1.446 tarefas e
~340 WhatsApps do dia (o que já tinha passado da hora saiu na hora; o resto às 14h, horário do
passo), 5 perdidos por fim de régua. A execução das 06h de 26/10 no n8n deu "Error in 5m 1s":
estouro do tempo-limite de nó de código.

**Recuperação:** os 17 órfãos entraram na cadência com dia 1 = hoje (6 tarefas cada) e 16
receberam o 1º WhatsApp entre 10h22 e 11h04 (1 lead do Odonto Legacy sem telefone no RD); 2
leads com o 1º WhatsApp em `erro` no Tallos (23/10 429, 25/10 404) voltaram para a fila e
saíram. Um lead criado às 11h02 pela distribuição (no meio da rodada) não passou pelo Ingresso:
execução + 1º WhatsApp inseridos à mão (`cadencia_execucoes` 3396, disparo 6450, mesmo formato da
reconciliação; as tarefas de ligação do dia 1 entram na rodada de 27/10). Em Novo MQL ficam só 3
leads sem telefone e 2 que o RD não deixa mover para Tentando Contato por falta de Cidade/Estado
(`cadencia.mover_etapa_log`, tarefa para a SDR já criada). O bot do Odonto Legacy no RD Conversas
devolvendo deal ao funil antigo é da sessão da migração (entrada própria).

**Fica:** disparos em `erro` de 20–21/10 (rajada de 429 do Tallos) não são reenviados por ninguém;
o lead da Viva `6ad7666e…` tem 400 em todos os envios (telefone inválido, provável).

### 2026-10-26 — Revisão da migração no RD; bot do Legacy devolvia o lead ao funil antigo

Revisão pedida pelo Junior na segunda-feira. Os 2.792 deals migrados seguem no SDR/Closer com
status, fechamento e dono iguais ao backup; nenhum reaberto. Nos funis antigos só sobraram os 31
deals de teste (Inpot 6, Lisô 25); Get It, Rota's e Oral Unic estão vazios.

**Achado: o bot do WhatsApp do Odonto Legacy no RD Conversas move o deal pelo ID de etapa do funil
antigo.** A Renata Brito (`6adf3c131dfbb300209c89d7`) nasceu certo no SDR / Novo MQL às 08h40,
recebeu o 1º WhatsApp da cadência 3 e, 1 min depois, foi parar em "Contato Efetivo" do funil
Odonto Legacy (`6a22e058892e160021c1700c`). A Limpeza encerrou a cadência dela às 09h00 e fechou
as 6 tarefas do dia 1. Todo lead do Legacy que responder vai pelo mesmo caminho até o bot ser
reapontado para as etapas do SDR (pendência na seção 8).

**Renata devolvida (10h31):** execução 3366 da cadência 3 reaberta **antes** do movimento (o
Ingresso, com reentrada `reinicia`, criaria o ciclo 2 e reenviaria o 1º WhatsApp), deal movido para
SDR / Contato Efetivo pela `migrar-funis` (linha `onda = 'avulso_20261026'` em
`_migracao_funis_plano`, com exclusão preventiva da passagem lateral) e as 6 tarefas reabertas pela
ação nova `reabrir_tarefas` (Edge Function v5). Conferido no RD depois da Limpeza das 10h45:
etapa, dono Sarah, SDR Responsável, tarefas abertas e só 1 WhatsApp enviado.

**Outros efeitos da migração, tratados na sessão "Leads parados em Novo MQL sem mensagem":** a
Reconciliação das 06h pedia ao RD todos os deals das etapas da cadência (abertos e fechados) e
morreu com os ~2.500 perdidos que a migração pôs no SDR; o Junior importou a v2.4 (só abertos).
Com o disjuntor desligado nas ondas, ~17 leads criados naquelas horas não passaram pelo Ingresso;
a Reconciliação de 26/10 os está enrolando.

**Bot reapontado (11h20, com o Junior).** O bot "(OdontoScale) Bot - M1 regiao + CRM" do RD Conversas
(fluxo `6a68e9f4fe5b930c094ce061`) não guarda ID de etapa: os blocos de requisição chamavam webhooks
do n8n da We Scale exclusivos do Odonto (`mover-crm-contato-efetivo-odonto`,
`mover-para-interesse-reuniao-os`, `mover-crm-desqualificado-odonto`), e é dentro desses workflows que
estão as etapas do funil antigo. Os bots das outras marcas (conferido no da Lisô) chamam os genéricos
`mover-crm-contato-efetivo`, `mover-crm-interesse-reuniao` e `mover-crm-desqualificado`, que já movem
no SDR. Os 6 blocos do bot do Legacy passaram para os genéricos, com o mesmo cabeçalho (nome +
telefone; no "interesse reunião" `periodo: "breve"` no lugar de `motivo: "interesse-reuniao"`, igual
ao da Lisô). Salvo e conferido recarregando o editor. Desde a migração só 2 deals entraram em funil
antigo, os dois do Legacy por esse bot; nenhuma outra marca.

**2º caso (Barbara, `6ada0e3e46e91c0001bff942`):** recebeu o WhatsApp do Dia 3 às 10h40, clicou em
"Quero começar" e o bot a levou ao Contato Efetivo do funil antigo; a Limpeza das 11h00 encerrou a
execução 3143 e fechou 15 tarefas abertas (Dia 1, Dia 2 e Dia 3). Devolvida para SDR / Contato Efetivo
às 11h24 pela `migrar-funis` v6, que ganhou `?tabela=avulso`: lê `_migracao_funis_avulso` (mesmo
formato do plano, que só aceita 1 linha por deal e já tinha a da onda 1). A Limpeza das 11h30 encerrou a
execução de novo (o espelho só gravou a etapa nova depois dela); às 11h33, com o snapshot já no SDR,
execução reaberta e as 15 tarefas reabertas com `reabrir_tarefas` (15/15 conferidas por GET). Cuidado que vale para qualquer devolução: reabrir a execução
**antes** de mover (o Ingresso com reentrada `reinicia` abriria ciclo 2 e reenviaria o 1º WhatsApp) e
reabrir as tarefas só **depois** de o espelho registrar a etapa nova (senão a Limpeza fecha de novo).

**Funis antigos apagados no RD (26/10, pelo Junior).** Get It, Rota's, Oral Unic e Lisô Laser
(com os 25 testes), Inpot (era o funil padrão da conta e o RD recusava apagar: o padrão passou para o
SDR antes) e Odonto Legacy (depois de a automação "OdontoScale > CRM (Limpo)" ser reapontada para
SDR / Novo MQL). Conferido pela API: ficaram SDR, Closer, Avaliadores, Prospecção Ativa, Busca de
Ponto, Repasse, Scale Partner, Beauty Connection e Funil de teste. O banco não depende de os funis
existirem no RD: `rd_funis_etapas` (mantida à mão, nada a apaga) guarda os nomes que o histórico usa,
então essas linhas ficam.

**Verificação a fundo antes de apagar.** Checksum `verif_20261026_ref24` e `verif_20261026_ref23`
contra `onda1_antes` (`migracao_funis_diff`): todos os meses anteriores a outubro idênticos; os
relatórios de 22/10 (`relatorio_expansao_metricas` dia e mês, `relatorio_sdr_marcas`) idênticos byte
a byte; em outubro, cada passagem nova corresponde a um evento ingerido depois da foto (105 negócios
novos, 17 perdas reais, 1 troca de marca feita no RD). Nenhum dos 1.838 ocultos aparece em
`vw_funil_vendas`, `vw_funil_etapas_v2` ou `vw_marketing_funil`. Os 984 da onda 1 que estão no backup seguem com status,
dono, marca e Fonte Macro iguais ao backup. Relatório para decidir o que liberar dos ocultos (lê o banco
ao vivo): https://claude.ai/artifact/Qn1S24XRqq9b1h2A3tzfn4 — os 31 testes já foram apagados no RD, o
funil descontinuado (663) e Get It/Rota's (marcas fora do dashboard) não devem ser liberados.

### 2026-10-26 — Configuração das Metas: cada versão abre os detalhes

Pedido do Junior: pra analisar uma versão publicada, o único jeito era "Criar
revisão a partir desta", que abre a montagem de uma versão nova. Agora cada
linha da lista de versões tem uma seta (clicar no título também serve) que abre,
só pra leitura, três blocos:

- **Funil por marca:** MQL, SQL, Diagnóstico, SAL, Oportunidade, Vendas, taxa de
  franquia, faturamento e Ligações. Embaixo de cada meta, a conversão pra etapa
  da direita (Ligações: pro SQL), e "fixo" quando o número foi digitado à mão.
  Linha de total com as somas, ticket médio ponderado e a conversão só das marcas
  que têm as duas pontas.
- **Metas por pessoa:** SDR e Closer, somadas entre as marcas, com o peso da
  pessoa em cada marca. Versão importada da planilha (setembro) não mostra peso:
  a divisão veio pronta.
- **Semanas:** dia da virada e vendas de cada marca por semana, quando a versão
  distribuiu.

De onde vem cada número (`src/lib/detalheVersaoMeta.ts`, puro, 9 testes): o
funil é reconstruído da configuração gravada (`buscarEstadoVersao` +
`rascunhoDeVersao` + `calcularFunil`, o mesmo cálculo da montagem); as metas por
pessoa vêm de `meta_versao.linhas_espelho`, que é o que a versão grava em
`DB_Metas_Performance` ao ser ativada (`VersaoMeta.linhasEspelho`, novo). A
configuração é buscada ao abrir e guardada em memória, já que versão publicada
não muda.

Conferido contra o banco em todas as 6 versões: em outubro (V1 a V5) o funil de
cada marca bate exatamente com a soma das metas por pessoa gravadas. Em setembro
(V1 importada) só difere no arredondamento, porque a planilha tinha metas
quebradas (Inpot SQL 67,1 aparece como 68, como no resto do dashboard). Visto
renderizado com dado real numa cópia local sem login (V5 de outubro e V1 de
setembro), em 1024 px e 375 px, sem rolagem horizontal da página. Build + 824
testes + oxlint.

### 2026-10-24 (2) — Migração dos funis de marca, onda 2: Inpot, Lisô Laser, Get It, Rota's e Oral Unic (noite de 24/10)

Mesma mecânica da onda 1, das 20h08 às 23h02 de 24/10 (sábado). **1.807 deals**: os 663 abertos
viraram perdidos com o motivo **"Funil descontinuado"** antes de mover (decisão do Junior) e os
1.807 foram para SDR/Closer pela tabela de mapeamento; todos estão em `dashboard_deal_oculto`
(1.838 ids), então **nenhum entra no dashboard, nas páginas de Marketing nem no relatório diário**
até o Junior liberar lote a lote (`liberado_em`). Checksum antes × depois: só 2 leads novos da
noite, zero efeito da migração. Nos 5 funis sobraram só os 31 deals de teste (Inpot 6, Lisô 25).

**Dois achados do RD que obrigaram ajustes na Edge Function (v3 e v4):**
- O RD valida os campos obrigatórios do deal em **qualquer** PUT: a perda em massa falhou com
  422 `deal_required_custom_fields` nos 663 abertos (sem Marca/Cidade/Estado/Fonte Macro). A ação
  `perder` passou a mandar os mesmos campos do plano junto com `win: false`.
- As etapas do Closer exigem "Closer responsável" e a etapa No Show do SDR tem **questionário
  obrigatório** (a API recusa o PUT sem resposta). 61 deals de etapas do Closer receberam
  Closer responsável = dono quando ele é opção do campo (Paula, Jéssica, Douglas), senão
  **"Não identificado"** (opção nova no campo, 29 deals: dono Xayane ou "Rouglas"); 16 perdidos do
  No Show da Inpot foram para SDR / Contato Efetivo em vez do No Show. Falha 4xx definitiva sai da
  fila (`onda2_falha`) em vez de ser repetida a cada lote (`migracao_funis_proximo_lote`).

Os campos preenchidos pelo plano geraram eventos `mudanca_fonte_macro` (1.651) e `mudanca_marca`
(1.400) nesses deals, todos ocultos. 4 passagens históricas de set/26 do funil Inpot foram
reingeridas pelo espelho (mesmo fenômeno da onda 1) e ficam: são história real e os deals estão
ocultos. A cadência 3 (Legacy) seguiu intacta e ganhou 4 leads novos do Legacy durante o sábado
pelo caminho novo (regra v3 → SDR / Novo MQL → Ingresso → Disparador).

**Fica para o fechamento (Task 8):** SQL consolidado em `docs/sql/`, relatório por lote para a
liberação, commit da Edge Function v4 e destas notas, e as tarefas manuais do Junior no RD
(apagar os 6 funis vazios depois dos 31 testes, reapontar/desativar "OdontoScale > CRM (Limpo)",
remover as opções antigas de "Closer responsável" e a opção "Não identificado" quando os lotes
forem liberados, avisar o TI sobre os ~2.800 webhooks).

### 2026-10-24 — Migração dos funis de marca, onda 1: Odonto Legacy no SDR/Closer (madrugada de 23→24/10)

Pedido do Junior (23/10): levar todos os deals dos funis Inpot, Lisô Laser, Get It,
Rota's, Odonto Legacy e Oral Unic para SDR/Closer **sem mudar número nenhum** no
dashboard, nas páginas de Marketing nem no relatório diário. Desenho em
`docs/superpowers/specs/2026-10-21-migracao-funis-legados-design.md`, plano em
`docs/superpowers/plans/2026-10-23-migracao-funis-legados.md`.

**O que entrou na onda 1 (Legacy, 01h36–09h33 de 24/10):** 969 deals do plano + 16
achados fora do plano (15 perdidos invisíveis e 1 lead novo de 23/10 20h11) = **985
deals**; o funil Odonto Legacy ficou com 0 deals. Status, `closed_at`, dono e Marca
iguais ao backup (0 diferenças); 1 `mudanca_funil` por deal; 0 passagem lateral de etapa
(a Edge Function `migrar-funis` grava a exclusão preventiva em
`deal_eventos_excluidos_manualmente` antes de o espelho ler o histórico); 0 escrita das
automações de troca de dono, 0 WhatsApp. Checksum antes × depois
(`migracao_funis_checksum`/`migracao_funis_diff`): só drift de deals novos da madrugada,
troca de id de etapa na bateria "atual" com o mesmo total, e dois efeitos aceitos e
registrados no ledger: o deal Oral Unic `6ad8d76ed9491c000175e4d1` (estava na "Reunião
Agendada" do Legacy) passa a contar SQL no modo Atual (4→5), e 1 perdido do Legacy ganhou
SDR Sarah Padilha ("Sem SDR" 9→8).

**Como foi feito.** Disjuntor de webhooks desligado (`webhook_controle.habilitado=false`),
cron do `REFRESH` da matview suspenso e recriado (jobid 1 → **12**), lotes de 55 pela
Edge Function `migrar-funis` (`PUT /deals/:id` com `deal_stage_id` + campos obrigatórios
da etapa, GET de confirmação, exclusão preventiva). Depois do 3º lote os lotes passaram a
ser disparados por `pg_cron` com `migracao_funis_proximo_lote(acao, onda, max, job)`, que
só dispara com nenhum request `migrar-funis` na fila do `pg_net`, resposta do anterior já
gravada e nada aplicado nos últimos 25 s (a função não reserva linha; 2 lotes simultâneos
repetiriam deals). Log em `_migracao_funis_disparo_log`.

**Cadência e distribuição (Task 5, 21h50 de 23/10):** a cadência 3 (Legacy) só trocou de
endereço — `cadencia_etapas` 7/8/27 → SDR / Novo MQL · Tentando Contato · Contato
Efetivo, condições 14/15 reapontadas, condição nova 197 `Marca = Odonto Legacy`,
`mover_no_disparo_de/para` = Novo MQL → Tentando Contato; régua, templates e WhatsApp
intactos (85 execuções seguiram ativas). A cadência 13 ("Conexão — Funis SDR e Prospecção
Ativa") ganhou a condição 198 `Marca ≠ Odonto Legacy`: ela não tinha filtro de marca e
enrolaria os 16 Legacy abertos em Conexão (achado no teste de 23/10). Regra de distribuição
do Odonto Legacy v3 (id 59): cria no **SDR / Novo MQL**; o 1º lead já chegou assim na
madrugada. Backup das linhas em `_migracao_funis_backup_cadencia_20261023`.

**Três consumidores filtram funil pelo NOME e precisaram de ajuste para o número não mudar:**
- `vw_marketing_funil` (hook `useVendasFunil` das páginas do Gabriel filtra
  `funil IN (SDR, Closer, Prospecção Ativa, Odonto Scale)`; o Legacy estava **fora** dessas
  páginas desde o rename de 21/09): deal migrado mostra `funil = _migracao_funis_plano.funil_origem`.
  Lead novo do Legacy nasce no SDR e **passa a aparecer** no CRM da Visão Geral/S&OP.
- `relatorio_expansao_metricas` (funis `SDR/Closer/Odonto Scale` por nome): a CTE `lig`
  ignora ligações de deal migrado feitas antes de 24/10 04h30Z (senão o MTD de outubro
  ganhava +2.050 ligações); passagens seguem pelo nome do funil do evento. Conferido para
  22/10: dia 521/4/10/2 e MTD 10.926/102/58/34/9, iguais ao pré-migração.
- 2 passagens históricas do Legacy (set/26 e mai/26) que o banco nunca tinha e o espelho
  ingeriu ao reler o histórico foram removidas (backup em
  `_migracao_funis_backup_eventos_20261023`) e bloqueadas em
  `deal_eventos_excluidos_manualmente`. Liberar = apagar as 2 exclusões.

Backups das definições anteriores em `_migracao_funis_backup_viewdefs_20261024`.
**Onda 2** (1.807 deals dos 5 funis de marca; 663 abertos viram perdidos "Funil
descontinuado" antes de mover; todos entram ocultos em `dashboard_deal_oculto`) agendada
para a noite de 24/10. Fechamento (SQL em `docs/sql/`, relatório por lote, pendências do
Junior no RD) fica na Task 8.

### 2026-10-22 — Receita dividida entre We Scale e marca (repasse versionado)

Pedido do Junior: em algumas marcas só parte da taxa de franquia fica com a We
Scale (Oral Unic, B2Case, Lisô Laser e Viva 100%; Inpot 60%; Eletrovias 70%).
Venda de R$ 100 mil na Inpot = taxa R$ 100 mil, We Scale R$ 60 mil, marca
R$ 40 mil. E as % mudam com o tempo sem poder reescrever o passado.

**Banco (Expansão):** `repasse_taxa_versao` + `repasse_taxa_marca` (imutáveis por
trigger, RLS sem policy), RPC `publicar_repasse_versao` (só `service_role`, exige
vigência depois da última versão e motivo), view `vw_repasse_taxa`. V1 com as %
acima, valendo desde 01/01/2025. Edge Function nova `gravar-repasse`
(`verify_jwt` desligado, valida sessão do Marketing + `acao.repasse-editar`). SQL:
`docs/sql/2026-10-22-repasse-taxa-franquia.sql`. Regra na seção 4.

**Onde aparece:** Visão Macro (card "Receita no período" com We Scale/Marcas
embaixo; card novo "We Scale × Marcas" ao lado da Meta, com quebra por marca;
popup da receita com colunas We Scale e Marca por venda) e Performance › Closer
(card "Receita gerada"). Configuração na aba nova "Repasse das taxas" de
Configuração das Metas: o que vale hoje, histórico com o que cada versão mudou e
o período de vendas que cada uma cobre, e "Nova versão". Metas, tabela de
Closers, Campanha de Metas e Análise de Perda seguem na taxa cheia.

Verificado: build + 814 testes (8 novos em `repasse.test.ts`) + oxlint; visto
renderizado com dado real numa rota de prévia sem login (fora do commit):
out/26 Inbound R$ 597.858 = We Scale R$ 424.848 + marcas R$ 173.010, igual ao
SQL, marca a marca (Eletrovias 324.450/139.050, Inpot 50.940/33.960).

Depois do deploy o Junior confirmou Odonto Legacy, Scale Partner e Instituto
do Autismo em 100% We Scale. As três entraram na V1 (`Odonto Scale`, `We Scale`
e `Instituto do Autismo`, os nomes canônicos). INSERT direto, porque o trigger
só barra UPDATE/DELETE e o valor efetivo já era 100%; nenhum número mudou.

### 2026-10-20 (6) — Consulta paginada tenta de novo quando o banco falha

Pedido do Junior. A 1ª página de `vw_funil_etapas_v2` (a que também pede
`count=exact`) às vezes estoura o `statement_timeout` de 3 s do role anon
(`57014`, 500 no PostgREST): 2 vezes em 24h em produção (~0,15% das chamadas),
uma delas às 14:47 de 20/10. O hook não repetia, então cards por evento e funil
ficavam zerados até recarregar. Pode ter sido o "deu problema no dash?" do chefe.

`buscarTodasPaginas` (`paginacao.ts`) agora tenta cada página até 3 vezes
(`tentativas`), com pausa de 800 ms × repetição (`pausaMs`). Na 1ª página a
repetição vai sem a contagem, que é a parte pesada, e a paginação segue em
lotes. Exceção na busca também é repetida. Vale para os três hooks que usam a
função: `useFunilEventos`, `useFunilVendas` e `useReunioesCloser`. Só depois de
3 falhas seguidas o erro chega à tela.

Verificado: 775 testes (6 novos em `paginacao.test.ts`) + build + oxlint; e na
tela com dado real, forçando 500 nas 2 primeiras chamadas de eventos: a 3ª deu
certo, a carga seguiu e os cards fecharam com os mesmos números da carga sem
falha (set/26, safra: SQL 134, Diagnóstico 74, SAL 36).

### 2026-10-20 (5) — Tabelas de SDR e Closer fecham com os cards

Pedido do Junior, na sequência da (4): a tabela por pessoa da Performance tem que
somar o mesmo que o card. Antes ficavam de fora: negócio sem SDR/Closer, pessoa
atuando fora do cargo do cadastro (Vanessa e Sarah como Closer, Bruna, Jéssica e
Douglas como SDR) e nome fora do cadastro de SDR/Closer (Alberto Faria, gestor
inativo; "Gabriel Limas" num negócio de teste). E com "Deals criados no
período" a coluna de vendas olhava a data da venda, não a safra do MQL como o
card.

Agora: "Sem SDR"/"Sem Closer" (sem posição, por último), pessoa ativa fora do
cargo pelo nome (só com número no período), e "não é do time" passou a ser
"não está ativo no cadastro" em todo o dashboard (`equipeAtiva` no lugar de
`nomesInativos`; `useRosterVendas` lê o cadastro inteiro). Isso joga Alberto e
nomes fora do cadastro em "Ex-integrantes", e tira esses nomes dos filtros, do
MeetRox, da Perda por responsável e do mini-gráfico dos pop-ups. Venda da
tabela usa `matchesStage(…, 'Fechamento', …)`, a mesma trava do card.

Cards, funil, conversões e totais nunca dependeram disso: sempre contaram todo
negócio, com ou sem responsável. Só a tabela por pessoa deixava parte de fora.

Verificado na tela com dado real (cópia de prévia sem login), coluna a coluna,
tabela = card: out/26 SDR 754/79/43/29 e Closer 43/29/8/7/R$ 378,5 mil; set/26
Closer 92/55/32/13/R$ 661,9 mil; set/26 com "Deals criados no período" Closer
74/36/14/9/R$ 272,7 mil e SDR 1.345/134/74/36. Build + 771 testes + oxlint.

**Visto no caminho:** a 1ª página de `vw_funil_etapas_v2` volta 500 de vez em
quando. Corrigido na entrada (6).

### 2026-10-20 (4) — Quem saiu do time volta pra soma, numa linha "Ex-integrantes"

Correção da entrada (3), pedida pelo Junior: os números de quem saiu têm que
continuar na soma; só o nome não pode aparecer. A (3) tinha tirado a pessoa
inteira, e em outubro isso mudou números que o chefe notou ("outubro tá
diferente?"): saíram da tabela de Closers 1 Diagnóstico e 1 SAL do Aurélio, e
da "Perda por responsável" as 3 perdas dele em etapa de Closer.

Agora quem saiu entra numa linha só, "Ex-integrantes", com os números e a meta
somados, sem posição no ranking, por último, e que some quando está zerada
(regra na seção 4). Vale nas tabelas SDR/Closer e no popup por pessoa dos
cards da Performance, na tabela "Por Closer" do MeetRox, na "Perda por
responsável" e no mini-gráfico "Por SDR/Por Closer" dos pop-ups de deals. A
tabela de negócios dos pop-ups segue com o nome nas colunas SDR e Closer. A
soma das tabelas volta a ser a mesma de antes da (3). A diferença que sobra
entre tabela e card (set/26: 2 vendas; out/26: 4) já existia: venda do Scale
Partner sem Closer e a venda da Vanessa Daniel como Closer (cargo SDR).

Junto: o popup de "Perda por responsável" usava `key={r.nome}`, que repetia
depois da separação por camada (Bruna SDR e Closer); agora a chave é camada +
nome.

Visto em produção, sem relação com a mudança: às 14:47 de 20/10 a primeira
página de `vw_funil_etapas_v2` voltou 500 pra um usuário do dashboard. Nesse
caso os cards e o funil por evento ficam zerados até recarregar ou até o
polling de 5 min.

Verificado: build + 768 testes + oxlint sem aviso novo, e visto renderizado com
dado real (cópia de prévia sem login): set/26 Closers com "Ex-integrantes" Diag
6, SAL 2, COF 4, 1 venda R$ 69,9 mil (meta R$ 247,7 mil); out/26 "Ex-integrantes"
Diag 1, SAL 1 e, na Perda por responsável, Closer 3; pop-up de Fechamentos de
set/26 com a barra "Ex-integrantes 1" e "Aurélio Briano" na coluna Closer.

### 2026-10-20 (3) — Quem saiu do time some das tabelas, gráficos e filtros por pessoa

Pedido do chefe do Junior: a tabela de Closers da Performance mostrava Rômulo,
Aurélio Briano e Giullia com tudo zerado em outubro. A tabela criava uma linha
pra qualquer pessoa do cadastro com algum negócio na base, e ninguém lia
`nome_cargo_foto.ativo` (já `false` pros três, e pra Danilo e Cristhian
Stefanes).

Regra nova na seção 4. Onde vale: tabelas SDR/Closer da Performance (e o popup
por pessoa dos cards, que lê as mesmas linhas), tabela "Por Closer" do MeetRox
(a linha Total e os cards seguem com tudo; o "N closers" dos cards conta só o
time), "Perda por responsável" da Análise de Perda e as opções de SDR/Closer da
barra na Visão Macro, Performance, Análise de Perda e Linha do Tempo. Fica de
fora: lista de negócios e mini-gráficos "Por SDR/Por Closer" dos pop-ups
(detalhe do negócio, onde o nome vale) e a Campanha de Metas (piloto = quem tem
meta no mês; em outubro só gente ativa tem meta).

(Desfeito na entrada (4): os números de quem saiu voltaram pra soma.) Efeito: a soma das linhas pode ficar abaixo do card. Set/26: card Fechamentos
13, tabela 10 (Aurélio fora). Out/26: card 7, tabela 3, mas aqui nenhuma é de
quem saiu: 3 vendas do Scale Partner sem Closer e 1 da Vanessa Daniel (Odonto
Legacy, cargo SDR, nunca entrou na tabela de Closers).

**Junto, bug antigo da "Perda por responsável":** a lista agrupava só pelo nome
e usava a camada do primeiro negócio. A Bruna, com perdas como Closer e como
SDR (negócios que voltaram pro No Show com ela de SDR), aparecia numa linha só
"SDR 21" e sumia da aba Closer. Agora é uma linha por pessoa e camada: set/26
Bruna Closer 11 e SDR 10.

Verificado: build + 766 testes (7 novos) + oxlint sem aviso novo, e visto
renderizado com dado real (rota sem login só numa cópia de prévia): out/26
Closers = Jéssica, Bruna, Douglas, Thaina, Paula; set/26 sem Aurélio na tabela,
no MeetRox (R1 total segue 61) e no filtro de Closer; Perda por responsável de
set/26 sem Aurélio e Rômulo (3 perdas de Closer cada).

### 2026-10-20 (2) — Login ganha "Esqueci minha senha"

Pedido do Junior. Link "Esqueci minha senha" ao lado do rótulo Senha no login
(leva o e-mail já digitado) → tela nova **`/esqueci-senha`**
(`src/pages/EsqueciSenha.tsx`), que chama `supabase.auth.resetPasswordForEmail`
no Supabase de **Marketing** com `redirectTo = <origem>/definir-senha`. O link do
e-mail cai na `/definir-senha` que já existia pro convite (`linkAuth.tipo =
'recovery'` abre a sessão e a tela pede a senha nova; `RedirecionaLinkDeEmail`
cobre o caso de o Supabase devolver pra Site URL em vez de `/definir-senha`).

- Confirmação é **sempre a mesma**, exista a conta ou não (o Supabase já responde
  200 pra e-mail sem conta): a tela não revela quem tem acesso.
- Erros em `mensagemErroRecuperacao` (`src/lib/recuperarSenha.ts`, testado):
  limite de envio (429 / `over_email_send_rate_limit`) pede pra esperar; falha de
  rede; resto genérico.
- Link expirado/usado na `/definir-senha` agora oferece "Pedir link novo" além de
  "peça outro convite ao administrador".
- Conta desativada no controle de acessos continua sem entrar: o Supabase pode
  mandar o e-mail, mas o usuário segue `banned` e o `PortaoDeAcesso` desloga.

Sem mudança de banco nem de Edge Function. Verificado: `npm run build` + `npx
vitest run` (722 testes, 4 novos) + oxlint, em worktree fora do OneDrive; telas
vistas no navegador com a chamada ao `/recover` interceptada (sucesso, 429 e link
expirado), sem disparar e-mail real. **Não testado de ponta a ponta com e-mail de
verdade.** Se o link cair na página errada, conferir em Auth → URL Configuration
do Supabase de Marketing se a Site URL é o domínio do dashboard e se
`/definir-senha` está em Redirect URLs (pendência da seção 8).

### 2026-10-19 (4) — Distribuição nas 10 marcas e caixa reserva contra queda

Continuação da (3), mesmo dia. **Viradas:** Scale Partner 14h00 (regra id 55), Beauty
Connection 14h01 (56), IDA 14h02 (57, barreira passou a ler `cf_capital_text`, o campo da
automação antiga) e Odonto Legacy 14h10 (58). Nas três primeiras a automação antiga foi
desativada. No Odonto Legacy, a `odontolegacy_multistep` foi **editada** (autorização do
Junior) e ficou só com a tag `converteu_odonto_legacy_consultoria`; a regra cria o deal e a
tarefa "Novo Lead" (ligação, 1 h). Ao reativar, o RD passou de novo os 278 leads que já tinham
convertido nesse evento: efeito só na tag.

**Caixa reserva** (seção 3): o 2º webhook + a caixa no Supabase de Marketing (OK do Gabriel;
projeto novo de US$ 10/mês descartado pelo Junior) + o repasse em Expansão + a chave de
conversão repetida em `distribuicao_processar`. Teste de ponta a ponta no funil de teste:
conversão só na caixa virou deal no repasse; conversão nos dois caminhos virou 1 deal só.

Conferido com lead real: Eletrovias 12h10 (deal da Xayane, COF, anotação, 7 tarefas de
cadência) e B2Case 13h48 (deal do Thiago, COF, anotação, cadência; o lead já agendou reunião).

### 2026-10-19 (3) — Distribuição de leads em produção em 6 marcas

Pedido do Junior: tirar do RD o rodízio 1:1 e distribuir os leads pelo peso da meta.
Na virada de cada marca, a automação antiga "<marca> > CRM (Limpo)" do RD Marketing foi
**desativada** e a regra da marca publicada em `ativo` no mesmo minuto (menos de 1 s
entre as duas). Eletrovias às 11h43 (regra v4, id 49); B2Case 13h36 (v5, id 50), Inpot
13h37 (v4, 51), Oral Unic 13h37 (v4, 52), Viva 13h37 (v4, 53) e Lisô 13h38 (v4, 54).
Desde a virada, a função `distribuir-lead` cria o deal no RD CRM e registra a conversão
`cof_<marca>` no RD Marketing (API key no Vault, `rdmkt_api_key`).

**COF:** decisão do Junior. Uma automação nova por marca, "<Marca> > COF
(distribuição)", disparada pela conversão `cof_<marca>`, só para leads novos e
repetível (a COF vai de novo na reconversão). Ela manda o mesmo e-mail de antes e põe a
mesma anotação no deal, porque o passo "anotação" do RD anota a negociação mais recente
do lead. Por isso as regras dessas marcas ficam com `nota_deal` vazio. Levantamento
das automações em `docs/superpowers/specs/2026-10-19-automacoes-rd-marketing-levantamento.md`.

**Banco:** `distribuicao_regra.conversao_cof`, `nota_deal` e `tarefa`;
`distribuicao_atribuicao.cof_enviada_em`, `cof_erro` e `extras_erro`; RPCs
`distribuicao_marcar_cof` e `distribuicao_marcar_extras`; tabela
`distribuicao_evento_ignorado` + view `vw_distribuicao_eventos_ignorados` (conta
conversões de identificador sem regra). Tudo em `docs/sql/2026-10-16-distribuicao-leads.sql`,
blocos 13 a 15.

**Metas:** V4 de outubro (id 17) ativa, com a Eletrovias em Xayane 50 / Sarah 25 /
Thiago 25. As outras marcas ficaram idênticas à V3 (conferido por md5). Nas outras 5
marcas o time tem 1 SDR só (B2Case Thiago, Inpot e Lisô Xayane, Oral Unic e Viva Sarah).

**Tela:** aba Distribuição de Leads abria Saúde da Marca pelo menu (PR #251, corrigido);
registro de leads paginado no banco (10/25/50/100), legenda dos resultados, "sombra"
virou "Em teste" e cards das marcas redesenhados (PR #252).

**Conferido:** primeiro deal real da Eletrovias pela distribuição nova às 12h10, com
deal da Xayane no funil SDR com Marca, cidade, UTM e capital, COF enviada 2 s depois,
anotação da COF no deal e 7 tarefas da cadência criadas. Nas outras 5 marcas ainda não
tinha chegado conversão na hora do registro.

### 2026-10-19 (2) — Depois do deploy, o navegador seguia abrindo a versão antiga

Junior viu a caixa de No-show clicável, abriu o dashboard de novo e ela não
clicava mais. O código em produção era o novo (conferido no arquivo
publicado). **Causa:** o nginx não mandava nenhum `Cache-Control`, então o
navegador aplicava cache heurístico (10% da idade do `Last-Modified`) no
`index.html`. O deploy anterior era de 16/10, então uma cópia guardada antes
das 09h35 de 19/10 valia por horas sem perguntar ao servidor. E cada rota
(`/`, `/funil-vendas`…) é uma entrada separada no cache: recarregar uma não
atualiza as outras. Por isso a pessoa via a versão nova num endereço e a
antiga em outro.

**Fix (VPS, sem mudança no app):** `index.html` e rotas com `no-cache`
(sempre revalida, 304 quando não mudou); JS/CSS com hash em `/assets` com
`max-age=31536000, immutable`; imagens/vídeos sem hash em `/assets` também
`no-cache`; chunk que não existe responde 404 em vez do `index.html`
(o `lazyWithRetry` recarrega a página). Backup do arquivo antigo em
`/opt/dashboard/nginx.conf.bak-20261019`. Conferido com curl: cabeçalhos
certos em `/`, `/funil-vendas`, chunks, imagens e 404 de chunk falso,
revalidação devolvendo 304.

**Limite:** cópias guardadas **antes** da mudança não têm o cabeçalho novo e
podem valer até expirar (algumas horas). Cmd+Shift+R resolve só aquele
endereço; limpar o cache do site resolve todos. Aba que fica aberta durante
um deploy também segue com o código antigo até recarregar.

### 2026-10-19 — Caixa de No-show do funil abre os deals

Pedido do Junior: no funil da Visão Macro, toda etapa abre o popup de deals ao
clicar, menos a caixa tracejada de No-show (ela só abria o popup de repetidos,
e só quando havia repetido). Agora clicar na caixa abre o mesmo
`StageDealsDrawer` das etapas, com título "No-show". A lista sai de
`rowsInStage(scoped, 'No Show', win, viewModes)`, a mesma regra do
`countStage` que gera o número da caixa (data de No Show na linha do deal, e
não evento como as etapas), então lista e número não divergem. O
"+N repetidos" dentro da caixa virou botão próprio e continua abrindo os
repetidos. Só a Visão Macro mostra a caixa (o funil da Performance não passa
`noShow`).

Verificado: `npm run build` (tsc -b) + `npx vitest run` (681 testes) num
worktree fora do OneDrive. App exige login, então não foi visto renderizado.

### 2026-10-16 (3) — Distribuição de leads por SDR com peso da meta (entrega 1, em sombra)

Pedido do Junior: parar de depender do rodízio 1:1 das equipes do RD CRM e
distribuir os leads de cada marca entre os SDRs pelo **peso da meta do mês**
(ex.: Eletrovias 50/20/30), configurável no dashboard, com histórico das
barreiras de MQL (hoje ninguém sabia o que a barreira era antes de alguém
mexer na segmentação). Desenho e plano em `docs/superpowers/specs/` e
`docs/superpowers/plans/` de 2026-10-16; regras na seção 3.

**O que entrou:** tabelas, RPCs e views (`docs/sql/2026-10-16-distribuicao-leads.sql`,
todas as migrations aplicadas e testadas com transação rolada: 10 + 14 + 11
casos, inclusive a sequência 50/20/30 × 10 leads = 5/2/3); Edge Function
`distribuir-lead` (testada de ponta a ponta na marca "Teste" do Funil de
teste: deal criado no RD com Xayane/Marca/Fonte Macro/Cidade/UTM/campo extra,
dedup, 401, 422 sem retry e sem deal fantasma, 429 com retry, reprocessar);
webhook do RD Marketing criado pela tela (formato legado — ver seção 3);
`gravar-distribuicao`; aba **Distribuição de Leads** (permissões
`aba.distribuicao` / `acao.distribuicao-editar`, só Administrador): saúde,
card por marca com peso alvo × recebidos × desvio e histórico de versões,
disponibilidade dos SDRs (fora hoje / voltou / ausência agendada) e log com
reprocessar. 10 regras publicadas em **sombra**; marcas sem meta (IDA, Scale
Partner, Beauty Connection) com `time_proprio` = quem recebe hoje; responsável
padrão inicial = Brunno.

**Achados no caminho:** o webhook da tela manda o formato legado (`leads[]`,
`identificador`) e dispara até para eventos do CRM; o `sync_execucao.status`
tem CHECK e engolia o log de erro ("error" → "failure"); "SDR Responsável" é
campo de opção com valores que não casam com o cadastro (não enviado); o deal
criado pela API cria o lead no Marketing mas **não gera conversão de CRM** —
é o que trava a virada (pendência na seção 8).

**Revisão final** (revisor independente sobre a branch) achou 1 Critical e 6
Important, todos corrigidos no mesmo PR: token do RD podia vazar em mensagem de
erro de rede; registro podia ficar preso sem deal e invisível; retry após timeout
podia criar deal duplicado; reprocesso falho sumia da saúde; ausência agendada
zerava o contador no cadastro; virada do mês em UTC; alerta de silêncio não
existia. 10 Minor ficaram registrados no ledger da sessão.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (690 testes, 16 novos,
inclusive `supabase/functions/distribuir-lead/rd.test.ts` rodando no Node)
+ oxlint, em cópia fora do OneDrive; tela vista renderizada com dado real em
1440×900 e 375×812 numa rota de prévia só na cópia de build. Deals de teste no
RD enviados pra lixeira / a apagar: `6ad2773f3ec05a00216805e2`,
`6ad27e002b43550028bfeab5` (com uma tarefa "Teste gatilho").

### 2026-10-16 — Dashboard fora do ar por 45 min: a Hostinger desligou a VPS

Junior viu as abas presas em "Carregando..." e depois `ERR_CONNECTION_TIMED_OUT`.
**Não foi o dashboard nem o banco.** O journal da VPS mostra
`qemu-ga: guest-shutdown called` → `System is powering down (hypervisor
initiated shutdown)` às **10:53 BRT**: desligamento limpo pedido pelo
hipervisor (painel da Hostinger ou manutenção dela), não comando de dentro
do servidor nem crash. Nenhum aviso, OOM ou falta de recurso antes. A VPS
ficou desligada 34 min e voltou às 11:28 com kernel novo (6.8.0-134 → 147).
Docker levou ~9 min pra subir os containers (carga 40+ em 4 vCPU). Às 11:38
o Traefik ainda devolvia 404, e o site voltou a dar 200 por volta das 11:40.

"Carregando..." é o fallback do `Suspense`: o app já estava aberto no
navegador, mas os chunks das rotas (lazy) vêm da VPS. Por isso as abas
travaram antes do erro de conexão.

Sem perda de dado do dashboard. O Supabase de Expansão ficou saudável o tempo
todo (0 erros 5xx, p95 ≤ 1,3 s), e `wf_5`, `espelho_rd_edge` e
`meetrox_sync_reunioes` rodaram sem falha (o `n8n.wescale.com.br` está em
outro servidor, 72.60.6.16). Saíram do ar junto todos os serviços dessa VPS
(n8n-4ot6, Metabase, receptor de webhook do RD do DW, Chatwoot etc.), que são
do TI.

**Se acontecer de novo:** `ssh wescale-vps` (chave `~/.ssh/wescale_vps` no Mac
do Junior). `uptime` e `last -x reboot shutdown` mostram se reiniciou;
`journalctl -b -1 | grep -iE "guest-shutdown|powering down"` diz quem
desligou. O dashboard é o container `dashboard-app-1` (nginx servindo
`/opt/dashboard/dist`, rota por label do Traefik), com `restart:
unless-stopped`: sobe sozinho, e é só esperar o Docker terminar de carregar.
Quem desligou só aparece no histórico de atividades do painel da Hostinger.

### 2026-10-15 (4) — Card "Meta do período" ficava com a meta de uma seleção antiga

Achado na conferência do RMP de setembro contra o dash em produção: com
Consolidado e Setembro 2026, o card "Meta do período" da Visão Macro mostrava
**R$ 1,63M / 43 un** em vez de **R$ 981,4 mil / 25 un**, depois de alternar
meses no filtro de Período sem recarregar. Com F5 voltava ao certo. Os números
do deck estavam certos.

**Causa:** `useMetaResumo` (`useMetasPerformance.ts`) gravava o resultado da
consulta depois do `await` sem conferir se a seleção ainda era a mesma. Ao
marcar e desmarcar Julho, a consulta de Jul+Set chegava depois da de Set e
ficava no card. Conferido no banco: R$ 1.625.495 / 43 un é exatamente a soma
das metas de julho (R$ 644.110 / 18) e setembro (R$ 981.385 / 25).
`useMetasPerformance` (metas por pessoa da Performance) tinha o mesmo defeito
ao trocar de mês.

**Fix:** os dois hooks descartam a resposta (dados, erro e `loading`) cuja
chave já não é a ativa, mesmo padrão do `chaveAtiva` de `useFunilVendas`. Teste
novo (`useMetasPerformance.foraDeOrdem.test.ts`, 5 casos) simula as respostas
fora de ordem com o React sem DOM de `useConsultaFiltrada.test.ts`.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (681 testes, 5 novos)
+ oxlint sem aviso nos arquivos tocados, em worktree fora do OneDrive. **Visto
renderizado** com dado real numa rota temporária sem login e com atraso
artificial de 4 s só na consulta que inclui julho (patch fora do commit).
Marcar e desmarcar Julho com o hook antigo reproduz R$ 1,63M / 43. Com o
corrigido o card fica em R$ 981,4 mil / 25, e a resposta de Jul+Set, que chega
3,8 s depois, é descartada.

Os hooks do seletor de mês da Campanha de Metas têm o mesmo padrão sem guarda
(ver pendência na seção 8).

### 2026-10-15 (3) — Sub-fonte: Audience Network vira Meta e ChatGPT ganha opção própria

Achado ao levantar as fontes do RMP de setembro: `audience_network` (posicionamento
Audience Network da Meta) não estava no mapa de `normalizeSubFonte` e caía em
"Outros". Em set/26, 188 dos 417 MQLs Inbound do Odonto Legacy vieram assim
(`utm_medium` `paid_social`, campanha `[ODL] Consultoria I LEADS I SITE LEGACY`):
o filtro Sub-fonte mostrava "Outros" para lead de mídia paga da Meta.

**Regra nova** (`src/lib/fonteMapping.ts`, decisão do Junior):
- `audience_network`, `messenger`, `msg` e `threads` → Meta (`an` já ia). Os três
  últimos não aparecem na base hoje; entraram por serem nomes do mesmo posicionamento.
- `chatgpt.com` → grupo próprio **ChatGPT** (5 negócios na base: link aberto a
  partir de resposta do ChatGPT, que põe o `utm_source` sozinho).
- O resto segue em "Outros" (7 negócios na base): `crm` de formulário de teste (2),
  `manychat`, `portaldofranchising`, `botão wpp lp`, uma tag do GTM e uma UTM
  quebrada do Scale Partner.

Template de UTM não resolvido não era problema: o único na base é
`{{site_source_name}}` (16), que já usa o "Sub-Fonte" do RD ou vira "Não identificado".

**Efeito** (base inteira, 8.400 linhas de `vw_funil_vendas`): "Outros" 202 → 7 e Meta
5.044 → 5.234. Odonto Legacy, Inbound, MQL de set/26: Meta 216 → 404, Outros 188 → 0,
total 417 igual. Muda só o agrupamento do filtro Sub-fonte (Visão Macro, Performance,
Análise de Perda e bloco do MeetRox); sem esse filtro, nenhum número muda. Sem
mudança de banco.

**Fora do escopo, registrado:** a coluna `sub_fonte` da view (normalização feita no
banco) também põe `audience_network` em "Outros". O dashboard não a exibe, mas
relatório que a leia herda o buraco. E `CHANNEL_SOURCES['Meta Ads']` da Saúde da
Marca (Marketing) também não reconhece `audience_network`.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (676 testes, 2 novos em
`fonteMapping.test.ts`) + oxlint limpo nos arquivos tocados, em worktree fora do
OneDrive. Opções do filtro conferidas rodando o `funilFilterOptions` real sobre a
base real (Odonto Legacy set/26: só "Meta" e "Não identificado"). App exige login,
então não foi visto renderizado.

### 2026-10-15 (2) — Meta MQL → SQL sai do código e vai pras metas do mês; cadastro de pessoas

Pedido do Junior depois de entender o PR #242 com o Gabriel: manter a meta de
MQL → SQL (20%, Inpot 23%, aprovada por pré-vendas em 14/10), mas sem número
fixo no código.

**Configuração das Metas ganhou a etapa MQL**, pendurada no SQL igual às
Ligações (fora da cadeia: não alimenta nenhuma etapa de baixo). O gestor define
a conversão MQL → SQL (meta de MQL = SQL ÷ taxa) ou um número fixo; os SDRs
recebiam a meta de MQL pelo peso, em inteiros (desfeito em 30/10: MQL é só da marca). Marca nova e mês novo a partir de
mês sem MQL começam com MQL "sem meta" (opcional, sem pendência). SQL sem meta
leva o MQL junto, salvo se o MQL for manual. Rascunho salvo no navegador antes
da mudança (sem a chave `MQL`) abre como "sem meta" (`modoDaEtapa`).

**Banco:** coluna `meta_mql` em `DB_Metas_Performance` (migration
`metas_meta_mql`); `ativar_meta_versao` passou a copiá-la das `linhas_espelho`.
Versões antigas ficam com `meta_mql` nulo.

**Performance:** a linha MQL → SQL do card "Conversões — topo do funil" usa a
mesma regra das outras (`metaConversao.ts`, chave `mql_sql`): Σ meta SQL ÷ Σ meta
MQL do recorte de marca e SDR, só com mês único. Marca sem meta de MQL fica fora
da conta em vez de anular a meta — some o "sem meta" do Consolidado que o #242
causava com Scale Partner/Instituto do Autismo. Saiu
`src/lib/metaMqlSqlPerformance.ts`.

**V3 de outubro publicada** (versão 7, `v3 outubro · MQL`, ativa), gerada com as
próprias funções da tela a partir da V2: tudo igual à V2 (16/16 linhas do
espelho e 134 itens semanais idênticos) + MQL com 20%, Inpot 23%; Odonto Scale
segue sem meta de SQL, então sem MQL. Metas de MQL: Inpot 234, Eletrovias 505
(Sarah 253, Xayane 151, Thiago 101), B2Case 207, Oral Unic 154, Lisô 55, Viva 0.
Consolidado de outubro: 239 SQL ÷ 1.155 MQL = 20,7%. A V2 continua guardada e
pode ser reativada na Configuração das Metas.

**Cadastro de pessoas (`nome_cargo_foto`):** Thaina Freitas (Closer, Oral Unic,
id 20) e Alberto Faria (`Gestor`, inativo, id 21). Nenhum deal trocou de SDR ou
Closer (conferido nos 8.392 antes/depois). O contador do `id` estava atrasado
(Paula entrou com id manual em 30/09) e foi acertado com `setval`.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (674 testes; 11 novos em
`metaMql.test.ts`, saiu o teste do arquivo removido) + oxlint sem aviso novo, em
clone fora do OneDrive. A tela da Configuração das Metas não foi vista
renderizada (exige login).

### 2026-10-15 — Auditoria da volta de férias; etapa Oportunidade do Odonto Legacy

Auditoria pedida pelo Junior na volta das férias (05 a 14/10), só leitura,
exceto a correção abaixo. Conferência independente contra a API do RD (via
`pg_net`, token `rd_token` no Vault): vendas 01–15/10 5 = 5 (mesmos deals, datas
e valores), perdas 05–14/10 431 = 431 (o dashboard mostra 428: 1 teste e 2 do
funil Beauty Connection, fora da allowlist), abertos SDR 470 = 470 e Closer
51 = 51. Espelho com cobertura de 10.657 de 10.657 deals. Sem passagens
duplicadas; as 436 perdas do período têm motivo da lista fixa; os 428 deals
criados aparecem, menos testes e Beauty Connection. Metas de outubro: a V2
ativa bate 16/16 com `DB_Metas_Performance`.

**Queda do banco em 07/10, das 13:44 às 14:48.** Timeouts em massa, queda e
crash recovery, sem perda de dados (o `wf_5` retomou do watermark). Duas cargas
anormais somadas: rajadas das RPCs `calcular_previsao_*` vindas do escritório
(246 chamadas em 3 rajadas, contra 39 no dia anterior inteiro; às 13:40, 108
chamadas somaram ~10.500 s de banco) e o PR #227 (Missão Impossível, ~33
consultas sem filtro a cada 5 min, revertido no #228). Ver pendência das RPCs
de previsão.

**Etapa "Oportunidade" do Odonto Legacy** (`6a724afc6886670020b2cb83`, funil
`68b84341646c55001ed64e4f`) não estava em `rd_funis_etapas`, e o nome cru
"Oportunidade" não existia em `etapa_canonica` (os outros funis usam
"Oportunidade COF"). 3 passagens ficavam sem nome e fora da contagem, todas de
vendas: 24/08, 01/09 e 08/10. Cadastrada a etapa (ordem 10; Documentação foi
pra 11), mapeado "Oportunidade" → `Oportunidade COF` (ordem 90, Closer),
preenchidos os 3 eventos e o `nome_etapa_anterior` dos 2 eventos seguintes. O
nome cru só existe nesse funil, então nenhum outro foi afetado. Backup em
`_backup_etapa_oportunidade_odonto_20261015` (RLS ligado). Checksum de
`vw_funil_vendas` idêntico (8.392 linhas, 68 ganhos, R$ 2.970.537,98); deals
com data de Oportunidade 188 → 191, os 3 do Odonto Legacy.

Demais achados (cadastro de pessoas, No Show, segurança, alertas, PR #242,
`main` sem proteção) foram para a seção 8, sem ação por enquanto, a pedido do
Junior. Duas pendências antigas fechadas: `wf_5` já usa o watermark e
`processar_deal_evento` já trata perda duplicada no mesmo dia.

### 2026-10-07 — Visão Geral com Octógono oculto por padrão

Estado inicial oculto para todos; somente Mostrar tema aparece. Pop-up
retirado. Mostrar é temporário à visita: ao sair ou recarregar retorna ao
padrão oculto. Menu, outras páginas, dados e cálculos preservados.

### 2026-10-07 — Nove cards mensais na Missão Impossível

Por aprovação de Gabriel, três cards compactos por marca: MQL/CP-MQL,
SQL/SAL e pacing de investimento. Removidos vendas e faturamento por marca.
Meta Anual e Missão Outubro–Dezembro preservam componente, CSS e cálculo.
Volume MQL usa cadastro mensal Marketing e dedupe/classificação do dashboard;
CP-MQL usa razão dos totais e custos-alvo aprovados 220/37/300. Leitura nova
sequencial só de três marcas/mês, até oito páginas de leads, sem polling.
SQL/SAL, orçamento, cache e limites anteriores preservados. Build, 649 testes,
lint e layout local 1420/390px verificados. Sem gravação no banco ou deploy.

### 2026-10-07 — Ocultar blocos do Octógono somente na Visão Geral

Botão na faixa e aviso acessível permitem ocultar todos os blocos temáticos
da Visão Geral e mostrar novamente. Estado local ao layout, sem alterar o
modo global, menu, outras páginas ou consultas comerciais. Aviso uma vez por
montagem da página; escolha de ocultação dura enquanto o layout está aberto.
Cards da Missão permanecem fora deste ajuste. Publicação depende de merge.

### 2026-10-07 — Missão revisada com leitura limitada e metas cadastradas

Nova implementação autorizada após #228, exclusivamente em Acompanhamento
Meta. Cards das três prioritárias mostram unidades/faturamento Q4 e mês
vigente; SQL/SAL mensais usam metas comerciais publicadas e datas consolidadas.
SAL é referência de realizada somente nesta página. Metas anual/Q4 fixas e
plano de mídia preservados; pacing mensal fica abaixo do plano. Novembro e
dezembro sem cadastro aparecem pendentes, não são projetados de outubro.

Sem busca de histórico de etapas, polling ou gravação. Leitura sequencial,
limites explícitos, timeout 20s, cache isolado 15min, intervalo mínimo de 1min
entre tentativas e falhas sem zeros/totais parciais. OKRs, Meta de vendas,
Campanha, TV, S&OP e demais páginas não mudam. Contrato e limites de validação:
`docs/missao-impossivel.md`. Preparação local; merge/deploy e QA autenticado
ainda pendentes. Leituras CRM restritas responderam 200, sem provar custo
interno do banco ou desempenho concorrente.

### 2026-10-07 — Reversão controlada da Missão Impossível para diagnóstico

Gabriel autorizou testar a hipótese de carga adicional após indisponibilidade
de Vendas. Revertido somente o PR #227, sem alterar banco ou metas comerciais.
Código executável retorna ao estado `0447fff` (antes da Missão); correções
anteriores preservadas. A implementação permanece recuperável em `aaf32f5`.
Isto é mitigação experimental, não confirmação de causa nem recuperação.
Merge pelo usuário, deploy e conferência da API ainda necessários. Abas abertas
devem ser recarregadas após a publicação para encerrar a versão anterior.

### 2026-10-02 (7) — Octógono vira disputa coletiva

Por decisão de Gabriel, a campanha deixa de representar lutas 1×1. Visão Geral
e Campanha de Metas agora mostram todos os Closers em um ranking coletivo e
todos os SDRs em outro, com posição, realizado/meta, barra de progresso e líder.
O modo TV também anuncia “Todos no octógono” e lista o grupo, sem pares, corners
ou “VS”. Cargos continuam separados; classificação segue percentual da própria
meta, com realizado como desempate. Métricas, metas, rounds, abertura, S&OP e
demais páginas não foram alterados.

Branch `codex/disputa-todos-contra-todos`, baseada na `main` em `024601d`.
Commit `62473b5`, [PR #222](https://github.com/growth-wescale/Dashboard-We-Scale/pull/222),
com os dois checks aprovados. Build, lint, 607 testes e diff check passaram.
Merge/deploy e QA visual autenticado pendentes.

### 2026-10-02 (6) — Top 5 criativos por marca arquivados

Recorte autorizado: cinco anúncios Meta de maior investimento por marca nos
últimos 60 dias (35 nomes em 7 marcas). A Edge Function v9 aceita uma lista
explícita, limita cada lote a 6, deduplica nomes/IDs e tenta mídia pelo objeto do
anúncio, `video_id` e attachments do post. Foram arquivados 33/35; dois vídeos
não expuseram arquivo em nenhuma rota da API Meta: `8 | WSL | VIDEO | ALL |
Tranforme energia em um negocio` (Eletrovias) e `VD I  LEO " Eu fundei a maior
rede..."` (Lisô Laser). Eles permanecem no fallback do Facebook.

O bucket privado soma 84 objetos e 288.369.067 bytes após a carga; 42 criativos
estão prontos no total (32 vídeos e 10 imagens, incluindo lotes anteriores).
Build, 607 testes e diff check aprovados. Commit `69709e0`,
[PR #221](https://github.com/growth-wescale/Dashboard-We-Scale/pull/221), com
check automático aprovado. Merge pendente. Fonte: Supabase vivo e código local.

### 2026-10-02 (3) — Automação de No Show nunca trocava o responsável; nova RPC `sdr_historico_no_show`

Junior reportou deals movidos pra No Show que continuavam com o Closer como
dono no RD. O workflow n8n "Altera o responsável da negociação para o SDR
histórico quando No Show (draft anti-loop)" (`cXAfvBnmiJR9Ou16IgBA6`, chamado
pelo roteador "Alerta - Disjuntor de Webhooks") **nunca escreveu nada desde
a versão anti-loop (24/08)**: 449 checagens de eco em `rd_escrita_propria`,
0 linhas de `no_show_sdr_historico` em `automacao_rate_guard` (o do Closer
tem 223). Bugs encadeados, o 1º já matava tudo:

1. O IF "Verifica se a etapa é No Show" lia `$json.body.document`, mas `$json`
   ali é a resposta da Guarda 2 (um booleano) → sempre "não é No Show".
2. O SDR vinha de `DB_Funil_Analitico_duplicate`, **congelada desde 17/08**
   (último deal criado 17/08) — deal novo não existe lá.
3. Casava nome do banco com `/users` do RD por igualdade: "Thiago" ≠
   "Thiago Cotliarenco Gomes" → erro.
4. "Registrar Escrita" e o PUT usavam `$json.id_sdr`, já sobrescrito pelas
   respostas das guardas → PUT com `user_id` vazio.
5. O alerta do Teams referenciava o nó `Webhook`, que não existe no sub-workflow.

**Fix:** RPC nova `sdr_historico_no_show(p_id_deal)` (só `service_role`),
devolve sempre 1 objeto `{nome_sdr, id_sdr, fonte}` com `id_sdr` = ID do
usuário no RD (`nome_cargo_foto.user_id`). Prioridade:
`atribuicao_manual.sdr_override` > `nome_sdr` do ciclo atual em
`vw_funil_vendas` (regra handoff) > último dono com cargo SDR em
`vw_deal_posse`. Só aceita cargo `SDR`/`SDR/Closer`, ativo e com `user_id`;
senão `id_sdr` null → alerta no Teams. ~23 ms. Workflow corrigido entregue
como JSON pra importar no n8n (o MCP do n8n não tem acesso a esse workflow);
o JSON fica fora do repo porque carrega a chave `service_role`.

**Regra que fica:** SDR novo precisa de `user_id` (ID do RD) em
`nome_cargo_foto`, senão a automação não acha o dono e só alerta.

### 2026-10-02 (4) — Preview interno de anúncios com vídeo

Saúde da Marca ganhou preview interno sem exigir acesso à BM: botão nas visões
de campanha e anúncio abre modal com imagem ou player de vídeo; o Facebook
permanece como link secundário. Os arquivos ficam no bucket privado
`ad-creative-media`, com URLs assinadas por uma hora.

`ingest-meta-creatives` v5 preserva a sincronização diária das 3.026 peças e
arquiva até 6 criativos ativos por execução. As duas primeiras execuções
controladas armazenaram 12 vídeos e 12 capas (143.418.725 bytes), sem erro na
versão final. Schema, bucket e política foram aplicados no Supabase Marketing.
Build, 607 testes, lint dos arquivos alterados e diff check passaram. Commit
`6dc1a81`, [PR #219](https://github.com/growth-wescale/Dashboard-We-Scale/pull/219),
com os dois checks aprovados. Merge/deploy e QA autenticado ainda pendentes.
Nenhuma chave foi copiada para código, Git ou documentação.

### 2026-10-02 (3) — S&OP de Marketing: mês fechado e snapshot We Scale

Branch `codex/fix-sop-marketing-fechado`, criada após sincronizar a `main` até
`8f800dd` (PR #217). O comparativo da S&OP agora usa o mês inteiro quando o
período selecionado está fechado; antes setembro e o mês anterior eram
truncados no dia corrente de outubro. O mês em andamento preserva MTD
equivalente. O snapshot manual da We Scale passou a ser vinculado a setembro,
não reaparece em outros meses e não calcula custo por lead quando o volume é
zero. CP-MQL consolidado permanece investimento dividido pelos MQLs
deduplicados da base; atribuições por campanha/conjunto/anúncio continuam
estimativas quando não há chave confiável entre mídia e lead.

Verificação local: build aprovado, 607 testes aprovados (5 novos para períodos
e divisão segura), lint sem erros e `git diff --check` aprovado. Commit
`65ac358`, [PR #218](https://github.com/growth-wescale/Dashboard-We-Scale/pull/218).
Os dois checks automáticos do PR passaram. Produção e sessão autenticada ainda
não verificadas; merge/deploy pendentes.
PRs antigos #10 e #25 deliberadamente ignorados, conforme orientação do usuário.

### 2026-10-02 (2) — Motivo de perda no dashboard vem do EVENTO, não do deal

Brunno reportou motivos errados na Análise de Perda depois da limpeza do
catálogo (ver 22/09). O print mostrava o mesmo motivo em várias linhas:
`Atingiu o fim da cadência` (128) junto com `Sem contato apos cadencia SDR`
(6), `Dados inválidos` (10) junto com `[NJ] Dados Inválidos (Inbound)` (24),
`Sem perfil (fora do ICP)` (23) junto com `[NJ] Fora ICP` (16).

**Não era falta de sync** — `wf_5_sync_incremental` e `espelho_rd_edge`
rodando com `status=success`, snapshot atualizado no minuto. A causa é
estrutural: **`motivo_perda` vem de `deal_eventos`, não de
`deal_snapshot`**. A cadeia é `vw_funil_vendas` → `vw_deal_ciclo` →
`vw_deal_eventos_ciclo` → `deal_eventos.motivo_perda`, e esse campo é um
retrato denormalizado gravado **no instante da perda**. `deal_eventos` é
append-only: nada reescreve o nome depois.

Consequência que não era óbvia: migrar o motivo de um deal no RD (PUT em
`deal_lost_reason_id`) **atualiza o deal mas não o evento já gravado**, e
renomear um motivo no RD não toca em evento nenhum. Conferido deal a deal —
`6a8c398cf9ae040001647fdf` (Adelcio Daniel) tinha `[NOVO] Atingiu o fim da
cadência` no RD com `updated_at` no minuto exato do PUT, e
`Sem contato apos cadencia SDR` no evento.

**Fix:** o mesmo de-para aplicado no RD em 22/09 foi reaplicado em
`deal_eventos` — **79 nomes antigos em ~2.700 eventos** de `tipo_evento =
'perda'`, seguido de `REFRESH MATERIALIZED VIEW mv_deal_ciclo_enriquecido`.
Backup dos 6.326 eventos de perda em `_backup_motivo_perda_20261002`
(`id_evento`, `id_deal`, `motivo_perda`, `data_evento`). Pós-fix: 0 nomes
fora do catálogo, e os 36 motivos do banco batem exatamente com os 36 do RD.
Conferência contra a tela: set/26 Inbound deu 704 / 108 / 93 / 63 / 39 / 38 /
33 / 29 / 23 / 23, idêntico ao dashboard.

**Regra que fica:** renomear ou fundir motivo no RD **nunca** chega sozinho
ao dashboard. Toda mudança de catálogo precisa do UPDATE em
`deal_eventos.motivo_perda` junto — inclusive a remoção do prefixo `[NOVO]`
quando a lista fixa for aprovada.

**O prefixo `[NOVO]` não aparece na tela** e nunca apareceu: `limparMotivo`
(`src/lib/perdaRows.ts`) e `PerdaDealsDrawer.tsx` cortam `^\[NOVO\]\s*`
antes de agrupar e exibir. O que aparecia cru eram os nomes `[NJ]` e
`(legado)`, que não têm esse prefixo. `classificarMotivo`
(`src/constants/motivosPerda.ts`) reconhece os 36 nomes atuais — conferido,
nenhum cai em "não catalogado".

Sem mudança de código nesta entrada: o fix foi 100% em dado do banco.
### 2026-10-02 — Corrigir carregamento ao trocar filtros de data

Autorização de Gabriel após diagnóstico local: corrigir o cliente, sem acesso
nem mudança no banco. A trava `inFlight` de mídia descartava a busca nova na
troca de recorte; CRM aceitava resposta antiga e silenciava rejeições, podendo
manter loading indefinidamente. Os três hooks agora usam controle compartilhado
por chave, cache curto, cancelamento e erro explícito (ver seção 7).

Visão Geral deixa filtros utilizáveis durante a carga e separa período atual,
comparação e histórico. Não exibe KPIs parciais nem deltas sem comparação
concluída; erros aparecem por bloco e exportação aguarda sua fonte. Saúde da
Marca só faz as sete consultas extras de Odonto Scale quando Oral Unic está
aberta. Sem mudar fórmulas, fontes, datas, classificação de MQL, deduplicação,
temática, vídeo ou conteúdo da S&OP; seus hooks compartilhados recebem o fix.

Verificação local: build de produção, 602 testes (30 novos), lint sem erros
(avisos preexistentes) e diff check. Teste isolado no navegador com React real,
StrictMode e dados fictícios confirmou deduplicação, troca em voo, resposta
atrasada ignorada e recuperação de falha. Prévia temporária removida.
Não é validação autenticada nem medição do banco; merge/deploy dependem do PR.

### 2026-10-01 (5) — Performance › Closer ganha "Reuniões no MeetRox" (R1 a R5)

Pedido do Junior: ver na aba Closer os tipos de reunião que os Closers fazem
(R1–R5), por Closer e por marca, puxando do MeetRox. O dado já estava no
banco: o WF1 do projeto `meetrox-sync` (n8n, a cada 5 min) grava toda call em
`DB_Reunioes_MeetRox`, com o tipo de call escolhido na gravação.

**Os tipos** (`call_type_id` do MeetRox, com `scorecard_name` de reserva):
R1 Diagnóstico (4554), R2 Apresentação Técnica e Financeira (4555), R3
Geomarketing + Explicação do Comitê (4556), R4 Alinhamento COF (4557), R5
Devolutiva do Comitê + Fechamento (4558). "Undefined" (4553) = sem tipo.

**Banco:** view nova `vw_closer_reunioes` (só metadado: nada de transcrição,
resumo ou scorecard; `DB_Reunioes_MeetRox` tem RLS só pra `authenticated` e o
dash é `anon`). Três decisões dentro dela:
- **Negócio** por `coalesce(id_deal, crm_deal_id)` (mesma regra da Linha do
  Tempo) e marca/origem/fonte/SDR lidos de `vw_funil_vendas` — mesmas regras
  das outras abas. Deal reciclado usa o ciclo em vigor na data da reunião.
  Em set/26, 81 de 86 reuniões tipadas têm negócio no funil.
- **Nome do Closer**: o MeetRox grava o nome completo ("Jessica Alves
  Santos"); a view traduz por e-mail para o nome do RD ("Jéssica"), senão o
  filtro de Closer da barra não casaria. Ver pendência.
- **Sem tipo só de Closer**: SDR grava conversa com lead sem tipo (Vanessa,
  Sarah, Thiago, Xayane — só "Undefined") e isso não é reunião de venda.

Medido: 74 ms para a base toda (1.347 linhas), 2 requests.

**Tela** (`ReunioesMeetroxSection`, entre "Conversões — fundo do funil" e
Leadtime): 5 cards R1→R5 (quantidade, % do total, duração média, nota da IA,
nº de closers), tabela tipo × Closer **ou** × marca (toggle) com mix R1→R5
em barra empilhada, duração, nota IA e coluna "Sem tipo", e linha de total.
Todo número abre popup com as reuniões (data, tipo, Closer, negócio com link
pro RD e pra Linha do Tempo, marca, duração, nota, link da gravação). Cores:
rampa ordinal de um tom só (teal do Closer, claro → escuro), validada com
`validate_palette.js --ordinal` no tema claro.

**Regras de filtro** (`filtrarReunioes`, testada):
- Período pela **data da reunião** (Brasília). "Deals criados no período" não
  se aplica.
- **Closer = quem conduziu a reunião** (quem gravou), não o `nome_closer` do
  negócio. SDR, Fonte e Sub-fonte pelo negócio.
- Reunião **sem negócio no funil** entra só com todas as marcas marcadas
  (Consolidado) e conta como Inbound — Prospecção Ativa não tem Closer (mesmo
  fallback de `buildScopeFilter`). Na visão por marca vira a linha "Sem
  negócio vinculado", sempre por último e sem posição.
- **Deals únicos**: o mesmo negócio conta 1× por tipo no mês (some regravação
  de call que caiu); reunião sem tipo ou sem negócio nunca é deduplicada.
  **Passagens**: toda gravação conta.

Conferido na tela contra SQL (set/26, Inbound, Consolidado, Passagens):
Jéssica 28/6/2/2/1 · Douglas 24/8/3 · Bruna 11 · Aurélio 1 (R1/R2/R3/R4/R5),
sem tipo 35/15/1/1, durações e notas idênticas. Por marca: Eletrovias
25/5/2/1/1, Inpot 24/7/1, B2Case 10/1, Viva 0/1/2.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (552 testes, 9 novos
em `reunioesCloser.test.ts`) + `oxlint` limpo, em worktree fora do OneDrive.
**Visto renderizado** com dado real numa cópia local com rota sem login
(removida, nunca no commit), em 1440×900 e 375×812.

### 2026-10-01 (4) — Performance: tabelas de SDR/Closer contam pelos mesmos eventos dos cards

Continuação da (3). Conferindo SDR por SDR depois do fix, ainda sobrava
diferença: set/26 Thiago SQL card 23 × tabela 22, Vanessa 19 × 20; em ago/26,
SAL do Thiago 23 × 21 e da Xayane 24 × 22. Não era mais o ciclo, era a
**regra**: o card conta por evento (`countStageEvents`) e a tabela
(`buildSdrRows`/`buildCloserRows`) pela data da etapa gravada na linha do
deal. Duas diferenças:

- **Trava de funil da SQL só no card.** A tabela contava qualquer
  `data_agendamento_reuniao_sql`, inclusive agendamento fora do funil do
  Closer (ex.: "Scale Partner - Manoel", Vanessa, 29/09; Nunzio e Ademir, os
  artefatos de Prospecção Ativa de 27/08).
- **Reentrada na etapa.** A linha guarda uma data por ciclo; o card conta o
  deal de novo no mês em que ele volta à etapa (ex.: Fabiano Mundstein, SQL
  24/08 e de novo 01/09 no Closer — tabela pôs em agosto, card nos dois).

Fix: `buildSdrRows`/`buildCloserRows` ganharam parâmetro opcional
`ContagemPorEvento` (eventos + modos + o MESMO `evOpts` dos cards). SQL/Diag/
SAL (SDR) e Diag/SAL/COF (Closer) passam a sair de `eventsInStage`, creditados
ao `nome_sdr`/`nome_closer` do ciclo do evento. MQL e vendas continuam pela
linha (o card também). De graça, a tabela passou a seguir o toggle
Passagens/Deals únicos, que antes ignorava. Com um SDR filtrado, card = linha.
Sem filtro, a soma das linhas pode ficar abaixo do card só por negócio sem SDR
ou com SDR fora do roster — nota da tela reescrita.

Set/26 Inbound, card = tabela: Sarah 70/42/23, Xayane 25/24/16, Thiago
23/14/10, Vanessa 19/6/1 (SQL/Diag/SAL). `sdrRowsHoje`/`closerRowsHoje` (anel
"Hoje" do popup) seguem pela linha: os eventos só vêm carregados para o
período selecionado.

### 2026-10-01 (3) — Performance/SDR: cards e tabela divergiam com filtro de SDR

Junior filtrou set/26, Inbound, SDR = Xayane: cards SQL 27 / Diag 25 / SAL 17
com meta 246 / 146 / 92; tabela SQL 25 / Diag 24 / SAL 16 com meta 72. Duas
causas independentes.

**Contagem: o recorte do evento era por deal, não por ciclo.** Os cards contam
eventos de `vw_funil_etapas_v2` cujo `id_deal` estivesse entre as linhas
filtradas (`idsEscopo` = `Set(id_lead)`). SDR/Closer/Fonte são atributos do
**ciclo**: 2 deals reciclados tinham um ciclo antigo da Xayane e o ciclo de
set/26 da Sarah Padilha (Leonardo André Rosa: SQL+Diag+SAL; Jorge de Almeida
Bastos: SQL) — os eventos do ciclo da Sarah entravam no card da Xayane. A
tabela e o popup da etapa (`dealsInStage`, que já casava por `dealKey`) não
contavam — por isso o popup listava 25 com o card dizendo 27. Fix:
`noEscopoDoCiclo(scoped)` em `metrics.ts` casa por `id_lead + ciclo`, usado
nos cards da Performance, no funil da Visão Macro, em `dealsInStage` e em
`repeatedDealsInStage`. **Sem filtro de pessoa nada muda**: medido em Inbound
desde jul/26, todo evento tem o ciclo dele em `vw_funil_vendas` (0 diferença
por etapa/mês).

**Meta: o card ignorava o filtro de pessoa.** Somava a meta do time por marca
(`useMetasTimeResumo`); a tabela usa a meta da pessoa. Agora os cards leem
`metaDoRecorte` (`src/lib/metaRecorte.ts`, testado): marcas selecionadas,
estreitadas por `sdrs` no lado SDR (SQL/Diag/SAL) e por `closers` no lado
Closer (COF/vendas/receita) — mesma linha de `DB_Metas_Performance` da tabela.
Xayane set/26: 246/146/92 → 73/43/27. A coluna Meta SQL da tabela passou a
arredondar pra cima (`nfCeil`), como o card (72,05 → 73 nos dois).

`useMetasTimeResumo` ficou sem consumidor no app (só o teste dele) — não
apagado nesta mudança. **Fora do escopo:** o card de Meta da Visão Macro (`useMetaResumo`)
também ignora filtro de Closer.

### 2026-10-01 — Corrida de Performance: ticket das faixas 2 e 3 sobe

Pedido do Junior. Multiplicador de ticket da marca em `TICKET_FAIXAS`
(`src/lib/corridaPerformance.ts`), fonte única do cálculo e da régua "Como a
pontuação funciona" da Campanha de Metas:

| Faixa | Marcas | Antes | Agora |
|---|---|---|---|
| até R$ 200 mil | B2Case · Eletrovias | 1,0× | 1,0× |
| R$ 201 mil – 500 mil | Inpot · Lisô Laser | 1,25× | **1,5×** |
| R$ 501 mil – 1 milhão | Oral Unic | 1,5× | **1,75×** |
| acima de R$ 1 milhão | Viva | 2,0× | 2,0× |

Vale retroativo pro mês inteiro (a pontuação é recalculada a cada carga, não
é gravada). Testes de `corridaPerformance.test.ts` atualizados pros valores
novos.

### 2026-10-01 (2) — Configuração das Metas: peso digitado não reequilibra mais os outros

O chefe do Junior tentou digitar os % de 3 SDRs e o sistema ia "consertando"
os outros pra fechar 100% a cada tecla — só conseguiu pela barra. Agora:
digitar ou usar a setinha muda **só aquela pessoa** (sai `ajustarPeso` da
tela; a barra continua trocando peso entre os dois vizinhos e sempre fecha
100%). Soma ≠ 100 → aviso vermelho com quanto passou/faltou
(`textoSomaPesos`), em quem a pessoa mexeu por último e o % de cada um;
campos e barra em vermelho (o que falta aparece tracejado, a barra não
arrasta até fechar) e **"Próxima marca" travado**. Closer com peso fora da
faixa de vendas inteiras (múltiplos de 100 ÷ vendas) vira pendência nova,
com os nomes de quem está fora. Ambos bloqueiam a publicação. Verificado com
3 SDRs: 33,33 → Thiago 60 (aviso "126,66% — 26,66 pontos acima", Thiago
apontado) → Xayane 20 → Sarah 20 (fecha, libera).

### 2026-10-01 — Campanha de Metas por mês; teste de outubro apagado

**Teste de outubro validado e apagado.** Junior publicou uma V1 de teste de
outubro pela Configuração das Metas. Conferido no banco antes de apagar: V1
ativa (`origem = 'hub'`), virada na terça, 5 semanas, 7 marcas com taxa,
conversões de setembro (`taxa_origem = 'mes_anterior'`) e time; Oral Unic
(1 venda) com Oportunidade 3 / SAL 6 / Diagnóstico 9 / SQL 16 / Ligações 520
— conta conferida etapa a etapa —, espelho em `DB_Metas_Performance` (Douglas
1 venda/R$ 74.900/3 Oportunidades; Sarah SQL 16/Diag 9/SAL 6) e semana em
`meta_pessoa_semana` (tudo na S2). Apagado a pedido dele, numa transação com
as travas `*_imutavel` desligadas só durante o delete: versão, semanas,
marcas, etapas, pessoas, semana por pessoa, `DB_Metas_Performance`,
`meta_log` e `meta_mes` de outubro. Backup completo (100 linhas) em
`_backup_meta_teste_out2026` (RLS ligado, sem policy). Setembro intacto.
A meta real de outubro entra como V1.

**Campanha de Metas deixou de ser só setembro.** Seletor de mês no título
(setembro/2026 até o mês atual; abre no corrente). Tudo segue o mês:
- **Voltas:** setembro mantém as 4 voltas que a campanha usou; de outubro em
  diante, as semanas da versão ativa (`meta_semana`, com a virada escolhida
  na Configuração das Metas); mês sem meta usa virada na terça
  (`montarCampanha` em `constants/metasCampanhaF1.ts`).
- **Meta da volta (Closer):** setembro pela forma da planilha; depois, pela
  distribuição semanal das vendas (`meta_pessoa_semana`, `useSemanasCampanha`);
  sem distribuição, rateio pelos dias. SDR sempre pelos dias.
- **Pilotos = quem tem meta no mês** em `DB_Metas_Performance` (sem lista
  fixa — `CLOSERS_ATIVOS`/`SDRS_ATIVOS` saíram). Perfil F1 (foto, cor,
  escuderia) de quem já tinha fica em `src/lib/pilotos.ts`; piloto novo ganha
  iniciais, cor estável e a foto de `nome_cargo_foto`. Efeito em setembro: a
  Vanessa Daniel sai do Grid dos SDRs (não tinha meta no mês).
- **Histórico:** os 6 meses antes do mês escolhido. **Metas por Marca** segue
  o mês da página (saiu o seletor próprio). **Faixa do topo (GpStrip)** e
  **Modo TV** seguem o mês corrente sozinhos.

Verificado: build + 530 testes (`metasCampanhaF1.test.ts` reescrito,
`pilotos.test.ts` novo) + oxlint; visto renderizado com dado real numa rota
sem login (removida): setembro idêntico à produção (Bruna 217%, Douglas 207%,
Jéssica 167%, Aurélio 113%, meta do time R$ 369.400 / 172%, Pole SDR Sarah
113%, histórico mar–ago); outubro com 5 voltas (1–5 … 27–31 out) e aviso de
meta não publicada; TV em outubro sem erros.

### 2026-09-30 (6) — Configuração das Metas: toda meta por pessoa é número inteiro

Junior: "tá ficando número quebrado, isso não existe" — SDR com SQL 12,1 e,
pior, Closer com 1,6 venda. Ninguém faz meia reunião nem 0,6 venda.

- **Pessoa no mês:** a meta da marca é repartida em inteiros pelo peso
  (`repartirInteiro`, maiores restos — desempate pelo maior peso, depois pela
  ordem). A soma das pessoas fecha a meta da marca. Vale pra todas as etapas
  de SDR e Closer; faturamento do Closer = as vendas dele × ticket.
- **Closer em faixas:** o peso do Closer só anda em múltiplos de 100 ÷ vendas
  do mês (2 vendas → 0/50/100%; 5 → de 20 em 20%). Barra (`moverDivisa` com
  `passo`), setinhas e `ajustarPeso(..., unidades)` encaixam; mudar as vendas
  na Base ou abrir a marca reencaixa sozinho (`encaixarFaixas`). SDR segue com
  peso livre (1%), mas as metas saem inteiras.
- **Espelho:** `montarPublicacao` deixou de usar `gerarLinhasEspelho`
  (rateio decimal) — `linhasEspelho` grava em `DB_Metas_Performance` os
  inteiros de `metasPorPessoa`.
- **Semanas:** metas da marca por semana em inteiros (`metasPorSemana`,
  repartindo cada etapa pelas vendas das semanas) e por pessoa × semana em
  inteiros que fecham as duas somas (`repartirMatriz`: a pessoa fecha a meta
  dela no mês, a semana fecha a meta da marca).

Verificado: build + 531 testes (4 novos) + oxlint; visto renderizado com o
cenário do print (Oral Unic, 2 vendas, SDRs 39/24/12/25 → SQL 12/7/4/8 = 31;
Closers 80/20 viram 100/0 ao abrir, setinha leva a 50/50 = 1 venda cada;
semanas sem nenhum decimal, tabela por pessoa fecha no mês).

### 2026-09-30 (5) — Configuração das Metas: semanas distribuem só as vendas

Junior: "não faz sentido distribuir todas as metas por semana. Só devemos
distribuir as metas de venda e as demais métricas vêm junto". Antes o passo
Semanas pedia digitar, pessoa por pessoa, Ligações/SQL/Oportunidade/Vendas de
cada semana.

**Regra nova:** o gestor distribui só as **vendas da marca** pelas semanas.
Cada etapa da semana = meta da etapa × (vendas da semana ÷ vendas do mês) —
`metasDaSemana`; cada pessoa recebe a semana × peso (`distribuicaoDerivada`,
que gera as linhas de `meta_pessoa_semana` na publicação, agora com todas as
etapas da pessoa: SDR Ligações/SQL/Diagnóstico/SAL, Closer Oportunidade/Vendas).
A semana continua **opcional**, mas **pela metade bloqueia a publicação**
(`vendasDistribuidas`: `vazio`/`parcial`/`completo`/`excedido`/`sem_vendas`).
O rascunho troca `distribuicaoSemanal` por `vendasPorSemana`; rascunho antigo
no navegador abre sem distribuição; revisão de versão reconstrói as vendas por
semana somando o Fechamento dos Closers.

**Tela:** cada venda vira uma ficha na cor da marca, num monte "a distribuir";
cada semana é uma coluna com ＋/− (o ＋ trava quando o monte acaba, clicar numa
ficha a devolve), metas derivadas embaixo, "Proporcional aos dias" por marca
e "Distribuir todas pelos dias", e a tabela por pessoa sob demanda.

Verificado: build + 527 testes (4 novos) + oxlint; visto renderizado com dado
real (Oral Unic 2 vendas em S2/S4 → 2,5 Oportunidade / 15,5 SQL / 520
Ligações por semana; tabela por pessoa fecha no mês; distribuição pela metade
bloqueia; "Distribuir todas" → 7/7; celular sem rolagem horizontal).

### 2026-09-30 (4) — Configuração das Metas só oferece quem está ativo; cadastro de Closers corrigido

Junior viu na tela de metas, como opção de Closer, gente que não está mais
no time (Cristhian, Danilo, Giullia, Rômulo…) e não viu a Paula. Hoje os
Closers ativos são **Douglas, Paula, Bruna e Jéssica**.

**Causa:** `useRosterVendas` lê `nome_cargo_foto` filtrando só por cargo — a
coluna `ativo` existia e nunca era lida. Além disso o cadastro estava
defasado: Aurélio Briano e Giullia com `ativo = true`, e **Paula Marinheiro**
(nome exato no RD: 67 deals como responsável, 6 já eleitos como Closer) sem
linha nenhuma.

**Código:** `MembroRoster` ganhou `ativo`. A lista **não** é filtrada na fonte,
porque a aba Performance usa o roster pra validar nomes de meses passados
(quem saiu tem que continuar aparecendo no histórico). Só a Configuração das
Metas filtra: "Adicionar" mostra só ativos, e pessoa que veio do mês anterior
mas está inativa ganha aviso vermelho no card ("remova e escolha quem
assume") — caso do Aurélio na Oral Unic/Viva/Odonto Legacy de outubro.

**Banco (Supabase de Expansão, `nome_cargo_foto`):** Aurélio Briano e Giullia
→ `ativo = false`; inserida Paula Marinheiro (id 19, `Closer`, ativa, sem
foto). `vw_deal_ciclo`/`vw_deal_eventos_ciclo` leem só `cargo` (nunca
`ativo`); md5 de `nome_sdr`/`nome_closer` de `vw_deal_ciclo` inteira e dos 68
ciclos onde a Paula é dona/responsável **idênticos antes e depois**. Efeito
colateral bom: a Paula passa a ser reconhecida como Closer pela tabela de
Closers da Performance (antes o nome dela não estava no roster).

**Em aberto:** Vanessa Daniel segue `SDR/Closer` ativa e por isso aparece
como opção nas duas funções. Mudar o cargo dela afeta a eleição de SDR/Closer
(`handoff`, trava de cargo) — decisão do Junior.

### 2026-09-30 (3) — Configuração das Metas: funil na ordem das vendas, setinhas e pesos que fecham 100%

Ajustes pedidos pelo Junior depois do primeiro uso da tela nova:

- **Funil começa nas vendas.** O editor da marca agora desenha Vendas no
  topo (logo abaixo da Base do mês) e volta etapa por etapa: Oportunidade →
  SAL → Diagnóstico → SQL → Ligações. Cada conector fica acima da etapa que ele
  calcula. Barrinha em cada etapa mostra o tamanho relativo (o "formato" do
  funil); some no celular.
- **Setinhas em todo campo numérico** (`CampoNumero`): ▲▼ ao lado do campo e
  seta do teclado, com `passo`/`min`/`max` — vendas de 1 em 1, taxa de
  franquia de R$ 1.000, conversão de 1 ponto (máx. 100%), manual de 1 (Ligações
  de 10), peso de 1. O texto do campo sempre acompanha o valor real.
- **Pesos nunca saem de 100%.** `ajustarPeso` (mudar o peso de uma pessoa
  redistribui o resto entre as outras da função, na proporção delas),
  `moverDivisa` (barra arrastável: troca peso só entre os dois vizinhos, em
  passos de 1%) e `normalizarPesos` (corrige rascunho antigo com soma errada,
  botão "Corrigir para 100%"). Pessoa sozinha na função fica travada em 100%.
  Adicionar pessoa redivide igual; remover reescala mantendo a proporção.
- **Time da marca refeito:** barra colorida por função com divisórias
  arrastáveis (mouse, toque e ←/→), cards por pessoa com foto do
  `nome_cargo_foto`, peso com setinhas e metas da pessoa ao vivo, e chips
  "+ nome" pra adicionar.
- **"COF" vira "Oportunidade"** em toda a Configuração das Metas (rótulo de
  `ROTULO_ETAPA`; a chave interna `'Oportunidade COF'` e o banco não mudam).
  Outras abas (Performance, Campanha) continuam dizendo COF.

Verificado: build + 523 testes (7 novos de pesos) + oxlint, e visto
renderizado com dado real (Inpot outubro: arrastar 50/50 → 30/70, 3 SDRs →
33,33/33,33/33,34, seta no peso mantém 100%; setinhas de vendas e ticket;
celular sem rolagem horizontal).

### 2026-09-30 (2) — Configuração das Metas: painel de marcas + funil reverso

Junior pediu pra refazer o lançamento de metas (`/metas`, antes "Metas" /
Hub de Metas), com três queixas: o nome, "Começar do zero" levar a uma aba
Semanas sem próximo passo e Taxas em branco, e "Nova versão a partir desta"
mostrar Taxas sem deixar mudar nada por marca.

**Diagnóstico do fluxo antigo (7 passos):** "do zero" criava rascunho com
**0 marcas** e nenhum passo permitia adicionar marca; a V1 de setembro foi
**importada com tudo `fixo`**, e Taxas só listava etapas `derivado` → "volte
ao Passo 3" em toda marca; Taxas (2) dependia do Funil (3); a sugestão "mês
anterior" só lia taxa gravada (setembro não tem nenhuma); nada persistia antes
de publicar; e a distribuição semanal (1º passo) não tem leitor no dashboard.

**Fluxo novo** (spec `docs/superpowers/specs/2026-09-30-configuracao-metas-wizard-design.md`):
tela inicial por mês (sem meta → "Configurar metas de {mês}" já parte do mês
anterior; com versões → lista com Ativar / Criar revisão) e montagem em 3
passos — **Marcas** (painel com status Não configurada / Em configuração /
Configurada, derivado das pendências, + editor por marca), **Semanas**
(manual como antes, com atalho "proporcional aos dias") e **Revisar e
publicar** (marcas × etapas, prévia por pessoa, pendências com link).

**Regras (decisões do Junior nesta sessão):**
- Funil reverso **SQL → Diagnóstico → SAL → COF → Vendas**; Vendas + taxa de
  franquia média são a base. **Ligações** fica fora da cadeia: conversão sobre
  o SQL ou número fixo.
- Cada etapa: conversão de referência · nova conversão · número manual (vira
  ponto de partida pras de cima) · sem meta (leva junto as de cima até a
  primeira manual).
- **Inteiro pra cima, sem cascata:** cada etapa sobe do valor EXATO da de
  baixo e só o resultado é arredondado (`ceil(x - 1e-9)`). Pessoa = meta da
  marca × peso, sem arredondar (o dashboard já mostra pra cima).
- **Referência:** mês novo usa a versão ativa do mês anterior — taxa gravada
  se a etapa derivava da de baixo, senão a **implícita dos números**
  (`exato(baixo)/exato(etapa)`; é o caso de toda a V1 de setembro, ex. Inpot
  COF→Vendas 5/10,6 = 47,2%). Revisão usa a própria versão base; `fixo` de
  versão `importado` volta como referência, de versão `hub` como manual.
- Rascunho salvo **no navegador** (`localStorage['ws-config-metas:v1:<mes>']`).
- Publicar exige todas as marcas do rascunho configuradas.

**Onde mora:** toda a regra em `src/lib/configMetas.ts` (puro, 33 testes);
rascunho em `src/lib/rascunhoMetas.ts`; telas em `src/components/metas/`
(`PainelMarcas`, `EditorMarca`, `FunilReverso`, `TimeMarca`, `PassoSemanas`,
`PassoRevisarPublicar`, `CampoNumero`); `PassoTaxas`/`PassoFunilMarca`/
`PassoPessoas`/`PassoDistribuicaoSemanal` apagados. **Sem mudança de banco:**
o rascunho vira o mesmo `ConfigEtapa[]` de antes (referência/nova →
`derivado` da etapa de baixo com `taxa_origem` `mes_anterior`/`manual`;
manual → `fixo`; sem meta → `desligado`) e o espelho sai dos valores
arredondados pela mesma `gerarLinhasEspelho`. `metasEngine.ts` intacto.
Menu e catálogo de permissões dizem "Configuração das Metas" (chave
`aba.metas` mantida).

Verificado: `npm run build` (tsc -b) + `npx vitest run` (516 testes, 36
novos) + `oxlint` limpo, em worktree fora do OneDrive. **Visto renderizado
com dado real** numa rota temporária sem login (removida antes do commit):
outubro a partir de setembro, Inpot 6 vendas → COF 13 / SAL 34 / Diag 52 /
SQL 81 / Ligações 1.870; SAL com nova conversão 40% → 32 (sem cascata);
manual e sem meta em cascata; rascunho sobrevive a recarregar; semanas
proporcionais fecham na meta; revisão da V1 de setembro reabre com 25 vendas
e R$ 981.385 (idêntico à V1); em branco pergunta as marcas; 375 px sem
rolagem horizontal. **Nenhuma versão publicada no teste** (versão não pode
ser apagada) — o 1º lançamento real (outubro) é o teste de ponta a ponta da
gravação.

### 2026-09-30 — Odonto Legacy ganha Interesse Reunião e Conexão

Junior criou no RD, no funil Odonto Legacy (`68b84341646c55001ed64e4f`),
as etapas **Interesse Reunião** (`6abd312af18c3800295c6771`) depois de
Contato Efetivo e **Conexão** (`6abd3149d43c010029ad60b2`) antes da Reunião
Agendada, pro bot da marca mover o lead como já faz no funil SDR.

**Banco:** as duas cadastradas em `rd_funis_etapas` (ordem 4 e 5; No Show
em diante empurrados +2, `ordem` é só exibição). Sem isso
`registrar_stage_history` gravaria os eventos sem nome, invisíveis (mesmo
caso do Scale Partner, 21/09). Nenhum evento dessas etapas tinha chegado
ainda, então não houve backfill. Os nomes batem exatamente com
`etapa_canonica` (camada SDR), então nenhuma view mudou.

**Dashboard:** `ETAPAS_AUSENTES_POR_MARCA['Odonto Scale']` ficou só com
`'Comitê'` — as duas etapas voltam a aparecer com só Odonto Legacy
selecionada (Visão Macro nos 3 modos e funil SDR da Performance).

**Leitura:** antes de 30/09 as duas etapas ficam zeradas no histórico da
marca; conversões envolvendo elas só comparam a partir daí. Deal que já
estava em Contato Efetivo pula direto pra Reunião Agendada, então a
conversão pode passar de 100% no mês de transição.

### 2026-09-30 — Pop-ups de deal ganham "Data de criação" e "Data da última reativação"

Pedido do Junior: as duas colunas em todos os pop-ups de deal de Vendas, sem
quebra de linha. Entraram nos 4 (`StageDealsDrawer`/`StageDealsPanel` (que
também serve o `MetaBreakdownDrawer` da Performance), `SimpleDealsDrawer`,
`PerdaDealsDrawer`, `RepeatedDealsDrawer`), sempre logo antes de Leadtime. As
células ficam num componente compartilhado, `CelulasDatasDeal` em
`dealDrawerShared.tsx`, então os 4 não divergem.

**Nenhuma mudança de banco.** As duas datas já vinham em `vw_funil_vendas` e no
`COLS` do `useFunilVendas`:
- **Data de criação** = `data_criacao_original`, a criação real do deal, que
  não reseta em reciclagem. Preenchida em 7.808/7.808 linhas.
- **Data da última reativação** = `data_criacao_negociacao` (início do ciclo),
  **só quando `ciclo > 1`**. No ciclo 1 ela é a própria criação (difere de
  `data_criacao_original` por milissegundos), então vira "—" = nunca
  reativado. Medido: 87 linhas de ciclo 2+. Numa linha de ciclo antigo mostra
  a reativação que abriu **aquele** ciclo, nunca uma posterior aos eventos da
  própria linha (`dataUltimaReativacao`, testada).

Drawers alargados pra caber as colunas (Simple 680→900px, Perda 760→980,
Repetidos 860→980; Etapa já tinha 980). Todo `th`/`td` com `nowrap`, e o que
passar da largura rola na horizontal.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (480 testes, 3 novos)
em worktree fora do OneDrive. Popup de etapa **visto renderizado** com dado
sintético numa página temporária (removida antes do commit): as 13 colunas
ficam em uma linha só (todas as células com a mesma altura, 42px), com "—"
no ciclo 1 e 06/08/2026 no ciclo 3.

### 2026-09-29 — Repetidos falsos no modo Passagens; deals sem SDR

Junior abriu no RD um deal (`6a9d7aa4eeed3c00017bea5c`, Inpot) que o funil
mostrava como repetido em Pré-Contrato. No RD ele passou 1 vez. Pediu também
pra achar o SDR de `6a9ade29b3f58200254ce47e` (Eletrovias), vazio no dash.

**Repetidos falsos.** A Edge Function `espelhar-rd` chama
`registrar_stage_history` (etapa pelo histórico do RD, sem marca/responsável)
e depois `processar_deal_evento`, que grava a MESMA etapa de novo com data =
`updated_at`. A função só pulava a etapa pra `api_sync`/`api_backfill*`, e
`api_espelho_edge`/`api_espelho` tinham ficado de fora. Cada mudança de etapa
sincronizada pela Edge Function virava 2 passagens (o `ON CONFLICT` não pega,
os timestamps diferem de ms a minutos). No deal do print: SAL, COF, Comitê e
Pré-Contrato em dobro. Deals únicos quase não mudam, porque a dedup é por
deal/ciclo/mês. Passagens e "repetidos" estavam inflados.

Fix: as duas origens entraram em `v_etapa_vem_do_historico`. Limpeza: **2.548
linhas apagadas** em 2.008 deals (1,7 mil em setembro), backup em
`_backup_etapa_duplicada_espelho_20260929`. Regra da duplicata: mudança de
etapa de origem espelho com passagem anterior da mesma etapa, sem outra etapa,
`deal_retomado` ou outra etapa no histórico do RD entre as duas, e com
perda/ganho no meio só se a diferença for < 1 min. 4 linhas apagadas de
início foram **restauradas**. Nelas a perda tinha o mesmo timestamp da
passagem gêmea, e a linha era o único registro de uma reabertura real
(3 ciclos 2/3 tinham sumido).

**Deal sem SDR.** O deal nasceu com a Jéssica (indicação), foi pro Thiago no
No Show em 15/09 e foi perdido por ele em 28/09. Enquanto estava aberto, a
`posse_atual` dava Thiago, mas na perda o nome sumiu. Novos fallbacks em
`vw_deal_ciclo` (regra na seção 4). Varredura desde agosto: 20 deals sem SDR.
5 foram corrigidos (Thiago Henn → Thiago, Waldenice → Xayane, 3 Odonto Legacy
→ Vanessa Daniel). Os outros 15 nunca tiveram SDR (nasceram com o Closer,
"SDR Responsável" vazio no RD).

**Efeito colateral conferido:** `6a8b3353…` (Prospecção Ativa) trocou SDR
Vanessa → Sarah. A duplicata estava datada depois da redistribuição pra
Vanessa. Sem ela, a regra `posse` amostra o dono no instante real da mudança
de etapa, que era a Sarah.

Checksum `vw_funil_vendas`: ganhos 61 e receita R$ 2.780.776,98 iguais, 0
ciclos perdidos, sem SDR 154 → 149. Backups: `_backup_funil_pre_20260929`,
`_backup_viewdefs` (`fn_processar_deal_evento_pre_espelho_20260929`,
`vw_deal_ciclo_pre_sdr_final_20260929`). Script:
`docs/sql/2026-09-29-etapa-duplicada-espelho-e-sdr-vazio.sql`.

### 2026-09-28 (2) — Auditoria de cobertura de campanhas Meta + We Scale SOP atualizado

Pedido do Junior: "confira as campanhas que estamos puxando no banco e o nome
delas".

**Achados e correções na Edge Function `ingest-meta-ads` (v6, Supabase
Marketing):**

1. **Conta ausente:** `1480293653136673` (We Scale - B2B / Beauty Connection /
   Scale Partner B2B) nunca estava em `MARCA_MAP` — todas as campanhas dela
   eram silenciosamente descartadas. Adicionada. O backfill retornou 0 linhas
   para essa conta (sem dados históricos no Meta para o período), mas o Junior
   confirmou R$2.627,57 de spend real (Beauty Connection / evento Lisô) —
   gravado manualmente nas constantes.

2. **Campanha IDA escapando:** `IDA_FUNDO_CONVERSOES_SULESUDESTE__SITEFORMS_AON`
   é uma variante diferente da bloqueada `FORMS_AON`; adicionada a
   `EXCLUDED_CAMPAIGNS`. Já havia 22 leads / R$188.65 históricos (09-09→09-10)
   no banco — não foram removidos, apenas não reingeridos.

3. **Contas documentadas também adicionadas ao `MARCA_MAP`:** `1923360421973366`
   (Lisô B2B P - CA NOVA → Lisô Laser) e `1303764587731935` (Leonardo Pereira →
   We Scale, já estava mapeada, confirmado).

**Backfill completo** disparado via `trigger_ingest` com `time_range 01-28/09`:
2.049 linhas upsertadas, sem erros.

**`weScaleSop.ts` e `sop-weekly.html` atualizados** com valores confirmados pelo
Junior (substituem os do backfill, que não capturou a conta Beauty Connection):
- MTD set/26: **R$12.431 invest** · 68 leads · 49 MQL · **CP-MQL R$254**
- Scale Partner: R$9.804 invest · 68 leads
- Beauty Connection (evento Lisô): R$2.628 invest · 0 leads (conta `1480293653136673`,
  sem campanhas ativas no Meta em set/26 mas com spend confirmado pelo Junior)
- Gráfico semanal do HTML expandido de 2 para 4 semanas (S1:12, S2:15, S3:9, S4:13)

Não verificado na tela — são só constantes hardcoded e HTML estático.

### 2026-09-28 — Campanha de Metas: Corrida conta unidade vendida, não deal fechado

Pedido do Junior: na aba Campanha de Metas, venda é unidade vendida, não
deal fechado.

**Onde contava deal:** só na **trilha Closer da Corrida de Performance**
(página e Modo TV). `pontosCloser` (`corridaPerformance.ts`) somava 1 por
venda ganha, então um deal de 2 franquias valia 1 no volume e nos pontos. Os
cards dos closers, a Meta do time e Metas por Marca já somavam
`quantidade_unidades`, e a mesma tela mostrava Jéssica com "5/6 un" no card e
"3 vendas" na Corrida.

**Fix:** `VendaUnidade` ganhou `unidades` (`saleUnits`, piso 1: venda ganha
sem produto no RD conta 1) e `pontosCloser` abre cada venda em N unidades do
placar. Volume, "Fonte 2 pts", ticket médio, velocidade e pontos passam a ser
por unidade. `useCorridaPerformance` busca `quantidade_unidades`. Rótulos:
"N unidades" no volume da trilha (página e placar da TV) e "N un" no pódio da
TV, que antes dizia "N vendas" mas já contava unidade. `useMetasClosers` e
`useRealizadoPorMarca` trocaram a cópia inline da regra por `saleUnits`, sem
mudar número. `saleUnits` passou a aceitar `Pick<FunnelRow,
'quantidade_unidades'>`.

**Bônus de mesmo dia segue a régua escrita na tela** ("mais de 1 unidade no
mesmo dia"): venda de 2 unidades ativa o ×1,5 nas duas, igual a 2 vendas de 1
unidade no mesmo dia. Se o Junior quiser o bônus só pra 2+ vendas separadas
no dia, a mudança fica toda em `pontosCloser`.

**Impacto em set/26 (ciclo mensal):** Jéssica 3 → 5 unidades e 5,0 → 11 pts
(passa de P2 a P1); Bruna 2 → 3 e 5,3 → 7,5; Aurélio (1) e Douglas (2) sem
mudança, só têm deal de 1 unidade. Sem o bônus no deal de 2 unidades, Jéssica
ficaria com 8 pts, e a ordem seria a mesma.

Verificado: `npm run build` + `npx vitest run` (477 testes, 4 novos em
`corridaPerformance.test.ts`) + `oxlint` limpo, em worktree fora do OneDrive.
Consulta do hook conferida com a chave anon contra a base real, e **visto
renderizado** com dado real numa rota temporária sem login (removida antes
do commit): trilha Closer da página (volta 4 e mês inteiro) batendo com os
cards de meta, e Modo TV em 1920×1080. PR #191.

**Deploy não disparou no merge.** O GitHub registrou o merge do #191 mas não
gerou o evento de push no `main`, e sem ele o `Deploy` nunca rodou (mesma
conta e mesmo `gh pr merge` do #190, que disparou normal; status do GitHub
"operational"). Como o `deploy.yml` só tem gatilho `push`, o deploy saiu no
merge do PR seguinte (só docs). Se acontecer de novo: conferir com `gh api
"repos/growth-wescale/Dashboard-We-Scale/actions/runs?head_sha=<sha>"` e
soltar com um PR novo.

### 2026-09-25 — Xayane fixada como SDR do deal Theodoro Rodrigues (override manual)

Pedido do Junior: a Xayane é a SDR do deal `6ab52d24d078f6002a867ebd`
(Theodoro Rodrigues, Inpot, Reunião Agendada SQL no Closer, criado em 24/09).
O dashboard já mostrava Xayane, mas só pela fonte `campo_rd` (campo "SDR
Responsável" = "Xay"), a mais fraca da cadeia: o dono do deal no RD é o
Douglas desde a criação, sem nenhuma `troca_responsavel`, então nem `posse`
nem `handoff` viam a Xayane. Se alguém apagasse ou mudasse o campo, ela
sairia. Gravado `atribuicao_manual.sdr_override = 'Xayane'` (com `motivo`),
que tem prioridade sobre todas as fontes. `REFRESH` da matview rodado.
Closer segue Douglas. Nota: `sdr_fonte` continua `campo_rd` porque o
override entra direto em `nome_sdr` e não muda esse rótulo.

### 2026-09-23 — Funil Atual ficava horas atrás do RD: espelho reescrito (vazão, exclusões, CPU)

Junior: o Funil Atual (espelho dos deals Em andamento) não batia com o RD —
deal que já tinha trocado de etapa ou sido perdido seguia aparecendo.

**O dashboard não tinha culpa.** `vw_funil_vendas` batia 100% com
`deal_snapshot` (2.264 deals Em andamento, mesma etapa em todos). O atraso
estava entre o RD e o espelho. Às 9h de 23/09 houve operação em massa no RD:
~200 perdas e 40 exclusões, e às 10h ~185 trocas de responsável. O `wf_5`
(n8n) processa no máximo 30 deals por rodada numa janela fixa de 60 min, e
o que sobra fica pro `espelho_rd_edge`. Este corrigia ~36 deals por ciclo de
15 min, e às vezes 0.

**Causas no `espelhar-rd`, todas corrigidas (v11):**
1. **Orçamento de tempo:** a varredura do RD leva 40-100s e o orçamento era
   100s, então às vezes não sobrava tempo pra corrigir nada (14:00 de 23/09:
   183 divergentes, 0 aplicados).
2. **CPU:** Edge Function tem **2s de CPU por chamada**. A 1ª tentativa
   (varredura + correções em paralelo na mesma chamada) morreu com `CPU Time
   exceeded` depois de ~80 correções, com a trava presa (liberada à mão).
   Agora são duas etapas: a **varredura** só compara e monta a fila, e as
   correções vão em **lotes de 25**, cada lote numa chamada nova da própria
   function (CPU zerada), que dispara o próximo com o resto da fila no corpo do
   POST. Tudo em `EdgeRuntime.waitUntil`: o pg_net recebe 202 na hora. Log:
   `sync_execucao.job = 'espelho_rd_edge'` (varredura) e
   `'espelho_rd_edge_lote'` (cada lote).
3. **Ordem:** a fila seguia a ordem da listagem do RD. Agora vai por
   prioridade: ausente/status/exclusão → etapa/funil → marca → responsável →
   payload.
4. **Deal excluído no RD ficava "Em andamento" pra sempre.** Nenhum job
   tratava exclusão: `deleted_at` só era preenchido por backfill manual
   (17-18/09). Agora, **só com varredura completa** (nenhuma página com erro
   e `deals_lidos ≥ total_rd`), todo deal do espelho que não voltou do RD é
   conferido com `GET /deals/:id`, e **só um 404** chama
   `registrar_deal_deletado`. Se o RD devolve o deal, ele é reaplicado. Deal
   restaurado no RD tem o `deleted_at` limpo.
5. **Trava:** se o `wf_5` estava com ela, o ciclo inteiro era pulado (17 de 80
   ciclos em 24h). Agora tenta 6× com 8s de intervalo.
6. **Limite do RD (429):** com os lotes encadeados sem pausa, o RD passou a
   devolver 429 (o token é dividido com o `wf_5` e o n8n). Agora respeita o
   `Retry-After` (ou espera crescente até 30s, 6 tentativas), cada lote dura no
   mínimo 20s (~75 req/min), e deal que toma 429 volta pro fim da fila até 3×
   em vez de virar falha. Página da varredura que falha por 429 deixa a
   varredura incompleta, e aí a checagem de exclusão fica pro próximo ciclo
   (de propósito).

Também: `carregarSnapshot` paginava `deal_snapshot` **sem ORDER BY** (mesma
armadilha da seção 7). Agora ordena por `id_deal`.

**Efeito medido** no 1º ciclo com lotes (14:30 UTC): 93 divergentes corrigidos
em ~40s (4 lotes). Antes eram ~36 por ciclo de 15 min. 2º ciclo (14:45, já
com o controle de 429): varredura completa, 0 respostas 429, 44 divergentes
corrigidos em 2 lotes, 0 falhas, e **31 deals excluídos no RD** confirmados
por 404 e tirados do dashboard (Oral Unic 16, Viva 6, Lisô 4, sem marca 4,
B2Case 1). Funil Atual Inbound: 2.264 → 2.183 Em andamento.

**Varredura em fatias (v13, mesmo dia).** Às 12:15 BRT a varredura sozinha
estourou os 2s de CPU (os logs já mostravam ~1,78s nas anteriores) e morreu
com a trava presa. Não é questão de plano: o limite de CPU é o mesmo no Pro.
Agora a varredura também é uma corrente: **coordenador** (o que o cron chama)
divide o RD em fatias de até 3.000 deals (por funil, ou por etapa se o funil
for maior — hoje o SDR), cada **fatia** lista a sua parte e compara só com as
linhas do espelho daquela fatia, a etapa **final** confere exclusões e dispara
os **lotes**. A varredura não pega mais a trava (só lê); só os lotes pegam.
Se um elo morrer, a corrente para e o próximo ciclo recomeça, sem trava
presa. O log da varredura continua 1 linha em `espelho_rd_edge`, escrita pela
etapa final. 1º ciclo (12:30 BRT): 9.857 / 9.857 deals lidos em ~20
chamadas, 0 erros, 0 respostas 429, nenhum `CPU Time exceeded`, 23 correções
(21 deals recém-criados no RD) em ~3 min.

**Repositório estava atrás da produção.** A v11 (tratamento de 429) foi
publicada mas o arquivo commitado no PR #179 era a v10 — cópia feita antes da
edição. A v13 versionada aqui junta tudo; repositório e produção voltam a ser
o mesmo arquivo.

**Plano do Supabase de Expansão:** estava FREE (wall clock de Edge Function
150s, aviso "exceeding usage limits") e o Junior fez upgrade pra **Pro** no
mesmo dia (wall clock 400s). Os prazos internos (`PRAZO_VARREDURA_MS` 125s,
`PRAZO_LOTE_MS` 100s, v12) cabem nos dois e ficaram assim de propósito. O
limite de CPU (2s por chamada), que é o que obriga os lotes, é igual nos dois
planos. `max_escritas_por_execucao` foi pra 1000 (Junior rodou o UPDATE).

`supabase/functions/espelhar-rd/index.ts` é a fonte. O modo diagnóstico
`?fase=` saiu (a cópia `espelhar-rd-teste` segue existindo pra isso).

### 2026-09-23 — Modo TV troca de visualização a cada 15s (era 30s)

Pedido do Junior, depois de ver a tela rodando na TV do time: `TROCA_MODO_MS`
de 30s → **15s**. Cada recorte (Volta / Mês) passa a aparecer 2x por minuto.
Só a constante mudou — a barrinha de progresso do botão ativo lê o mesmo
valor, então ela acompanha sozinha.

### 2026-09-23 — Campanha de Metas: hero ganha "Pole position · SDR"

Pedido do Junior: no cabeçalho escuro (GP We Scale), o card do Closer na
frente sai um pouco da borda direita (`marginRight: clamp(0px, 4vw, 64px)`)
e ganha ao lado um card do **SDR na frente**. Critério do SDR: % da meta de
SQL na janela ativa (mesma meta rateada do Grid dos SDRs, `fatorMetaSdr`),
desempate por SQL e depois por DIAG; sem nenhum SQL/DIAG mostra "sem dados".
Texto: "X% da meta · N SQL · N DIAG". `PolePositionCard` virou genérico
(título/iniciais/cor/nome/detalhe). `useMetasSDRs` subiu pra página e é
repassado ao `SdrsSection` (1 consulta só). Segue a janela selecionada, igual
ao card do Closer.

### 2026-09-22 (3) — Eventos carregados sem filtro de data: troca de período instantânea

Junior reportou duas queixas de performance: (1) "o dash está demorando muito
para carregar" e (2) "quando filtro vários meses ele não carrega nunca".

**Causa raiz: `useFunilEventos` filtrava datas no servidor e incluía
`inicio:fim` na chave de cache.** A cada troca de período, a chave mudava e
o cache era descartado, forçando rebusca de todos os ~19k eventos. Com
multi-seleção distante (ex.: Jan + Set), a bounding box abrangia 9 meses e
buscava praticamente a view inteira — ~7 páginas × 450ms = ~3s de espera. O
funil ficava em branco durante esse tempo.

**Fix: mesmo padrão de `useFunilVendas`.** A view é carregada uma vez por
origem, sem filtro de data no servidor. Chave de cache virou
`vw_funil_etapas_v2:{origem}` (estável). O recorte de período já era feito no
cliente via `isInWindow`/`win` — continua funcionando sem mudança. Resultado:
primeira carga ~1s (paralelo, igual antes), qualquer troca de período após isso
é instantânea.

Três arquivos: `useFunilEventos.ts` (remove `inicio`/`fim` do `Params` e da
query), `FunilVendas.tsx` e `PerformanceVendas.tsx` (chamadas simplificadas).

Verificado: `npm run build` (tsc -b) + `npx vitest run` (470 testes).

### 2026-09-22 (2) — Motivos de perda do RD: 463 cadastros viram 36

Junior deu prazo de hoje pro Brunno limpar os motivos de perda. O plano
dele: trocar o motivo dos deals fora do padrão e apagar os motivos
errados, porque "a galera vai colocar o motivo de perda num deal e tem
centenas de motivos".

**Achado que mudou o plano: o inchaço é automação, não o time.** O RD
tinha **463 motivos cadastrados para só 79 nomes distintos** — 383 eram
duplicatas exatas. Uma rotina que roda **todo dia ~06h** manda o motivo
**por nome** em vez do `deal_lost_reason_id`, e o RD cria um registro
novo a cada perda (proporção ~1:1 entre cadastros e deals). Rodou em
22/09 às 06:10–06:17 criando 10 motivos. Três rotinas fazem isso: fim de
cadência SDR (211 cadastros), fim de cadência prospecção (48) e no-show
(43). **A correção já existe na casa:** `[NOVO] Atingiu o fim da
cadência` tem **1 cadastro servindo 1.336 deals** — essa grava o ID.
Sem corrigir as outras três, voltam ~70 duplicatas/mês. **Pendência do
Brunno, fora deste repositório.**

**A API do RD não exclui motivo de perda.** Testado: `POST` (criar) e
`PUT` (renomear) funcionam; `DELETE /deal_lost_reasons/:id` devolve
**404** em toda variação (inclusive `_method=DELETE` e token no corpo), e
`PUT` com `active:false`/`deleted_at` devolve 200 mas ignora o campo.
Exclusão só pela interface. Por isso a limpeza foi feita em duas metades:
os **dados** por API, e o **dropdown** deixando os órfãos marcados com o
prefixo **`zzAPAGAR`** pro Junior filtrar e apagar em lote na tela.

**Renomear o canônico evita mexer no deal.** Como o vínculo deal↔motivo é
por ID, renomear um motivo atualiza todos os deals dele de graça. Por isso
o canônico de cada destino é o registro que **já tinha mais deals**: 19
foram renomeados e só **1.282 deals** precisaram de `PUT`, em vez de ~4,5
mil.

**Resultado:** 463 → **36 motivos**, agrupados em Descarte · Sem fit ·
Contato/processo · Capital e sociedade · Timing · Decisão e marca. 1.149
deals migrados, 404 registros marcados `zzAPAGAR`. Fusões maiores: fim de
cadência juntou 8 nomes (2.113 deals), `Sem perfil (fora do ICP)` juntou 6
(414), `Timing - sem previsão` juntou 8 (143). Saíram a variante
`(prospecção ativa)` do fim de cadência (origem já é dimensão separada no
dashboard) e os três `BOT - ` (origem do registro não é motivo de perda).

**Três buracos preenchidos**, todos em uso real fora do catálogo do
Notion: `Erro na lista de prospecção` (era `[NJ]`, 38 usos em 90 dias),
`Escolheu outra franqueadora` (a We Scale não conseguia medir perda para
concorrência) e `Não aceitou condições comerciais` (objeção de taxa ou
royalties, que vinha caindo em "sem budget").

**133 deals não migraram** e é dado do RD, não bug: o campo **Fonte Macro**
virou obrigatório em 24/08 e está vazio neles, então o RD recusa qualquer
`PUT` com 422 `deal_required_custom_fields` (1 deles também sem "Closer
responsável"). 40 são deal de teste. Os 23 motivos que ainda seguram esses
deals **não foram marcados** `zzAPAGAR` de propósito — apagá-los deixaria
deal perdido sem motivo, que é exatamente o que o Junior queria evitar.

**No dashboard** (PR #181): `classificarMotivo`
(`src/constants/motivosPerda.ts`) conhecia 18 nomes e jogaria todos os
renomeados em "não catalogado", sumindo do cálculo de perda evitável da
Análise de Perda. Os 3 Sets passaram a cobrir os 36 nomes novos, com os
antigos mantidos como rede de segurança até o espelho sincronizar. Sem
mudança de comportamento da função.

**Decisões do Junior nesta sessão:** manter as **4 faixas de budget**
(50k/100k/200k/300k) em vez de consolidar em 2; marcar os órfãos com tag
em vez de apagar um a um; prefixo `[NOVO]` mantido por ora (some quando os
`zzAPAGAR` saírem). Notion (`Catálogo dos Motivos de Perda`) atualizado
com a lista final e a regra de não criar motivo pela tela.

Backup completo do estado anterior (463 motivos + 6.346 deals perdidos com
seus motivos) e log de cada chamada no scratchpad da sessão — base do
rollback.

### 2026-09-22 — Popups de deal: "Outros" removido dos gráficos Por Marca/SDR/Closer

Junior filtrou 21/09 na Visão Macro, abriu o popup de MQL e viu "Outros: 1"
no gráfico "Por Marca" — mas o filtro de Marca do próprio popup não tinha
nenhuma opção "Outros" pra selecionar. Investigado: não era dado sem
classificação, era um MQL real da **Oral Unic**, 7º lugar em volume naquele
recorte (só 1 deal, contra 20 da Odonto Legacy) — `topBreakdown()`
(`dealDrawerShared.tsx`, compartilhada pelos gráficos "Por Marca"/"Por
SDR"/"Por Closer" do `StageDealsDrawer`/`StageDealsPanel`) cortava em
`topN=6` por padrão e empilhava o resto num "Outros" sem nenhum valor
associado — mero efeito colateral do corte, não uma categoria de negócio.

Primeira correção só aumentou o corte pra Marca (`topN=6` → `20`) e deixou
"Outros" clicável pra Por SDR/Closer. **Junior recusou a régua inteira**:
"Eu não quero essa regra de Outros para o gráfico de Marca nem para o
gráfico de SDR! Em nenhum!" — pediu implementação e deploy direto, sem
validar antes.

**Fix final: a lógica de corte + "Outros" foi removida de `topBreakdown`
(renomeada `breakdownPorCategoria`)** — não é mais "top N com resto
agrupado", é toda categoria real do recorte, sempre, do maior ao menor
volume, sem exceção. Vale pros três gráficos (Marca, SDR, Closer) e também
pro "Por Etapa" do popup de Repetidos (`RepeatedDealsDrawer`, que já não
sofria o bug na prática — 12 etapas caberiam no corte de 12 — mas a régua
some de vez, sem exceção escondida em nenhum canto).

Cada barra continua clicável (`BarList.onSelect`) e filtra pelo(s) valor(es)
cru(s) que a compõem — `breakdownPorCategoria` ainda agrupa por RÓTULO
(`labelOf`, ex. `marcaLabel` funde `'Odonto Scale'`/`'Odonto Legacy'` numa
barra só — seção 3) guardando todos os valores crus em `BarRow.values`, pra
clicar numa barra de alias filtrar pelos dois nomes de uma vez.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (16 testes em
`dealDrawerShared.test.ts` — reproduz o caso real de 21/09 e um cenário de
20 categorias distintas, nenhuma vira "Outros"; fusão de alias sem perder
valor; bucket "Sem informação" ficando não-clicável de propósito) +
`oxlint` limpo nos arquivos tocados, via `~/ws-dashboard-build`. App exige
login — não visto renderizado.
### 2026-09-22 (2) — `espelho_rd_edge` varre o RD por funil (fim do teto de 10 mil)

A listagem do RD recusa página além de 10.000 resultados (`400 Result window is
too large, must be less than or equal to 10000`, confirmado em `page=51`). O
espelho listava o RD sem filtro, em 50 páginas × 200 — com a base em 9.846
deals, faltavam ~150 para ele começar a perder parte do RD sem avisar (o
`paginas_com_erro: [51..54]` que aparecia desde 16/09 era ele batendo no teto).

`supabase/functions/espelhar-rd/index.ts` (agora versionado — só existia
publicado): uma listagem por funil (`deal_pipeline_id`), maior hoje é o SDR
com 4.567. Funil acima de 9.000 é quebrado por etapa (`deal_stage_id`). Um
request sem filtro traz o total geral e o log ganha `checkpoint.cobertura`
(`total_rd`, `soma_fatias`, `deals_lidos`) — deal fora de funil conhecido
aparece como diferença, não some calado. `paginas_com_erro` volta a significar
erro de verdade (e marca a execução como `partial`).

Testado numa cópia só-leitura (`espelhar-rd-teste`, modo `?fase=`): 9.847 /
9.847 / 9.847, 0 erros, varredura em 63s. Forçando a quebra por etapa (SDR e
Prospecção Ativa) também 9.847 / 9.847. Soma dos 15 funis conferida contra o
total do RD via `pg_net`.

### 2026-09-22 — Supabase de Expansão pausado por falta de pagamento: auditoria de perda de dados

Projeto fora das **06:58 às 09:20 BRT**. **Nenhum dado perdido.** Tudo
gravado até a pausa sobreviveu. O risco era o que mudou no RD durante a
queda, porque o `wf_5` usa janela fixa de `agora − 60 min` em vez do watermark
gravado — na volta ele olhou só a partir de 08:20 BRT. Conferência contra o RD
via `pg_net` (token não sai do Vault): 409 deals com `updated_at` ≥ 06:00 BRT,
`deal_stage_histories` de cada um. 16 entradas de etapa durante a queda, todas
no banco; 13 perdas, todas com evento; 4 deals criados na queda, absorvidos pelo
`espelho_rd_edge` na volta. Nenhuma escrita corretiva necessária. Dados da
conferência em `_recuperacao_pausa_20260922` (RLS ligado). Supabase de
Marketing é outra conta e não foi afetado.

### 2026-09-21 (3) — Modo TV alterna sozinho entre Volta e Mês

Ideia do chefe do Junior. Ao lado do botão "Volta 3 de 4 · 15–21 set" entrou
**"Mês de Setembro"**, e a tela inteira alterna entre os dois a cada **30s**
(`TROCA_MODO_MS`). O botão ativo fica vermelho, com uma barrinha que enche até
a próxima troca. Clicar num botão troca na hora e reinicia o cronômetro.

- **Volta:** meta do time, closers, SDRs e pontos da Corrida só da volta
  atual. Metas escaladas (`fatorMetaCloser`/`fatorMetaSdr`) e ritmo esperado
  da volta (`pctDecorridoJanela('semanal', …)`, rodapé "fim da volta · 21 set")
- **Mês:** tudo acumulado no mês, com metas cheias e ritmo do mês

Os dois recortes ficam carregados ao mesmo tempo (`useMetasClosers` e
`useCorridaPerformance` chamados com e sem `janelas`), então a troca não espera
consulta. O conteúdo entra com um fade curto (`key={modo}`). Antes, a "Meta do
time" era sempre do mês. Agora ela segue o modo.

Verificado: build + testes em worktree, e visto renderizado com dado real em
1920×1080, incluindo a troca automática depois de 30s e o clique manual.

### 2026-09-21 (2) — Campanha de Metas ganha Modo TV (`/gp-setembro/tv`)

Junior quer a campanha na TV do time, mas a página normal é longa e feita pra
rolar. Nova rota **`/gp-setembro/tv`**: tela cheia, sem menu nem rolagem,
escura (mesmo clima da tela "Sprint da COF" que já roda lá), tudo dimensionado
em `vh` pra escalar em qualquer TV 16:9. Só o essencial:

- Cabeçalho: volta atual, dias pra bandeirada, relógio
- **Meta do time no mês** (R$ e unidades, barra com marcador do ritmo esperado)
- **Closers na volta atual**: pódio com foto, % da meta da volta (meta mensal
  × `fatorMetaCloser`, mesma regra da página), R$, vendas e barra vertical
- **SDRs na volta atual**: SQL e Diagnóstico vs. meta rateada (`fatorMetaSdr`)
- **Corrida de Performance**: pontos da volta nas trilhas SDR e Closer

Sem filtros: a volta é sempre a atual e vira sozinha na troca de semana. Dados
recarregam a cada 5 min (os hooks já faziam isso) e a página inteira recarrega
de hora em hora pra pegar deploy novo sem ninguém mexer na TV.

Rota fica **fora do `AppLayout`** (sem sidebar/GpStrip), mas atrás do mesmo
`PrivateRoute` + `PortaoDeAcesso` + `GuardaRota` — `permissaoDaRota` casa pelo
prefixo `/gp-setembro`, então vale a mesma permissão da aba. A TV precisa estar
logada uma vez. Botão "📺 Modo TV" no título da Campanha de Metas abre a rota em
nova aba. `diaDaCampanha`/`voltaDoDia` saíram da página pra
`metasCampanhaF1.ts` (testados) e as duas telas usam os mesmos.

Verificado: `npm run build` + `npx vitest run` (466 testes) em worktree fora do
OneDrive, e **visto renderizado com dado real** em 1920×1080 numa rota
temporária sem login (removida antes do commit).

### 2026-09-21 (7) — SDR creditado = dono antes da passagem pro Closer (férias da Xay)

Junior estranhou: a Xayane está de férias desde 09/09 (último dia 08/09) e
ainda tinha 42 MQL / 15 SQL / 17 DIAG / 14 SAL em setembro. **A maior parte
é legítima.** A tabela do SDR credita ao SDR que agendou todas as etapas
seguintes do deal, e 9 dos DIAG/SAL de setembro vêm de agendas dela de 25 a
31/08.

**Erro achado:** Javier e Ricardo Marques de Andrade (Inpot, SQL 17/09) foram
redistribuídos da Xay para a Sarah em 09/09 09:23 e agendados pelo Douglas
em 17/09, mas apareciam como Xayane. `sdr_posse` amostra o dono em
`ts_fim_sdr` (último `mudanca_etapa` na camada SDR, aqui o Contato Efetivo
de 04 e 06/09) e não via a `troca_responsavel`. Mesma família do bug de
03/09, que a `posse_atual` só corrigia para deal ainda na camada SDR.

**Fix 1:** fonte `handoff` em `vw_deal_ciclo` (regra na seção 4).
Simulado numa cópia paralela antes de aplicar. A 1ª versão mexia em 16 deals
Inpot de set/2025 (dono "desde sempre" sem troca) e em 3 do Odonto Scale de
jul/26 (2 ganhos, Aurélio → Sarah). Daí vieram as duas travas (corte em
01/08/2026 e ignorar dono sem troca). Resultado: **27 ciclos** trocam de SDR,
todos de ago–set/26: Thiago → Sarah 8 (6 em No Show devolvidos a ele em
15/09 para reagendar), Xayane → Sarah 6, Closer → SDR 7
(Douglas/Jéssica/Bruna na coluna SDR), vazio → SDR 3, outros 3. 0 Closers
alterados.

**Override respeitado:** Ricardo Lemos (SQL 04/09) tem `sdr_override` =
Xayane, confirmado pelo Junior em 04/09. A regra nova diria Sarah, e o
override vence.

**Fix 2:** CTE `perdas` de `vw_deal_eventos_ciclo` (regra na seção 4). Achado
no Edmir Domingues ("Tio da Xay"): perdido às 08:37, reaberto e perdido às
08:54 de 18/09. O SAL contava 2x. 13 deals na base com esse padrão, e 11
linhas saem de `vw_funil_vendas`.

**Checksum** (`vw_funil_vendas`): ganhos 54 e receita R$ 2.503.179,98
inalterados; linhas 7.520 → 7.510 (fix 2; +1 deal novo do sync no meio).
Fix de 21/09 (3) (IDA, Sarah como SDR) conferido intacto. Backups em
`_backup_viewdefs`: `vw_deal_ciclo_pre_handoff_20260921`,
`vw_deal_ciclo_pos_handoff_20260921`,
`vw_deal_eventos_ciclo_pre_mesmo_dia_20260921`. `REFRESH` da matview rodado
após cada fix.

**Xayane, set/26 (Inbound, 01–21/09):** 42/15/17/14 → **42/15/16/13**. SQL
não muda no total: saem Javier e Ricardo Marques, voltam Bruno Kreusch e
Rogério Correia (estavam com Douglas e Bruna como SDR). Hoje são 14 SQLs até
08/09 e 1 depois (Edmir, 10/09, indicação dela, criado no nome dela). O único
MQL pós-férias é "Gustavo Godoy treste": negócio de teste que escapa do
filtro por erro de digitação, pedido para apagar no RD. Material para o time:
https://claude.ai/artifact/5zQ3VhZXupZNBApyv8ASu9

**Limitação conhecida:** a API do RD não diz quem moveu a etapa. Se um Closer
agendar um deal ainda no nome do SDR, o crédito vai pro SDR. Corrigir caso a
caso com `atribuicao_manual.sdr_override`.

### 2026-09-21 (6) — Odonto Legacy sozinha também esconde Comitê

Mesmo mecanismo da entrada (5): `ETAPAS_AUSENTES_POR_MARCA['Odonto Scale']`
ganhou `'Comitê'` (não existe no funil Legacy do RD). Oportunidade COF segue
aparecendo — não foi pedido.

### 2026-09-21 (5) — Odonto Legacy sozinha esconde Interesse Reunião e Conexão

O funil Odonto Legacy no RD não tem essas duas etapas (Novos Leads →
Tentando Contato → Contato Efetivo → Reunião Agendada → Diagnóstico →
Negociação SAL → Documentação), então elas apareciam sempre zeradas. Novo
`etapasDaMarca(stages, marcas)` em `metrics.ts` (mapa
`ETAPAS_AUSENTES_POR_MARCA`): com **exatamente 1 marca** selecionada, tira
as etapas que não existem no funil dela. Com 2+ marcas nada muda (as outras
têm a etapa). Aplicado na Visão Macro (Performance, Aging, Atual) e no funil
SDR da aba Performance. Oportunidade COF e Comitê também não existem no
funil Legacy, mas ficaram de fora — o pedido foi só Conexão/Interesse
Reunião.

### 2026-09-21 (4) — Odonto Legacy: Funil Atual bate com o RD e SQL conta no próprio funil

Junior comparou o Funil Atual do Odonto Legacy com o RD (Em andamento): RD
21 Novos Leads / 243 Tentando Contato / 9 Contato Efetivo / 4 Reunião
Agendada; dash 1 / 242 / 9 / —.

**Novos Leads 1 × 21 — marca vazia.** 20 leads importados em lote hoje
(13:37–13:39) entraram no funil Odonto Legacy **sem o campo Marca no RD**
(conferido 1 a 1 pela API, não é atraso do espelho) e caíam na regra "deal
sem marca é invisível". `vw_funil_vendas` passou a usar
`COALESCE(s.marca, d.marca, 'Odonto Legacy' se s.id_funil = funil Legacy)`,
também no `WHERE`. Checksum: +20 linhas exatas (7.500 → 7.520, todas Em
andamento), ganhos 54 e receita R$ 2.503.179,98 inalterados, 0 linhas sem
marca.

**Reunião Agendada sem contar — regra nova do Junior.** Para Odonto Legacy
(e só pra ela) o agendamento conta na "Reunião Agendada" do próprio funil,
não na "Reunião Agendada SQL" do Closer. A etapa já era canonizada como
"Reunião Agendada SQL" (60 deals no histórico), mas a trava
`STAGE_ID_OBRIGATORIO` não aceitava o id dela. Virou
`idsEtapaObrigatoria(stage, marca)`: marca Odonto Legacy → etapa do funil
Legacy; demais → Closer. A do Closer passa a NÃO contar pra deal Legacy — os
6 deals Legacy que passaram por ela foram ida-e-volta de minutos, mesmo
dia. Como os eventos chegam ao front recortados pela janela, a marca do deal
tem que vir no evento: `vw_funil_etapas_v2` ganhou `marca_deal` (join por PK
com `deal_snapshot`, mesmo fallback do funil; contagem de linhas idêntica,
24.612; +~20 ms na página). Efeito: Atual Reunião Agendada 0 → **4**;
Performance set/26 SQL Odonto Legacy 0 → **5**.

**Não é bug do dash (dado do RD):** Tentando Contato 242 × 243 — o deal
`6aa020f3f24eaa0001d227ce` está no funil Odonto Legacy com Marca = **Lisô
Laser** no RD, então aparece na Lisô. Combinado com a regra do Scale
Partner (entrada (2)): Odonto Legacy → só a etapa do próprio funil; demais →
Closer ou Scale Partner (`idsEtapaObrigatoria`). **Achado, não alterado:**
Prospecção Ativa tem 7 "Reunião Agendada SQL" no próprio funil desde jun que
não contam — mesma situação, decisão pendente do Junior.

### 2026-09-21 (3) — SDR some quando a mesma pessoa também é Closer (Instituto do Autismo)

Junior reportou: no IDA a Sarah agendou 2 reuniões (André Luz, José Batista
de Almeida), mas o popup de SQL mostrava SDR "Sem informação" e Closer =
Sarah. O IDA não tem Closer ainda — a Sarah move o deal para "Reunião
Agendada SQL" do funil Closer sem trocar o responsável, e o fundador da marca
conduz a reunião.

**Causa.** Em `vw_deal_ciclo`, as 4 fontes de `nome_sdr` falhavam em
sequência: `evento` (a atribuição dos eventos é `backfill_dono_atual`, fora
do filtro `evento`/`legado_sdr`); `posse` achava a Sarah, mas era
**descartada** pela trava `sdr_po IS DISTINCT FROM closer_ciclo`, porque o
Closer eleito (`campo_rd`, "Closer responsável" do RD) também é a Sarah;
`campo_rd` do SDR vazio.

**Fix** (`CREATE OR REPLACE VIEW vw_deal_ciclo` + `REFRESH` da matview):
`sdr_posse` passou a trazer o cargo do dono (`nome_cargo_foto`), e a trava só
descarta o nome se o cargo **não** for `'SDR'` puro. É o espelho da trava por
cargo de 04/09 no lado do Closer. Simulado na base inteira antes de aplicar:
9.888 ciclos, **só 2 mudam** (exatamente os 2 do IDA, nulo → Sarah Padilha),
0 SDRs preenchidos trocados, 0 Closers alterados. `vw_funil_vendas` pós-fix:
7.500 linhas, 54 ganhos, R$ 2.503.179,98.

### 2026-09-21 (2) — Marca Scale Partner nas abas de Vendas

Junior pediu a marca Scale Partner (eventos) no filtro de Marca das abas de
Vendas. Ela não aparecia por três motivos, todos corrigidos:

**1. Eventos sem nome.** `registrar_stage_history` resolve nome de
etapa/funil em `rd_funis_etapas`, que nunca recebeu as etapas do funil
`6a99b60d62f84e00234789da`. 142 eventos desse funil (origens `api_sync` e
`api_espelho_edge`) tinham só `id_etapa` — sem `nome_etapa`, sem
`etapa_canonica`, e o deal sumia de `vw_deal_ciclo` inteira. Cadastradas as
7 etapas em `rd_funis_etapas` (Novo MQL → No Show, `pipeline_nome` =
'Scale Partner' — aparece também no painel de cadência) e preenchidos os
eventos pelo ID. Junto: a etapa `…89dd` (hoje "Tentando Contato") se chamava
"Contato efetivo"; os eventos e o snapshot com o nome antigo foram trocados
pelo nome atual (decisão do Junior). Backup de tudo em
`_backup_scale_partner_20260921` (203 eventos + 10 snapshots).

**2. Funil fora do allowlist.** `vw_funil_vendas` ganhou
`OR d.id_funil = '6a99b60d62f84e00234789da'` — **por ID**, não por nome.
Checksum: as 7.440 linhas anteriores idênticas, 54 ganhos e
R$ 2.503.179,98 inalterados; +60 linhas do funil, todas Inbound.

**3. Marca com outro nome.** O RD grava `'Scale Partner'`; o dashboard
conhecia `'We Scale'` (valor dos dados do Marketing). `MARCA_ALIASES`
ganhou `'Scale Partner' → 'We Scale'` e o rótulo virou "Scale Partner" em
todo o dashboard (`BRAND_LIST`, menu lateral, SOP). Chave `we-scale` e
marca canônica mantidas.

**SQL no funil Scale Partner conta.** Lá o SDR agenda e o deal fica no
funil, sem handoff pro Closer (confirmado pelo Junior) — então
`STAGE_ID_OBRIGATORIO` virou lista: Closer + `6a99b99218a2bb002df8ec61`.
Vale pros modos de evento e pro Atual/Aging (`currentStage`).

**Pendente, com o Junior:** 15 deals do funil com Marca ≠ Scale Partner no
RD (Lisô 9, Oral Unic 2, Eletrovias, Inpot, Odonto Legacy, We Scale) —
decisão: passam a Scale Partner. Troca no RD via
`docs/scripts/marca_scale_partner_20260921.py` (pede o token, não grava);
o espelho traz em ~15 min. Até lá eles contam nas marcas antigas.

Verificado: `npm run build` + `npx vitest run` (460 testes, 3 novos) em
worktree fora do OneDrive.

### 2026-09-21 — Funil "Eventos" renomeado para "Scale Partner" no RD

Funil `6a99b60d62f84e00234789da`. Levantamento de efeitos colaterais antes da
troca: **nada quebra**. Cadências (condições, `cadencia_etapas`, roteador de
webhook) e a detecção de `mudanca_funil` em `processar_deal_evento` usam
**ID**; o único workflow do TI que compara nome exige `'SDR'`. O RD já emitia
"Scale Partner" desde 21/09 14:09 BRT.

Aplicado no Supabase de Expansão (backup em `_backup_rename_eventos_20260921`):
nomes das cadências 8 e 12, rótulos de 3 condições (25, 26, 33) e 3 etapas
(20–22), os 8 assuntos de tarefa da cadência 12 (`cadencia_passos` 124–131,
"Eventos - Ligacao N" → "Scale Partner - Ligacao N" — seguro: a reconciliação
casa tarefa só por "ligacao/whatsapp N" via `extractKey`) e `nome_funil` dos
48 deals ainda com o nome antigo em `deal_snapshot`. `deal_eventos` mantém
"Eventos" no histórico — agrupar por `id_funil`, nunca por `nome_funil`.

### 2026-09-17 (2) — Aging vira a safra do período; Atual continua o estoque

Junior reportou: "a lógica do funil Aging e do funil Atual estão iguais,
mostram os mesmos dados" — e definiu a diferença que ele quer:

1. **Atual** — leads Em Andamento e em que etapa estão.
2. **Aging** — leads **criados no período filtrado**, Em Andamento, e em que
   etapa estão HOJE.

**Ele estava certo, e a causa era estrutural.** O Aging lia
`vw_deal_etapa_periodos` só com `data_saida is null` (= a etapa em que o deal
está agora) cruzado com os deals vivos, **sem nenhum recorte de período**. Ou
seja: as duas listas respondiam a mesma pergunta por caminhos diferentes, e o
período — a única coisa que deveria separá-las — não entrava em nenhuma das
duas.

**Agora os dois modos saem da MESMA função** (`computeEtapaAtual`, em
`src/lib/aging.ts`), lendo só `vw_funil_vendas`: deal vivo (`eh_ciclo_atual` +
`status_atual = 'Em andamento'`), etapa por `currentStage` (mantém a trava de
"Reunião Agendada SQL" só no Closer), tempo parado na etapa pela coluna
`data_<etapa>` da própria linha e tempo em andamento desde o `data_novo_mql`.
A ÚNICA diferença é o `PeriodWindow`: Aging passa a janela do filtro, Atual
passa `null`. Mesma coisa no popup de deals da etapa (`dealsInEtapaAtual`), pra
lista e número nunca divergirem.

**"Criado no período" = `data_novo_mql`**, escolha confirmada pelo Junior —
mesma convenção que o toggle "Deals criados no período" já usa como safra.
Deal sem MQL fica fora do Aging (não há data de criação de lead pra comparar);
medido, são **10 de 960** deals vivos no Inbound.

**Impacto medido** (17/09/2026, Inbound, Consolidado, período = set/2026):

| Etapa | Atual | Aging (set) |
|---|---|---|
| Tentando Contato | 428 | 319 |
| Contato Efetivo | 227 | 142 |
| Interesse Reunião | 148 | 68 |
| Conexão | 83 | 40 |
| SQL · Reunião Agendada | 17 | 14 |
| Diagnóstico | 8 | 8 |
| SAL | 16 | 8 |
| Oportunidade | 4 | 0 |
| Comitê | 3 | 2 |
| Pré-Contrato | 1 | 0 |

**Nota pra Prospecção Ativa:** os 1.347 deals vivos dessa origem têm 100% do
MQL em ago/2026 (a importação de lista fria), então no toggle dela o Aging de
setembro vem **vazio** — está certo, nada foi criado no período. O estado
vazio do Aging agora diz isso com o período no texto, em vez do genérico
"nenhum negócio em aberto".

**Infra que saiu de cena.** `useFunilAging.ts` deletado (era o único
consumidor de `vw_deal_etapa_periodos` e `vw_leadtime_stats`), junto com o
tipo `EtapaPeriodoRow` e as funções `computeAging`/`dealsInAging`. Efeito
colateral bom: o modo Aging deixou de disparar uma busca paginada de milhares
de linhas — agora reaproveita os dados que a página já tem. As duas views
ficam intactas no banco, sem consumidor.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (457 testes, 16 novos
em `aging.test.ts` cobrindo safra × estoque, trava do Closer, deal sem MQL,
data futura e o espelho lista↔contagem) em worktree fora do OneDrive. Números
das duas leituras conferidos por SQL contra a base real antes do deploy.

### 2026-09-16 (2) — Linha do Tempo do deal (Pista com zoom Macro · Etapas · Micro)

Aba nova em Vendas: `/linha-do-tempo` (lista de deals) → `/linha-do-tempo/:idDeal`
(pista visual da vida inteira do deal, com zoom Macro/Etapas/Micro). Junta as
3 fontes que o dashboard ainda não usava de fato (`deal_eventos` já era lido
por outras telas em agregado, mas nunca deal-a-deal; `db_tarefas_sdr` e
`DB_Reunioes_MeetRox` estavam nas pendências da seção 8 desde 14/08 como
"ainda não usados") — etapas, no-show, perda, ganho, reciclagem, troca de
responsável, mudança de funil/campo, tarefas do SDR e reuniões do MeetRox —
num único traçado por deal, respeitando ciclo (reciclagem vira novo trecho na
pista) e camada (SDR/Closer/MQL).

**Blocker achado testando com dado real, corrigido nesta sessão.** A 1ª versão
lia `deal_eventos`/`db_tarefas_sdr`/`DB_Reunioes_MeetRox` direto — e a pista
renderizava vazia pra todo mundo, só o cabeçalho (que vem de `vw_funil_vendas`)
funcionava. Causa: `supabaseVendas.ts` nunca autentica (`persistSession:
false`, o login vive no projeto de Marketing), então toda consulta ao Supabase
de Expansão roda como role `anon`. Medido: `deal_eventos` tem RLS ligado e
**zero** políticas; `db_tarefas_sdr` e `DB_Reunioes_MeetRox` têm 1 política
cada, só pra `authenticated`. As 3 tabelas voltam vazias pro anon, sem erro —
os outros 7 hooks de Vendas nunca bateram nisso porque nenhum lê tabela crua,
só view (que roda com os direitos do dono e contorna o RLS por baixo). Fix:
`useDealTimeline` passou a ler 3 views novas (`vw_deal_timeline_eventos`/
`_tarefas`/`_reunioes`, mesmas colunas, mesmo filtro) em vez das tabelas —
mesmo padrão do resto do dashboard, planejamento que devia ter previsto isso
desde o início.

**A tela continua em branco em produção até o script
`docs/sql/2026-09-16-linha-do-tempo-views.sql` ser rodado** — ele só cria as
3 views, não foi aplicado nesta sessão de propósito (não crio view no banco de
produção sem o Junior rodar). O script tem um bloco A (obrigatório, só
metadado — etapa, tipo de tarefa, duração, nota de reunião) e um bloco B
opcional, comentado: decide se anotação de tarefa e resumo de reunião (nome de
cliente, objeção, valor discutido) ficam legíveis por quem tiver a anon key —
que hoje é pública. Bloco A sozinho já faz a tela funcionar; o Junior decide
se roda o B também.

**Decisões que dariam bug se não documentadas:**
- Reunião liga ao deal por `coalesce(id_deal, crm_deal_id)` — `id_deal` só
  está preenchido em 8 de 1.550 linhas de `DB_Reunioes_MeetRox`.
- Handoff SDR→Closer emite a mesma etapa 2x em segundos; dois momentos
  consecutivos na mesma etapa só fundem em um nó se a diferença for **menor
  que 5 minutos** — medido em `deal_eventos`, 1.833 de 2.699 repetições
  consecutivas de etapa acontecem em ≤1 minuto (o handoff) contra 396 com mais
  de 1 dia de diferença (reentrada real, que a fusão não pode engolir).
  Threshold folgado de propósito acima do que foi medido, pra não fundir uma
  reentrada rápida de verdade por engano.
- Etapa que `resolveStage` não reconhece vira nó cinza com o nome cru, nunca
  some — histórico do deal sem buraco, mesmo em funil legado.

Ver seção 5 para o mapa completo de módulos (`src/lib/timeline/`, os hooks
`useDealTimeline`/`useZoomPan`, `src/components/timeline/`).

Verificado: `npm run build` (tsc -b) + `npx vitest run` (434 testes,
inalterados — a mudança no hook não tem teste próprio, é só o nome da tabela
consultada) + `oxlint` limpo no arquivo tocado, em worktree fora do OneDrive
(`~/ws-dashboard-worktree-timeline`). Coluna a coluna, o `select` do hook bate
1:1 com a view (conferido antes de editar, não só assumido). Não visto
renderizado — a tela depende das views, que ainda não existem no banco. PR #163.

### 2026-09-16 — Meta de conversão nos cards de Performance, por marca e por pessoa

Junior: o time abre a Performance pra ver a performance individual, vê o
funil e as conversões de cada etapa, mas não tem referência nenhuma de
quanto seria o ideal — "eles querem saber o quão longe estão do ideal de
cada conversão". Pedido: meta nos dois quadrantes (`Conversões — topo do
funil`, do SDR, e `Conversões — fundo do funil`, do Closer), **volátil aos
filtros de pessoa e marca** — o Douglas se seleciona e vê as metas dele;
troca a marca e vê outras metas.

**Fonte: `DB_Metas_Performance`**, a mesma tabela (pessoa × marca × mês)
que já alimenta os cards de meta da página. A meta de conversão é a razão
entre as metas de VOLUME das duas etapas:

```
meta de conversão = Σ meta(etapa destino) ÷ Σ meta(etapa origem)
```

Como as metas de volume já são por pessoa e por marca, a conversão herda
as duas dimensões de graça, e acompanha sozinha quando o Hub de metas
publica um mês novo — sem tabela nova, sem cadastro paralelo.

**`DB_Metas_Conversao` NÃO é a fonte** (a tabela existe e o nome engana).
Cadastrada em 02/07/2026 com valores **idênticos nas 7 marcas**, sem
dimensão de pessoa, nunca consumida, RLS ligado com zero policies, e
contradizendo as metas do mês: ela diz SQL→Diagnóstico 90%, as metas de
set/26 dão 59%. Continua morta — não usar.

**Regras** (`src/lib/metaConversao.ts`, puro e testado):
- Etapas de SDR (SQL, Diagnóstico, SAL) saem das linhas de SDR; as de
  Closer (COF, Fechamento) das linhas de Closer. Quando um Closer precisa
  de SAL/Diagnóstico no denominador (`SAL → COF`, `SAL → Fechamento`), usa
  a meta **da marca** — a linha do Closer na tabela só traz COF, vendas e
  receita.
- Filtrar uma pessoa **estreita o universo de marcas** às marcas dela: com
  o Douglas selecionado, até o `Diagnóstico → SAL` vira o da Inpot, em vez
  de mostrar o consolidado ao lado de números que já são só dele.
- Uma marca só entra na razão com as **duas pontas > 0** — senão Odonto
  Scale (5 vendas, zero COF em set/26) estouraria o COF→Fechamento somando
  numerador sem denominador. Meta ausente e meta zerada são indistinguíveis
  depois da soma, então as duas caem fora.
- Meta só com período de **1 mês exato**, mesma regra dos cards de volume.

**As duas linhas sem meta derivável.** `MQL → SQL` fica "sem meta" —
**não existe meta de MQL em nenhuma tabela de meta da Expansão**
(procurado: o funil cadastrado em `meta_marca_etapa` começa em `Ligações →
Reunião Agendada SQL`; o único "MQL com meta" é o pacing da Visão Geral,
lado Marketing, derivado de baseline histórico, não meta de pessoa).
`SQL → No-show` ganhou teto fixo de 10% (`META_NO_SHOW_MAX` em
`constants/metasVendas.ts`, decisão do Junior), com a **cor invertida** —
ficar abaixo do teto é o bom resultado.

**Visual.** Abaixo do número grande: `Meta 59,2%` em cinza + chip com a
distância em p.p. (verde acima da meta, vermelho abaixo). Sem barra e sem
selo de Gargalo/Melhor — o card segue como ficou no PR #87, onde esses dois
foram removidos justamente porque a polaridade não é universal.

`useMetasPerformance` passou a devolver também as linhas cruas (`rows`) —
`aggregate()` colapsa a marca, e a meta de conversão precisa do cruzamento
pessoa × marca.

Números conferidos por SQL contra a base real (set/2026): consolidado SDR
59,2% / 63,4% / 37,5%; Oral Unic 57,1% / 62,5% / 35,7%; Douglas 65,3% /
37,9% / 47,2% / 17,9%; Aurélio em Oral Unic 45,5% de COF→Fechamento e em
Viva 38,5%.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (399 testes, 10
novos em `metaConversao.test.ts`) + `oxlint` limpo, em worktree fora do
OneDrive. **Visto renderizado** numa rota temporária sem autenticação
(removida antes do commit): metas batendo com o SQL, sensibilidade a marca
e a pessoa confirmada na tela, polaridade do no-show conferida pelas cores
computadas. Sem mudança de banco, sem migration, sem RLS. PR #161.

### 2026-09-15 (2) — "Último acesso" congelado na tela de acessos

Junior aparecia "há 29 dias" usando o dashboard todo dia. `auth.users.last_sign_in_at`
só muda em login com senha; quem continua logado só renova a sessão (medido:
login 17/08, sessão renovada hoje). `acesso_listar_usuarios()` passou a devolver
`greatest(last_sign_in_at, max(auth.sessions.updated_at/refreshed_at))` —
`docs/sql/2026-09-15-acesso-ultimo-acesso.sql`, rodado pelo Junior no SQL Editor.
Sem mudança no front. "Nunca entrou" continua olhando só `last_sign_in_at`.

### 2026-09-15 — Controle de acessos: várias marcas por pessoa, restrição em todas as abas, filtros e ordenação

Pedido do Junior depois de ver a tela no ar (PR #144):

**Marcas viram lista.** `acesso_usuarios.marca text` → `marcas text[]`
(`docs/sql/2026-09-15-acesso-multimarca.sql`, rodado por ele no SQL Editor —
DDL no banco de Marketing é barrada pelo classificador do Claude Code).
`minhas_permissoes()` devolve `marcas` (e `marca` = 1ª, só pra transição);
`acesso_listar_usuarios()` recriada com `marcas`. `null` = todas as marcas.

**Restrição de marca vale em todas as telas que têm filtro de marca**
(`TELAS_COM_FILTRO_DE_MARCA` em `src/lib/permissoes.ts`): Visão Geral, Saúde
da Marca, S&OP Marketing, Visão Macro, Performance, Análise de Perda. A pessoa
escolhe entre as marcas dela; "nada selecionado" = soma das marcas dela, nunca
o Consolidado. Pontos de aplicação: `restringirMarcas()` (puro, testado) em
`SharedFiltersContext` (as 3 abas de Vendas herdam), `FilterBar` (opções e
rótulo "Todas as suas marcas"), `VisaoGeral` (BrandSelect/StatusTable),
`AppLayout` (sub-itens de Saúde da Marca e marca ativa) e `SopMarketing`
(slides filtrados). Meta & OKRs, Campanha de Metas, Análise de Objeções, Metas
e todas as ações seguem **bloqueadas** pra quem é limitado a marcas — mostram
dado do time ou de todas as marcas juntas (decisão do Junior).

**Aba Usuários:** filtros (busca, Situação, Tipo de acesso, Marca — inclusive
"sem limite") e ordenação por coluna (Pessoa, Tipo, Marcas, Situação, Último
acesso; "nunca entrou" sempre no fim). Lógica em `filtrarUsuarios`/
`ordenarUsuarios`/`proximaOrdem` (`src/lib/acessosAdmin.ts`, testada). Marcas
editadas num modal (todas × só algumas + checklist), também no convite.

**Limite de sempre:** nas abas de Vendas os dados de todas as marcas ainda
chegam ao navegador e são filtrados na tela — só a entrega 2 fecha isso.

### 2026-09-14 — Controle de acessos: tela Usuários & Acessos (entrega 1 de 2)

Junior pediu um "login forte": até aqui qualquer conta do Supabase Auth
(Marketing) via e fazia tudo — `PrivateRoute` só checava sessão. A única
restrição era um papel `marca` em `app_metadata` (2 franqueados Inpot),
editável só pelo painel do Supabase. Gabriel (dono do banco de Marketing)
autorizou a mudança.

**Modelo (Supabase de Marketing, `docs/sql/2026-09-14-acesso-usuarios-papeis.sql`):**
- `acesso_papeis` (tipos de acesso editáveis; `acesso_total` só no
  Administrador; `sistema` = não apaga/renomeia), `acesso_papel_permissoes`
  (papel × chave), `acesso_usuarios` (usuário → papel, `marca` opcional, `ativo`).
- `minhas_permissoes()` (o app lê ao carregar e ao voltar pra aba),
  `tem_permissao(chave)` (RLS e Edge Functions — é o que a entrega 2 vai usar
  nas views), `acesso_listar_usuarios()` (junta `auth.users`, só pra quem gerencia).
- Travas no banco: sempre sobra 1 administrador ativo; papéis padrão não
  apagam; RLS com grants por coluna (cliente não consegue marcar `acesso_total`).
- Carga inicial: Junior e Gabriel = Administrador; os 2 da Inpot = "Cliente da
  marca" travado em `inpot`; os outros 28 = "Acesso total (legado)" (tudo menos
  gerenciar usuários). Ninguém perdeu acesso no deploy.

**Catálogo de permissões no código** (`src/lib/permissoes.ts`, testado): 10
telas (`aba.*`) + 4 ações (`acao.metas-publicar`, `acao.okrs-editar`,
`acao.assistente-ia`, `acao.usuarios-gerenciar`). Tela nova no dashboard =
1 linha em `ABAS`; só o Administrador ganha acesso automático.
**Usuário com marca definida só passa das telas que sabem travar marca**
(Visão Geral, Saúde da Marca) e nenhuma ação — mesmo que o papel marque mais.

**Front:** `AcessoProvider` + `PortaoDeAcesso` (sem acesso → tela "sua conta
ainda não tem acesso"; desativado → desloga; erro → falha fechada) e
`GuardaRota` (substitui `RoleGuard`, removido) no `App.tsx`. Menu, sub-abas
de Vendas, assistente IA, botão "Atualizar valor" (OKRs), "Ativar" e
"Publicar" (Hub de Metas) seguem a permissão. `useAuth` voltou a ser só
sessão. Tela nova `/acessos` (só com `acao.usuarios-gerenciar`): aba Usuários
(convidar por e-mail, trocar tipo/marca, desativar/reativar, último acesso) e
aba Tipos de acesso (criar/editar/apagar com checklist). `/definir-senha`
recebe o link do convite.

**Edge Functions:** `gerenciar-usuarios` (nova, Marketing) — convidar
(`inviteUserByEmail`; conta existente recebe link de redefinir senha),
definir_acesso, desativar (ban + apaga `auth.sessions`), reativar.
`gravar-meta` (Expansão) passou a exigir `acao.metas-publicar` via
`tem_permissao` no Marketing — **checagem no servidor, não só no botão**.

**Limite honesto:** o resto das permissões é aplicado no app, não no banco. As
views de Vendas continuam legíveis pela chave anon sem login — é a entrega 2
(pendência abaixo).

### 2026-09-14 (3) — Hub de Metas: versões por mês + layout novo

Junior perguntou se as metas lançadas ficavam salvas como lançamento, porque o
chefe queria um forecast (meta menor) sem perder o original. **Não ficavam**:
publicar de novo apagava e regravava o mês inteiro, e o `meta_log` só guardava
"publicado", sem os números. Nenhum mês tinha sido publicado pelo Hub ainda,
então deu pra mudar o modelo sem migrar dado.

**Modelo novo (decisão do Junior):** cada publicação vira uma **versão imutável**
do mês (V1 lançamento, V2+ forecast/revisões, com nome e motivo). Só **uma**
fica ativa por mês e é ela que o dashboard inteiro usa. Dá pra ativar a V2 e
depois voltar pra V1.

- `meta_versao` (nova): número, rótulo, motivo, `ativa`, `linhas_espelho`
  (jsonb com as linhas exatas de `DB_Metas_Performance`, congeladas na
  publicação). Índice único parcial garante 1 ativa por mês.
- `meta_semana` e `meta_marca` passaram a pertencer à versão (`meta_versao_id`);
  `meta_mes` virou só o contêiner do mês (perdeu status/publicado_*).
- Triggers `*_imutavel` bloqueiam UPDATE/DELETE no conteúdo de versão publicada
  e em `meta_versao` (exceto `ativa`/`ativada_*`). Versão nunca é apagada.
- `publicar_meta_versao(p jsonb, autor, ativar)` e `ativar_meta_versao(id, autor)`:
  uma transação cada, execução só pra `service_role`. **Ativar regrava
  `DB_Metas_Performance` do mês a partir de `linhas_espelho`**, então reativar a
  V1 devolve os números da V1 mesmo que o motor mude depois.
- Edge Function `gravar-meta` (v5, `verify_jwt: false`) só valida a sessão e
  chama uma das duas funções.
- Setembro/2026 importado como **V1 · Lançamento (ativa, origem `importado`)** a
  partir das 17 linhas que já estavam no banco. Funil por marca reconstruído
  com etapas fixas e pessoas com peso igual; distribuição semanal não importada
  (`meta_closer_semana` é por pessoa somando marcas, não dá pra separar).

**Achado junto:** o espelho do Hub não gravava `meta_volume_sal` (SAL), que
`useMetasPerformance` lê. Publicar pelo Hub zeraria a meta de SAL no dash.

**Layout:** stepper numerado; Passo 0 virou "Mês e versões" (lista com Ativar /
Nova versão a partir desta); seletor de mês em 2 selects (o `<input type="month">`
nativo parecia não responder ao clique); Passo 6 publica como V{n} comparando
com a versão ativa. Estilos compartilhados em `src/components/metas/metasUi.ts`.
Também: "Começar do zero" deixava as semanas vazias, e trocar de mês não limpava
o rascunho.

Verificado: build + 317 testes; SQL com rollback (publicar V1/V2, ativar V2 →
espelho muda, reativar V1 → volta idêntico, UPDATE bloqueado); reativar a V1 de
setembro gera md5 idêntico às 17 linhas atuais.

**Pendente:** `gravar-meta` valida sessão mas não o papel (`admin`) — hoje só a
UI restringe `/metas` via `RoleGuard`.

### 2026-09-14 (2) — Cabeçalhos de tabela/lista quebrando linha no celular

Junior testou o PR #141 no celular real e mandou print: na aba Campanha de
Metas, "Metas por Marca", os cabeçalhos "META UN"/"REAL UN" quebravam em duas
linhas ("META" / "UN"). Pedido: nenhuma palavra ou número pode quebrar linha,
e aplicar sem passar por aprovação de novo.

Causa: `thMarca`/`thHist`/`thTicket` (Campanha de Metas), os cabeçalhos das
tabelas SDR/Closer (Performance) e do heatmap Motivo×Etapa (Análise de Perda)
não tinham `whiteSpace: 'nowrap'` — com a coluna estreita no celular, o
navegador quebra no espaço entre as duas palavras. Adicionado `nowrap` nos
quatro pontos; as tabelas já tinham `rs-scroll-x` com `minWidth`, então forçar
nowrap só faz o conteúdo crescer dentro do scroll, sem vazar.

**Achado no processo, não no print do Junior:** a lista de etapas do modo
Aging/Atual (Visão Macro) também tinha esse cabeçalho quebrando
("Média em andamento" → "Média em" / "andamento"), mas não tinha rolagem
horizontal — só `nowrap` ali teria feito o texto vazar por cima do valor ao
lado (visto renderizado antes de decidir a correção: "MÉDIA EM AN" sobrepondo
"10d"). Corrigido enrolando a lista inteira em `rs-scroll-x` com colunas em px
fixo (150px pra "Média em andamento" caber), no mesmo padrão das outras
tabelas — e removido o token `--etapa-col` que só servia pro layout antigo
sem scroll.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (317 testes) + oxlint
limpo, em worktree fora do OneDrive. Visto renderizado em 375×812 com bypass
de login só em dev (removido antes do commit) — Metas por Marca, tabela SDR
da Performance, heatmap da Análise de Perda e a lista de etapas em Aging/Atual
(as duas colunas de média rolando lado a lado, sem sobrepor). PR aberto e
mesclado sem aprovação prévia, por pedido explícito do Junior nesta sessão.

### 2026-09-14 — Dashboard responsivo: celular, tablet e desktop

Junior pediu layout bom em qualquer formato. Diagnóstico no celular (375px),
antes: o menu lateral fixo ocupava 260px e sobravam ~110px de conteúdo; a
barra de filtros empilhava os 10 controles e, grudada no topo, cobria a tela;
grades fixas de 6/5/4 colunas; tabelas SDR/Closer em grid de colunas em px,
cortadas pelo `overflow: hidden` do card; popups a 96vw com cabeçalho, gráficos
e filtros fixos, deixando 1/3 da tela pra tabela; calendário do filtro de Dia
com 450px de largura.

**Escopo.** Esqueleto compartilhado (`AppLayout`, `Sidebar`, `PageTop`,
`FilterBar`, `MultiSelect`, `DateRangePicker`, os 5 popups de Vendas,
`TrapFunnel`, faixa e intro do Modo GP) + abas de Vendas (Visão Macro,
Performance, Análise de Perda, Campanha de Metas, Metas). **Fora:** páginas de
Marketing (do Gabriel — herdam menu e topo novos, grades internas seguem
fixas; ver pendência na seção 8) e Análise de Objeções (iframe).

**Como.** Três mecanismos, porque inline style não aceita media query (ver
armadilha na seção 7): tokens + classes `rs-*` em `src/styles/responsive.css`;
hook `useMediaQuery` (`MQ_CELULAR` ≤640px, `MQ_COMPACTO` ≤1023px) só pra mudança
de estrutura; container query no funil (`.rs-trap`), que encolhe a coluna de
custo pela largura do card e não da tela.

**O que muda:**
- **Compacto (≤1023px):** menu vira gaveta sobreposta — hambúrguer, fundo
  escurecido, Esc e navegação fecham, e a preferência salva de menu
  aberto/fechado do desktop não é tocada. A `FilterBar` vira uma linha
  (botão Filtros + resumo "Consolidado · Setembro 2026" + contador de filtros
  extras + reset), gruda logo abaixo da barra do topo (o hambúrguer continua
  alcançável) e abre um painel inferior com os mesmos controles, aplicando na
  hora. Filtro obrigatório vazio deixa botão e resumo em vermelho.
- **Sidebar fechada some de verdade** (vale no desktop também): o glass tem
  12px de margem e `translateX(-100%)` deixava uma lasca; agora desloca com a
  margem e ganha `visibility: hidden`, então os itens saem do Tab.
- **Grades:** KPIs 6 → 3 (≤1279) → 2 (≤640) → 1 (≤380); os cards de ritmo da
  Performance vão pra 1 coluna no celular; funil + laterais (Visão Macro) e
  Classificação + cards (Campanha) empilham abaixo de 1100px.
- **Tabelas largas** (SDR/Closer da Performance, Histórico e Metas por Marca
  da Campanha, funil por marca em Metas): rolagem horizontal com largura mínima.
- **Popups:** 100vw no celular; no popup de etapa, gráficos + filtros + tabela
  rolam juntos; listas "Por Marca/Por SDR" quebram em 1 coluna.
- **Calendário do Dia:** atalhos viram chips em cima do calendário, dias com 36px.
- **Análise de Perda:** separadores do card escuro viraram gap de 1px (valem
  lado a lado e empilhado). **Performance:** divisórias do card Conversões por
  sombra na célula — com número ímpar de itens a célula vazia ficava cinza.

**Bug de brinde:** `var(--ws-brand)` (token inexistente, mesmo bug de
09/09 (4)) em `HubMetas`, `PassoFunilMarca` e `PassoRevisarPublicar` →
`--brand-accent`. O passo ativo do assistente de Metas e os botões "Copiar do
mês anterior" / "Publicar mês" estavam transparentes.

Desktop (≥1280px) sem mudança visual — conferido: 6 colunas de KPI, funil e
laterais em 1,5:1, barra de filtros aberta.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (317 testes) + `oxlint`
sem avisos novos, em worktree fora do OneDrive. **Visto renderizado** em
375×812, 768×1024 e 1440×900 com bypass de login só em dev (removido antes do
commit): Visão Macro (funil, painel de filtros, calendário do Dia, gaveta do
menu, popup de etapa), Performance, Análise de Perda, Campanha de Metas e
Metas — varredura por script sem nenhum elemento vazando da largura da tela.
Nota pra quem for testar no painel de navegador: depois de rolar via script, a
captura às vezes mostra uma faixa branca no topo — é artefato da captura
(`header.getBoundingClientRect().top` = 0), não do layout.

### 2026-09-15 (7) — Abas de Vendas carregam em paralelo, com cache entre abas; eventos paginavam errado

Junior: a Visão Macro voltou a levar ~10 s pra carregar.

**Não era o banco.** Logs da API (24 h): cada página de `vw_funil_vendas`
volta com p50 ~230 ms / p95 ~350 ms, só 1 request acima de 3 s; refresh da
matview estável em ~2,4 s há 10 dias; plano Pro, sem throttling. O gargalo era
o **cliente**: `useFunilVendas` baixava a base inteira (5,9 mil linhas Inbound,
~7 MB cru / ~650 KB gzip) em **6 páginas em série**, e `useFunilEventos` em
mais 3–7 — qualquer oscilação de rede multiplicava por página. Medido do Mac do
Junior, mesma sequência: 31,9 s / 26,2 s / 4,0 s. E cada troca entre Visão
Macro, Performance e Análise de Perda baixava tudo de novo.

**Fix, só front (nenhuma view/tabela tocada):**
- `src/lib/paginacao.ts` (novo, testado) — `buscarTodasPaginas`: 1ª página
  com `count=exact`, demais em paralelo com limite de concorrência (4 em
  vendas, 3 em eventos — cada página de eventos recalcula a view inteira,
  ~450 ms). Contagem em `vw_funil_vendas` custa 45 ms. Medido com conexão
  reaproveitada (como o browser): vendas Inbound 2,4–14 s → **~1,0 s**;
  eventos set/26 1,55 s → 0,8 s.
- `src/lib/cacheConsulta.ts` (novo, testado) — cache em memória por chave,
  dedup de carga em voo, erro não sobrescreve o último valor bom, máx. 16
  chaves. Os dois hooks mostram o cache na hora ao montar e só revalidam em
  segundo plano se ele tiver > 60 s. Troca de aba fica instantânea. Polling de
  5 min e botão de refresh inalterados. Arrays compartilhados por referência —
  **nenhum consumidor pode mutar as linhas** (conferido: nenhum muta hoje).

**Bug de contagem achado no caminho.** `useFunilEventos` ordenava só por
`dia` — milhares de empates — e OFFSET sobre ordem com empate devolve páginas
sobrepostas. Determinístico (mesma resposta sempre), por isso nunca apareceu
como flutuação: set/26 Inbound vinha com **81 eventos duplicados e 81
faltando**. Agora a ordem desempata por todas as colunas selecionadas
(`rn_deal_etapa_mes` distingue as repetições legítimas). **Números de etapa
mudam** — set/26 Inbound, deals únicos: Novo MQL 802→818, Tentando Contato
585→609, Contato Efetivo 277→282, Conexão 112→117, Interesse Reunião 134→140,
SQL 59→61; ago/26 muda 0–8 por etapa; Prospecção Ativa (1 página) sem
diferença. `vw_funil_vendas` não perdia linha (chave única conferida), mas
ganhou desempate `id_lead, ciclo` por garantia.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (350 testes, 16 novos)
+ `oxlint` limpo, em worktree fora do OneDrive. Teste de integração temporário
(removido antes do commit) com supabase-js contra a base real: vendas Inbound
5.925 e Prospecção 1.758 linhas **idênticas** ao caminho antigo, `count` =
linhas, 0 chave duplicada; eventos set/26 2.904 linhas, 0 duplicata, igual à
leitura sequencial com ordem total. App exige login — não visto renderizado.

**Fora do escopo, registrado:** subir "Max rows" da API do Supabase (1 request
só) é config global do projeto — não aplicado. `remix-dashboard-expansao.lovable.app`
faz ~4,6 mil requests/dia no mesmo banco (algumas RPCs com timeout). Visão
Geral/Saúde da Marca seguem lendo `vw_marketing_funil` (~6,9 mil requests/dia,
até 6 hooks por página) com paginação sequencial.

### 2026-09-15 (6) — Filtros do pop-up de deals: nome à mostra e opções cruzadas

Junior: nos pop-ups de deals, os 5 filtros mostravam todos o mesmo texto
("Todas") e ele tinha que abrir um por um pra descobrir qual era qual.

**Causa:** o botão do `MultiSelect` renderiza só o *resumo* da seleção — o
`label` aparece dentro do popover, não no botão. Na `FilterBar` isso não
incomoda porque cada controle já tem o nome em cima (`labelStyle`); no
`StageDealsPanel` os controles estavam soltos numa linha depois de um
"Filtrar por" genérico. Fix: helper `CampoFiltro` põe o nome em cima de cada
um (MARCA · FUNIL · FONTE · SDR · CLOSER), mesmo padrão visual da barra do
dashboard; o "Filtrar por" sai, virou redundante. `MultiSelect` não mudou.

**Junto, as opções passaram a ser cruzadas entre si** (o Junior cobrou que a
lista siga "certinho os dados que aparecem na tabela"). Antes cada filtro
listava os valores de TODOS os deals do recorte: com Marca = Inpot, o filtro
de SDR seguia oferecendo gente que não tem nenhum deal de Inpot — escolher
zerava a tabela. Agora as opções de um campo saem das linhas que sobram
depois dos OUTROS 4 filtros, mesma regra "estilo Excel" que a `FilterBar` já
usava desde 31/08 (`funilFilterOptions`), inclusive o escape hatch: o valor
já marcado continua na lista mesmo sem linha restante, senão não dava pra
desmarcar. O próprio campo não se estreita — senão Marca colapsaria na marca
escolhida e não daria pra trocar sem limpar.

O recorte do dashboard (origem, marca, período, fonte, SDR/Closer da barra)
já vinha aplicado antes, via `scoped`/`dealsInStage` — isso não mudou; o
cruzamento novo é só entre os 5 filtros de dentro do pop-up.

**Implementação.** A lógica saiu do `useMemo` do hook pra duas funções puras
em `useStageDealsFilters.ts` — `filtrarStageDeals` e `opcoesCruzadas` —, as
duas testadas. Vale de uma vez pros 3 lugares que usam o painel: Visão Macro,
funil da Performance e os pop-ups dos cards da Performance (entrada (5)).
`MqlDrawer` (abas de Marketing) ficou de fora de propósito: usa `<select>`
nativo cujas opções já se identificam ("Todas as campanhas", "Todos os
anúncios").

Verificado: `npm run build` (tsc -b) + `npx vitest run` (329 testes, 7 novos
em `useStageDealsFilters.test.ts`) + `oxlint` limpo, em cópia fora do
OneDrive. **Visto renderizado** contra a base real (cópia de teste com login/
RoleGuard desligados, patch fora do commit): no pop-up do card MQL os 5
rótulos aparecem sobre os controles e, marcando Marca = Inpot (58 de 768
deals), o filtro de SDR passou de 7 opções pra 3 (Douglas, Sarah Padilha,
Xayane) — sumiram Vanessa Daniel, Thiago e Bruna, que não têm MQL de Inpot.
Console sem erros.

### 2026-09-15 (5) — Performance: cards abrem em qualquer período e o popup mostra os deals

Junior pediu 2 ajustes nos cards da aba **Performance** (exemplificou no SDR,
mas vale igual no Closer).

**1. O popup só abria com 1 mês selecionado.** No modo **Dia** (e em
trimestre/ano/multi-mês) o card não era clicável: `onClick` era condicionado a
`mesUnico && metaTimeSel.metaX > 0`, porque o desdobramento por pessoa era
construído inteiro em cima da meta MENSAL (ritmo do mês, "esperado até hoje",
meta do dia). Agora **todos os 9 cards** (SDR: MQL · SQL · Diagnóstico · SAL;
Closer: Diagnóstico · SAL · COF · Fechamentos · Receita) abrem em qualquer
recorte. A meta por pessoa passou a ter 3 leituras:

- **1 mês selecionado** — inalterado: ritmo + anel "Hoje" (SQL/Diag/SAL/COF) ou
  Realizado × Meta do mês (Fechamentos/Receita).
- **Modo Dia dentro de um mesmo mês** — meta **proporcional**: meta mensal da
  pessoa × dias úteis do recorte (seg–sáb, mesmo critério de
  `businessDaysInMonth`) ÷ dias úteis do mês. 1 dia = a própria meta do dia.
  Só pras metas diárias.
- **Resto** (trimestre, ano, vários meses, ou recorte de dias cruzando meses) —
  só realizado por pessoa, com nota explicando por que não há meta: a meta vem
  de um mês só (`useMetasPerformance` busca 1 `mesKey`), e ratear entre meses
  diferentes seria chute. Fechamentos/Receita também caem aqui — são metas
  mensais de propósito (ver entrada de 04/09).

Diferente do popup antigo, quem **não tem meta cadastrada continua na lista**
(meta "—") — no modo Dia o que o Junior quer ver é quem produziu, não só quem
tem meta.

**2. Toggle "Por pessoa × Deals" dentro do popup.** Pedido dele: "quero
conseguir ver quais são os deals também". O popup ganhou 2 abas no cabeçalho —
`Por SDR`/`Por Closer` (meta × realizado, o que já existia) e `Deals (N)`, que
é **a mesma tabela do clique numa etapa do funil** (`StageDealsPanel`): mini
gráficos por marca/responsável, os 5 filtros MultiSelect, e as colunas
Negociação/Funil/Marca/Status/SDR/Closer/Fonte/Unidades/Taxa de Franquia/
Leadtime/Data. O drawer alarga de 520px pra 980px na aba de deals.

**A lista nunca diverge do número do card** — usa as MESMAS funções de
contagem: `dealsInStage(..., 'performance')` pras etapas por evento (herda a
trava "Reunião Agendada SQL só no funil do Closer"), `rowsInStage` pro MQL
(que o card conta por `countStage`, na linha do deal) e a trava de venda pro
Fechamento (Fechamentos e Receita listam os mesmos ganhos).

**Implementação.** `StageDealsDrawer.tsx` foi partido: o corpo virou
`StageDealsPanel` (exportado) e o estado de filtro saiu pro hook novo
`useStageDealsFilters.ts` — assim o cabeçalho de quem monta o drawer segue
mostrando "X de Y deals" (e o oxlint não reclama de hook exportado junto com
componente). `StageDealsDrawer` continua idêntico por fora; Visão Macro não
mudou. `metaBreakdown.ts` ganhou `buildPersonPeriodoRows` e `fracaoMetaMensal`
(puras, testadas). As 6 instâncias de `MetaBreakdownDrawer` na página viraram
**uma só**, montada por um mapa `CARD_DEF` (título, etapa, meta, granularidade)
— `key={cardAberto}` faz cada card abrir do zero, em "Por pessoa" e sem filtro
herdado do card anterior. Subtítulo no modo Dia agora mostra a data
(`11/09/2026` / `01/09/2026 – 15/09/2026`) em vez de "Setembro 2026".

Verificado: `npm run build` (tsc -b) + `npx vitest run` (322 testes, 8 novos em
`metaBreakdown.test.ts`) + `oxlint` limpo nos arquivos tocados, em cópia fora do
OneDrive. Desta vez **visto renderizado** contra a base real, numa cópia de
teste com o login e o RoleGuard desligados (patch só nessa cópia, nunca no
commit): modo Dia 01–15/09 abre o popup do SQL com meta proporcional por SDR
(Thiago 12/50, Xayane 14/37, Sarah 25/37) e a aba Deals (55) lista os
negócios; Fechamentos no Closer mostra realizado com meta "—"; e o modo Mês
segue com o ritmo + anel "Hoje" de antes. Console sem erros.

### 2026-09-17 (3) — S&OP: opção "Personalizado" no seletor de datas

Ao selecionar **"Personalizado…"** no dropdown do header da S&OP, dois
`<input type="date">` aparecem inline (início · – · fim). O `max` do fim é
travado em hoje; o `min`/`max` cruzado impede range invertido.

Nova função `computeCustomRanges(start, end)` constrói o `DateRanges` com:
- 5 semanas rolantes ancoradas no `end`
- Período anterior = mesmos endpoints deslocados um mês atrás (com clamping
  para o último dia do mês quando necessário)
- `mtdLabel` = rótulo compacto `"dd/mm–dd/mm"` via `weekLabel`
- `isClosed: true`, `monthSuffix: '(personalizado)'`, `antShort: 'período ant'`

Default ao abrir: 1º do mês corrente → hoje.
Enquanto as datas estiverem inválidas ou invertidas, os slides caem de volta
para o mês corrente.

PR #154, deploy automático.

### 2026-09-17 — S&OP: seletor de mês no header (Jan 2026 – mês atual)

O toggle binário **MTD / Agosto** da aba S&OP foi substituído por um `<select>`
com todos os meses disponíveis desde jan/2026. Mês atual aparece como
**"Setembro (MTD)"**; meses passados são tratados como fechados — a mesma lógica
de `computeRanges` já existente, sem nenhuma mudança na camada de dados.

Antes era necessário atualizar manualmente `SOP_CLOSED_MONTH_KEY` e
`SOP_CLOSED_MONTH_LABEL` em `src/constants/sopConfig.ts` a cada mês fechado.
Agora o dropdown é gerado dinamicamente pela constante `SOP_MONTH_OPTIONS`
(módulo `SopMarketing.tsx`) — nada para atualizar no código quando outubro fechar.

`sopConfig.ts` perdeu as duas constantes e pode ser removido futuramente se
nenhum outro arquivo o referenciar.

PR #153, deploy automático.

### 2026-09-15 (4) — We Scale SOP React: KPIs hardcoded (27 MQL, R$ 3.745)

Meta Instant Forms do Meta não chegam ao Supabase, então `useLeads` só retornava
~13 dos 27 leads reais de We Scale — e o KPI strip usava apenas a semana calendário
07-13/09 (2 leads nessa janela), exibindo "2 MQL / 2 leads".

Solução (mesmo padrão de `comunidadeLegacy.ts`):

- **`src/constants/weScaleSop.ts`** (novo): struct `WE_SCALE_SOP_ATUAL` com
  snapshot manual — MTD Set 01-15, R$ 3.745 invest, 27 leads, 27 MQL, R$ 139
  CP-MQL, duas semanas (S1 01-07: 12, S2 08-14: 15). Atualizar semanalmente
  junto com o `sop-weekly.html`.
- **`SopMarketing.tsx`**: para `isWeScale`, `kpiCards` usa valores hardcoded
  com comparações `"—"` (marca nova, sem histórico anterior); badge `Semana · X`
  → `MTD · MTD Set (01-15)`; `WeeklyBarChart` mostra as 2 barras de setembro em
  vez das 5 semanas do calendário; sparkline CP-MQL oculta (sem invest por semana).

PR #152, deploy automático.

### 2026-09-15 (3) — Odonto Legacy SOP React: MQL MTD corrigido (166 em vez de 32)

A janela do MQL do slide Odonto Legacy no React (`/sop-marketing`) estava travada
em 7 dias corridos (01-08/09 → 09-15/09 = 7d = ~32 MQL) em vez de MTD (01-15/09
= ~166 MQL). O changelog do PR #149 documentava a mudança para MTD, mas o código
nunca foi atualizado — o bloco `if (isOdontoLegacy)` que sobrescrevia `mtdCurStart`
para os últimos 7 dias existia há semanas sem ser percebido.

Fix: removido o override `if (isOdontoLegacy)` em `mtdCurStart` e `mtdPrevStart`
— ambos passam a usar `dates.mtdCurStart` / `dates.mtdPrevStart` como todas as
outras marcas. `mtdPrevEnd` para Odonto Legacy mantém override próprio: `último dia
do mês anterior` (Ago fechado = 31/08), em vez do dia N do mês anterior (MTD-vs-MTD
usual). Isso é intencional — "comparativo MTD ago" do slide usa o mês fechado.

PR #151, deploy automático.

### 2026-09-15 (2) — We Scale SOP: 27 MQL MTD, gráfico semanal e leads reais do CRM

Atualização da marca We Scale no `sop-weekly.html` com dados de set/26:

**KPIs MTD (01-15/09):** R$ 3.745 investidos · 27 MQL · 27 Leads · CP-MQL R$ 139.

**Gráfico semanal:** comparativo semana 1 × semana 2 — 01-07/09: 12 MQL, 08-14/09:
15 MQL (▲ +25%). Nota anterior era comparativo 7d × 7d vs semana anterior; trocado
para duas semanas de setembro por ser marca nova sem histórico anterior.

**Extras com leads reais do CRM** (export 15/09, funil Eventos):
- **Scale Partner Odonto (14 leads):** 8 leads da semana 01-08/09 (Rodrigo/bc.consultoria,
  Dr° Áureo/Reciface, Gabriel/@clinicasorrisosmart, Dra Gabriela/Igv Clinic,
  José/Instituto José Araujo, Bruno/Redeorto, Wendell/Centter lab, Camila/Cliniplus) +
  6 de 11/09 em lote (Irineu/Althoff, Ana Maria, Lucas Rocha/Curattio, Alex/Equipe
  Marina Richter, Diogo/Odontonin, Wesley/NEXT EQUIPAMENTOS).
- **Scale Partner geral (8 leads):** Lucas Arantes/Overview, Nando/WodFit,
  Rodrigo/BPO Gerencie + 5 de 11/09 em lote (Cida Faroni/Instituto Cultural Ribanitá,
  Michael/Energize20, Rhana/Zoomie, Octavio/VB., Emiliano/Sorria Brasil).

Leads removidos: "thomas" (não consta no CRM) e Winicius Henrique (marcado
[NJ] Dados Inválidos). Cabeçalho da tabela global atualizado: "MTD Set (01-08)"
→ "MTD Set (01-15)".

Deploy automático via PR #150.

### 2026-09-15 — Odonto Legacy SOP: 190 membros por qualidade, 166 MQL, comparativo MTD

Atualização manual dos dados estáticos da Odonto Legacy nas duas superfícies do
SOP (`sop-weekly.html` + `src/constants/comunidadeLegacy.ts`):

**Comunidade:** total subiu de 170 → **190** após aplicar filtro de qualidade
(recebe link da comunidade quem tem `tem_clinica=sim OR is_dentista=sim`). Com o
filtro, o quadrante "Não-dentista sem clínica" (antes 38% do total bruto) sai da
contagem — a comunidade ativa passa a ter 3 tiers:
- Dentista com clínica: **42%** (~80 pessoas · ICP alto)
- Dentista sem clínica: **45%** (~85 · quer abrir/franquia)
- Não-dentista com clínica: **13%** (~25 · investidor com dentista sócio)

Origens atualizadas: Newsletter 3→6, Iscas 4→2, Legacy site 138→157.

**MQL Consultoria MTD set/26:** 58 (01-08/09) → **166** (01-15/09, via CRM).

**Comparativo do gráfico:** trocado de janela 7d para **MTD setembro vs Ago
fechado** — "No Odonto Legacy pode puxar sempre MTD, não precisa ser na semana"
(Junior, 15/09). Anterior = Ago fechado (47 MQL / 170 membros).

PR #149, deploy automático.

### 2026-09-14 (3) — Hub de Metas: versões por mês + layout novo

Junior perguntou se as metas lançadas ficavam salvas como lançamento, porque o
chefe queria um forecast (meta menor) sem perder o original. **Não ficavam**:
publicar de novo apagava e regravava o mês inteiro, e o `meta_log` só guardava
"publicado", sem os números. Nenhum mês tinha sido publicado pelo Hub ainda,
então deu pra mudar o modelo sem migrar dado.

**Modelo novo (decisão do Junior):** cada publicação vira uma **versão imutável**
do mês (V1 lançamento, V2+ forecast/revisões, com nome e motivo). Só **uma**
fica ativa por mês e é ela que o dashboard inteiro usa. Dá pra ativar a V2 e
depois voltar pra V1.

- `meta_versao` (nova): número, rótulo, motivo, `ativa`, `linhas_espelho`
  (jsonb com as linhas exatas de `DB_Metas_Performance`, congeladas na
  publicação). Índice único parcial garante 1 ativa por mês.
- `meta_semana` e `meta_marca` passaram a pertencer à versão (`meta_versao_id`);
  `meta_mes` virou só o contêiner do mês (perdeu status/publicado_*).
- Triggers `*_imutavel` bloqueiam UPDATE/DELETE no conteúdo de versão publicada
  e em `meta_versao` (exceto `ativa`/`ativada_*`). Versão nunca é apagada.
- `publicar_meta_versao(p jsonb, autor, ativar)` e `ativar_meta_versao(id, autor)`:
  uma transação cada, execução só pra `service_role`. **Ativar regrava
  `DB_Metas_Performance` do mês a partir de `linhas_espelho`**, então reativar a
  V1 devolve os números da V1 mesmo que o motor mude depois.
- Edge Function `gravar-meta` (v5, `verify_jwt: false`) só valida a sessão e
  chama uma das duas funções.
- Setembro/2026 importado como **V1 · Lançamento (ativa, origem `importado`)** a
  partir das 17 linhas que já estavam no banco. Funil por marca reconstruído
  com etapas fixas e pessoas com peso igual; distribuição semanal não importada
  (`meta_closer_semana` é por pessoa somando marcas, não dá pra separar).

**Achado junto:** o espelho do Hub não gravava `meta_volume_sal` (SAL), que
`useMetasPerformance` lê. Publicar pelo Hub zeraria a meta de SAL no dash.

**Layout:** stepper numerado; Passo 0 virou "Mês e versões" (lista com Ativar /
Nova versão a partir desta); seletor de mês em 2 selects (o `<input type="month">`
nativo parecia não responder ao clique); Passo 6 publica como V{n} comparando
com a versão ativa. Estilos compartilhados em `src/components/metas/metasUi.ts`.
Também: "Começar do zero" deixava as semanas vazias, e trocar de mês não limpava
o rascunho.

Verificado: build + 317 testes; SQL com rollback (publicar V1/V2, ativar V2 →
espelho muda, reativar V1 → volta idêntico, UPDATE bloqueado); reativar a V1 de
setembro gera md5 idêntico às 17 linhas atuais.

**Pendente:** `gravar-meta` valida sessão mas não o papel (`admin`) — hoje só a
UI restringe `/metas` via `RoleGuard`.

### 2026-09-14 (2) — Cabeçalhos de tabela/lista quebrando linha no celular

Junior testou o PR #141 no celular real e mandou print: na aba Campanha de
Metas, "Metas por Marca", os cabeçalhos "META UN"/"REAL UN" quebravam em duas
linhas ("META" / "UN"). Pedido: nenhuma palavra ou número pode quebrar linha,
e aplicar sem passar por aprovação de novo.

Causa: `thMarca`/`thHist`/`thTicket` (Campanha de Metas), os cabeçalhos das
tabelas SDR/Closer (Performance) e do heatmap Motivo×Etapa (Análise de Perda)
não tinham `whiteSpace: 'nowrap'` — com a coluna estreita no celular, o
navegador quebra no espaço entre as duas palavras. Adicionado `nowrap` nos
quatro pontos; as tabelas já tinham `rs-scroll-x` com `minWidth`, então forçar
nowrap só faz o conteúdo crescer dentro do scroll, sem vazar.

**Achado no processo, não no print do Junior:** a lista de etapas do modo
Aging/Atual (Visão Macro) também tinha esse cabeçalho quebrando
("Média em andamento" → "Média em" / "andamento"), mas não tinha rolagem
horizontal — só `nowrap` ali teria feito o texto vazar por cima do valor ao
lado (visto renderizado antes de decidir a correção: "MÉDIA EM AN" sobrepondo
"10d"). Corrigido enrolando a lista inteira em `rs-scroll-x` com colunas em px
fixo (150px pra "Média em andamento" caber), no mesmo padrão das outras
tabelas — e removido o token `--etapa-col` que só servia pro layout antigo
sem scroll.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (317 testes) + oxlint
limpo, em worktree fora do OneDrive. Visto renderizado em 375×812 com bypass
de login só em dev (removido antes do commit) — Metas por Marca, tabela SDR
da Performance, heatmap da Análise de Perda e a lista de etapas em Aging/Atual
(as duas colunas de média rolando lado a lado, sem sobrepor). PR aberto e
mesclado sem aprovação prévia, por pedido explícito do Junior nesta sessão.

### 2026-09-14 — Dashboard responsivo: celular, tablet e desktop

Junior pediu layout bom em qualquer formato. Diagnóstico no celular (375px),
antes: o menu lateral fixo ocupava 260px e sobravam ~110px de conteúdo; a
barra de filtros empilhava os 10 controles e, grudada no topo, cobria a tela;
grades fixas de 6/5/4 colunas; tabelas SDR/Closer em grid de colunas em px,
cortadas pelo `overflow: hidden` do card; popups a 96vw com cabeçalho, gráficos
e filtros fixos, deixando 1/3 da tela pra tabela; calendário do filtro de Dia
com 450px de largura.

**Escopo.** Esqueleto compartilhado (`AppLayout`, `Sidebar`, `PageTop`,
`FilterBar`, `MultiSelect`, `DateRangePicker`, os 5 popups de Vendas,
`TrapFunnel`, faixa e intro do Modo GP) + abas de Vendas (Visão Macro,
Performance, Análise de Perda, Campanha de Metas, Metas). **Fora:** páginas de
Marketing (do Gabriel — herdam menu e topo novos, grades internas seguem
fixas; ver pendência na seção 8) e Análise de Objeções (iframe).

**Como.** Três mecanismos, porque inline style não aceita media query (ver
armadilha na seção 7): tokens + classes `rs-*` em `src/styles/responsive.css`;
hook `useMediaQuery` (`MQ_CELULAR` ≤640px, `MQ_COMPACTO` ≤1023px) só pra mudança
de estrutura; container query no funil (`.rs-trap`), que encolhe a coluna de
custo pela largura do card e não da tela.

**O que muda:**
- **Compacto (≤1023px):** menu vira gaveta sobreposta — hambúrguer, fundo
  escurecido, Esc e navegação fecham, e a preferência salva de menu
  aberto/fechado do desktop não é tocada. A `FilterBar` vira uma linha
  (botão Filtros + resumo "Consolidado · Setembro 2026" + contador de filtros
  extras + reset), gruda logo abaixo da barra do topo (o hambúrguer continua
  alcançável) e abre um painel inferior com os mesmos controles, aplicando na
  hora. Filtro obrigatório vazio deixa botão e resumo em vermelho.
- **Sidebar fechada some de verdade** (vale no desktop também): o glass tem
  12px de margem e `translateX(-100%)` deixava uma lasca; agora desloca com a
  margem e ganha `visibility: hidden`, então os itens saem do Tab.
- **Grades:** KPIs 6 → 3 (≤1279) → 2 (≤640) → 1 (≤380); os cards de ritmo da
  Performance vão pra 1 coluna no celular; funil + laterais (Visão Macro) e
  Classificação + cards (Campanha) empilham abaixo de 1100px.
- **Tabelas largas** (SDR/Closer da Performance, Histórico e Metas por Marca
  da Campanha, funil por marca em Metas): rolagem horizontal com largura mínima.
- **Popups:** 100vw no celular; no popup de etapa, gráficos + filtros + tabela
  rolam juntos; listas "Por Marca/Por SDR" quebram em 1 coluna.
- **Calendário do Dia:** atalhos viram chips em cima do calendário, dias com 36px.
- **Análise de Perda:** separadores do card escuro viraram gap de 1px (valem
  lado a lado e empilhado). **Performance:** divisórias do card Conversões por
  sombra na célula — com número ímpar de itens a célula vazia ficava cinza.

**Bug de brinde:** `var(--ws-brand)` (token inexistente, mesmo bug de
09/09 (4)) em `HubMetas`, `PassoFunilMarca` e `PassoRevisarPublicar` →
`--brand-accent`. O passo ativo do assistente de Metas e os botões "Copiar do
mês anterior" / "Publicar mês" estavam transparentes.

Desktop (≥1280px) sem mudança visual — conferido: 6 colunas de KPI, funil e
laterais em 1,5:1, barra de filtros aberta.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (317 testes) + `oxlint`
sem avisos novos, em worktree fora do OneDrive. **Visto renderizado** em
375×812, 768×1024 e 1440×900 com bypass de login só em dev (removido antes do
commit): Visão Macro (funil, painel de filtros, calendário do Dia, gaveta do
menu, popup de etapa), Performance, Análise de Perda, Campanha de Metas e
Metas — varredura por script sem nenhum elemento vazando da largura da tela.
Nota pra quem for testar no painel de navegador: depois de rolar via script, a
captura às vezes mostra uma faixa branca no topo — é artefato da captura
(`header.getBoundingClientRect().top` = 0), não do layout.

### 2026-09-15 — Instituto do Autismo (IDA) invisível em todas as abas de Vendas

Junior mandou o link de um deal no RD ("José Batista de Almeida",
`6aa1f93ac4579e000158381f`, marca **Instituto do Autismo**) perguntando por que
não aparecia no dash, e sugeriu backfill do histórico do RD.

**Não era backfill — o dado já estava todo no banco.** `deal_snapshot`
atualizado 14/09 20:42 UTC, 8 eventos em `deal_eventos` batendo etapa a etapa
com o histórico do RD (Sarah Padilha movendo o deal em 14/09 17:42 BRT), e 1
linha em `vw_funil_vendas` com as datas de MQL → Tentando Contato → Contato
Efetivo → Interesse Reunião → Conexão preenchidas. `espelho_rd_edge` e
`wf_5_sync_incremental` rodando com `status=success`.

**Causa raiz: a marca não existia no front.** `BRAND_LIST` (`brands.ts`) tinha
8 marcas e nenhuma era 'Instituto do Autismo'. Como `TODAS_MARCAS`
(`SharedFiltersContext`) é derivado de `BRAND_LIST`, a seleção padrão nunca
incluía IDA, e `buildScopeFilter` (`metrics.ts`, `if (marcas.length &&
!marcas.includes(r.marca))`) descartava **100%** das 17 linhas da marca nas 3
abas. Pior: como `opcoesMarcaDisponiveis` também filtra por `BRAND_LIST`, ela
não aparecia nem como opção no filtro de Marca — não dava pra selecionar na
mão. Mesmo padrão de falha do alias 'Odonto Legacy' (11/09): marca que o RD
conhece e o front não vira marca fantasma.

**Fix.** `Marca` (`types.ts`) ganhou `'Instituto do Autismo'`; a entrada entrou
em `BRAND_LIST` (accent `#E0A82E`). Junto foram 3 entradas zeradas nos
`Record<Marca, …>` **exaustivos** de `copab2b.ts` — sem elas o `tsc -b` do
build de produção quebra (mesmo pedágio pago quando We Scale entrou).

**`BrandDef.vendasOnly` (novo).** `BRAND_LIST` é compartilhado com a Visão
Geral (Marketing, do Gabriel). Em 15/09 o Supabase de Marketing não tinha
**nenhum** lead nem linha de `media_daily_raw` de IDA, então entrar lá criaria
um card zerado **e** puxaria os 17 deals pro Consolidado dele sem investimento
por trás. A flag mantém a marca só nas abas de Vendas
(`BRAND_DEFS = BRAND_LIST.filter(b => !b.vendasOnly)`); tirar a flag é 1 linha
quando o Marketing rodar mídia. Decisão do Junior nesta sessão.

**Nota de leitura — o deal do print não conta como SQL.** Ele está em "Reunião
Agendada SQL" no funil do **SDR** (`69380917e00ed10014daaa68`), não no do
Closer, então a trava documentada mantém o degrau SQL em 0 e ele some do modo
**Atual** — comportamento de propósito, não regressão.

**Dois achados colaterais, NÃO corrigidos aqui:**
- **216 deals com evento mas sem linha de ciclo** — deals perdidos e depois
  movidos de etapa no mesmo ciclo somem de `vw_deal_ciclo_enriquecido` (logo, de
  `vw_funil_vendas`). É transversal, não é de IDA: Inpot 54, Oral Unic 50,
  B2Case 33, Viva 28, Lisô 19, Eletrovias 15, Odonto Scale 13, IDA 4.
- **`Scale Partner` (44 deals) ≠ `We Scale`** — `BRAND_LIST` aponta pra
  'We Scale' (1 deal); os outros 44 estão gravados como 'Scale Partner' e no
  funil "Eventos", fora do allowlist de `vw_funil_vendas`. Invisíveis de dois
  jeitos ao mesmo tempo.
- **Funil de IDA mostra 8 MQL onde o banco tem 14 deals com evento de MQL na
  janela** (Tentando Contato 4 × 14; Contato Efetivo/Interesse/Conexão batem
  exato). Os 6 de fora são Elis Regina, José Rafael, Thais Nunes, Formação,
  gabriel limas e Gabriel. Não é da marca nem deste fix — precisa de
  investigação própria na contagem de etapa.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (21 arquivos, 322
testes, 5 novos em `brands.test.ts`) em worktree fora do OneDrive, e **visto
renderizado** numa rota temporária sem autenticação (removida antes do commit):
a marca aparece no filtro, isola o recorte e o funil desenha em dourado.

### 2026-09-15 — Performance/Closer: coluna GANHOS passa a respeitar o toggle Negócios×Unidades

Junior reportou: na aba Performance, aba Closer, a coluna **GANHOS** da
tabela "VENDAS · CLOSERS" ignorava o toggle **Vendas** (Negócios ×
Unidades) da `FilterBar` — Jéssica seguia com 2 nos dois lados enquanto
o card Fechamentos logo acima já mudava (3 → 4 em set/2026).

Causa: `buildCloserRows` (`performanceRows.ts`) fazia `cur.ganhos++`
cru, sem olhar `viewModes.salesMode`. Tudo o mais que conta venda na
aba (card Fechamentos, funil Diagnóstico→Fechamento, conversões de fundo
de funil) e na Visão Macro (KPIs, card de Meta por marca) já passava por
`countSales`, que aplica `saleUnits()` no modo Unidades. Era o único
ponto que ficou de fora — auditado: Análise de Perda esconde o toggle,
Campanha de Metas/OKRs/GpStrip não leem a `FilterBar`.

Fix: `buildCloserRows` ganhou 5º parâmetro opcional `salesMode`
(default `'deals'`, chamadas antigas inalteradas) e soma
`salesMode === 'units' ? saleUnits(r) : 1` — a mesma regra de
`countSales`, inclusive o piso de 1 unidade pra deal ganho sem produto.
`PerformanceVendas.tsx` passa `viewModes.salesMode` nas duas chamadas
(período e "hoje", pro popup). Rótulos seguem o padrão da Visão Macro:
cabeçalho da coluna vira **UNIDADES**, e o card + popup viram
"Fechamentos (unidades)". Faturamento e % da meta não dependem do toggle;
**Win rate passa a seguir o toggle** (unidades ÷ Diagnóstico), coerente
com "SAL → Fechamento" e "COF → Fechamento" do card de conversões, que já
seguiam. Popup "Fechamentos" herda de graça — lê `closerRows.ganhos`.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (372 testes, 2
novos em `performanceRows.test.ts`) + `oxlint` limpo, em worktree fora do
OneDrive. **Visto renderizado** numa rota temporária sem autenticação (só
na cópia local de build, nunca no worktree): set/2026 Consolidado —
Negócios: Jéssica 2 · Douglas 1 (card 3); Unidades: Jéssica 3 · Douglas 1
(card "Fechamentos (unidades)" 4, popup idem).

### 2026-09-11 (7) — Campanha de Metas: degraus de Velocidade em tabela legível

4ª rodada de polimento da régua da Corrida (depois de (4) unificar,
(5) detalhar Ticket, (6) separar blocos + chips). Junior mandou print:
a caixa **Velocidade** dentro de cada `TrilhaCard` (SDR/Closer) ainda
estava em notação crua — `≤0,5d 1,5× · ≤1d 1,2× · ≤3d 1,0× · ≤7d 0,8×
· +7d 0,5×` — ilegível pra quem abre o dash pela 1ª vez.

Virou tabela, mesmo padrão do Ticket (**Até · Ritmo · Mult.**), com o
nome do ritmo (Resposta Relâmpago, Ritmo Ideal, Padrão, Atenção, Lento
— os mesmos que já apareciam nos chips por pessoa desde a entrada (6))
em vez de só o multiplicador cru:

| Até | Ritmo | Mult. |
|---|---|---|
| até 0,5 dias | Resposta Relâmpago | 1,5× |
| até 1 dia | Ritmo Ideal | 1,2× |
| até 3 dias | Padrão | 1,0× |
| até 7 dias | Atenção | 0,8× |
| mais de 7 dias | Lento | 0,5× |

Ganhou frase simples acima explicando o que é medido — "quanto mais
rápido agendar a reunião depois do MQL, maior o multiplicador" (SDR) /
"...fechar a venda depois da reunião..." (Closer) — no lugar do rótulo
técnico "tempo MQL → agendamento".

**Consistência, não só cosmética.** Reaproveita `RegraBloco` (mesmo
sub-card com fundo/borda da régua Fonte/Ticket/Bônus da entrada (6)) —
Velocidade segue a mesma linguagem visual das outras 3 regras, em vez
de estilo à parte. Tabela é **derivada** de `SDR_SPEED_TIERS`/
`CLOSER_SPEED_TIERS` (já exportados de `corridaPerformance.ts`), nunca
digitada à mão — mesmo princípio de fonte única da entrada (5) pro
Ticket. `TrilhaRegra.volumeLabel` (campo morto desde a unificação da
entrada (4)) foi removido.

Puramente visual — nenhuma lógica de pontuação mudou.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (317 testes,
inalterados) + `oxlint` limpo, em worktree fora do OneDrive. Visto
renderizado numa rota temporária sem autenticação (removida antes do
commit) — tabela legível, nomes de ritmo batendo com os chips por
pessoa. PR #137.

### 2026-09-11 (6) — Campanha de Metas: separa Fonte/Ticket/Bônus e clareia as linhas por pessoa

3ª rodada de polimento da régua "Como a pontuação funciona" (depois de
(4) unificar e (5) detalhar o Ticket). Junior: os 3 blocos ficavam
grudados um no outro, e as linhas por pessoa (SDR/Closer) eram texto
corrido demais pra entender o que cada número queria dizer — "se os
pontos querem dizer a multiplicação, está pior ainda, pois nem dá pra
perceber que é isso".

**Separação dos 3 blocos.** Cada `RegraBloco` (Fonte/Ticket/Bônus) virou
um sub-card com fundo (`#F9FAFB`) e borda própria, em vez de só ficar
lado a lado no grid sem fronteira; gap 20→24px. A caixa da fórmula no
rodapé ganhou fundo branco + borda tracejada, se destacando dos 3
blocos cinzas acima dela.

**Linha por pessoa vira chips rotulados.** Era `"3 RR · ticket 1,17× ·
2,1d · Padrão"` — nenhum rótulo dizia o que cada trecho significava, e
`"1 de 2 pts"` lia como fração, não "1 unidade valendo 2 pts". Componente
novo `EstatChip` (rótulo pequeno em caps + valor) substitui o texto
corrido: **VOLUME** · **FONTE 2 PTS** (só quando há) · **TICKET** (só
quando ≠1,0×) · **VELOCIDADE** — mesmo padrão "rótulo → valor" que a
régua de cima já usava, agora consistente ponta a ponta. O número de
pontos ganhou o rótulo **PONTOS** explícito acima dele — resolve a
reclamação de que não dava pra perceber que aquele número é o resultado
da multiplicação dos fatores ao lado.

Bônus: `"1 vendas"` virava `"1 venda"` — `unidadeLabel()` novo pluraliza
"venda"/"vendas" pela quantidade; "RR" (sigla) não pluraliza.

Puramente visual — nenhuma lógica de pontuação mudou, `corridaPerformance.ts`
intacto.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (317 testes,
inalterados) + `oxlint` limpo, em worktree fora do OneDrive. Visto
renderizado numa rota temporária sem autenticação (removida antes do
commit) — blocos claramente separados, chips legíveis, "1 venda"
correto. PR #135.

### 2026-09-11 (5) — Campanha de Metas: tabela de faixas de ticket (faixa + marcas + multiplicador)

Continuação direta da entrada anterior (4). Junior: a régua unificada
mostrava só marca → multiplicador no bloco Ticket, sem a faixa de
investimento que justifica o número — previu que o time ia sempre
perguntar "o que foi usado pra definir o multiplicador de cada marca".

O bloco Ticket virou mini-tabela (Faixa · Marcas · Mult.), uma linha por
faixa, respondendo as 3 perguntas juntas:

| Faixa | Marcas | Mult. |
|---|---|---|
| até R$ 200 mil | B2Case · Eletrovias | 1,0× |
| R$ 201 mil – 500 mil | Inpot · Lisô Laser | 1,25× |
| R$ 501 mil – 1 milhão | Oral Unic | 1,5× |
| acima de R$ 1 milhão | Viva | 2,0× |

**Refatoração de fonte única, não só de UI.** `corridaPerformance.ts`
ganhou `TICKET_FAIXAS` (exportado) — substitui o antigo `TICKET_TIERS`
interno (mapa marca→faixa digitado à mão só pro motor). O lookup do
motor (`TICKET_POR_MARCA`) agora é **derivado** de `TICKET_FAIXAS`, e a
UI lê o mesmo array pra montar a tabela. Motivo: com marca→multiplicador
e faixa→marcas digitados em dois lugares (motor e UI), uma reclassificação
futura de marca podia atualizar um e esquecer o outro — exatamente o
padrão de bug que várias entradas anteriores deste changelog documentam
(marca/etapa/responsável divergindo entre fontes). `ticketTierDe()`/
`multTicket()` mantiveram a mesma assinatura, nenhum teste mudou.

Bônus: `multFmt()` não mostrava decimal pra 1,0 (virava "1×", inconsistente
com "1,25×"/"1,5×"/"2,0×") — corrigido pra sempre mostrar ao menos 1 casa.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (317 testes,
inalterados) + `oxlint` limpo, em worktree fora do OneDrive. Visto
renderizado numa rota temporária sem autenticação (removida antes do
commit). PR #133.

### 2026-09-11 (4) — Campanha de Metas: régua de Fonte/Ticket unificada, sem repetir nos 2 cards

Junior mandou print: a régua de peso por Fonte Macro e por ticket da
marca (entradas 09/09-11/09 (3) acima) aparecia **idêntica** dentro dos
dois `TrilhaCard` da Corrida de Performance (SDR e Closer) — informação
repetida na tela, já que as duas regras valem igual pras duas trilhas
(só a Velocidade de fato difere).

Extraída pra um bloco só, `RegraFonteTicketCard`
(`src/pages/CampanhaMetas.tsx`), entre o título da seção e os 2 cards de
trilha — layout em 3 colunas (Fonte · Ticket · Bônus mesmo dia), pill
"Vale para SDR e Closer" no cabeçalho, fórmula completa como rodapé.
Cada `TrilhaCard` voltou a mostrar só a Velocidade. Colapsa pra 1 coluna
em tela estreita (mesmo grid `auto-fit` já usado no resto da página).

Puramente visual — `corridaPerformance.ts` intacto, nenhuma pontuação
mudou.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (317 testes,
inalterados) + `oxlint` limpo, em worktree fora do OneDrive. Visto
renderizado numa rota temporária sem autenticação (removida antes do
commit, mesmo padrão de sessões anteriores). PR #131.

### 2026-09-11 (3) — Corrida de Performance pontua venda pelo ticket da marca

Ponto 2 de 2 do pedido do Junior (o 1 foi peso por Fonte Macro, PR #117,
10/09). Racional completo desenhado antes num artifact (comparação de
faixas por taxa de franquia vs. investimento total, simulação real com
SDRs de agosto) e **validado por ele com o Brunno** antes desta sessão
implementar — pediu pra ir direto pra implementação + deploy, sem passar
por outra rodada de aprovação.

Toda unidade da Corrida (`src/lib/corridaPerformance.ts`, ver
[[corrida-performance-pontuacao]]) passa a multiplicar também pelo
**ticket/porte da marca** — uma venda de marca de investimento alto vale
mais que uma de investimento baixo.

**Faixas (investimento total do franqueado pra montar a unidade — não a
taxa de franquia de `DB_Valor_Franquia`, que é outra coisa e não bate com
o agrupamento que o Junior queria):**
- até R$ 200 mil — B2Case, Eletrovias → **1,0×**
- R$ 201 mil – 500 mil — Inpot, Lisô Laser → **1,25×**
- R$ 501 mil – 1 milhão — Oral Unic → **1,5×**
- acima de R$ 1 milhão — Viva → **2,0×**

Número em si não vem de tabela nenhuma do banco — é decisão de negócio do
Junior, mantida na mão em `TICKET_TIERS` (mesmo espírito das metas
hardcoded de `metasVendas.ts`). Marca fora do mapa (marca nova, Odonto
Legacy, Premium Club, Repasse) cai no **padrão faixa 1 / 1,0×**: nunca
penaliza, só não ganha bônus até alguém classificar — comentário no
código lembra de adicionar a marca quando ela entrar de fato na campanha.
`normalizarMarca()` tolera acento/caixa/espaço, mesmo padrão que
`normalizarFonte()` já usava (PR #117).

**Fórmula final:** `pontos = Σ (peso da fonte × bônus mesmo dia × ticket
× velocidade)`, por unidade, nas duas trilhas (SDR e Closer) — decisão
tomada porque ambas são especializadas por marca (meta por
pessoa×marca em `DB_Metas_Performance`). `LinhaTrilha.ticketMedio` guarda
a média do multiplicador das unidades da pessoa no mês, pro subtítulo
mostrar "· ticket ×1,5" quando ≠ 1,0 (transparência: explica por que
alguém com menos volume pode pontuar mais).

**Nota de fairness registrada no racional, não resolvida no código:** SDR
e Closer não escolhem a marca que trabalham, então o multiplicador
premia em parte a alocação, não só o esforço. Mitigado por 3 escolhas de
desenho: piso em 1,0× (só bônus, nunca penalidade), faixas (não escala
contínua) e o fato de a campanha rodar por volta/mês (a alocação gira).
O spread final (1,0/1,25/1,5/2,0, "forte") foi escolha explícita do
Junior sobre um spread mais suave que também tinha sido desenhado.

**Visual.** A régua cinza de cada `TrilhaCard` (SDR/Closer) na aba
Campanha de Metas ganhou a linha das 4 faixas de ticket, do lado da
régua de fonte que já existia — mesmo padrão, uma tabela só, sem
precisar sair da tela pra entender a regra.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (317 testes, 12
novos em `corridaPerformance.test.ts` — mapa de faixas, acento/caixa,
marca fora do mapa, composição com fonte/velocidade, `ticketMedio`) +
`oxlint` limpo nos arquivos tocados, em worktree fora do OneDrive. App
exige login — não visto renderizado. PR #129.

### 2026-09-11 (2) — Visão Macro travava com stack overflow ao desmarcar todos os meses

Junior reportou quebras intermitentes nas abas de Vendas (print de
"Maximum call stack size exceeded"), sempre na Visão Macro. Ele mesmo
achou o gatilho: acontece ao desmarcar todos os meses no filtro de
Período, e "some" ao trocar de aba e selecionar um mês em Performance/
Análise de Perda — o que mascarava a causa, porque o período é
compartilhado (`SharedFiltersContext`) entre as três abas.

Causa raiz em `rangeForPeriod` (`periodo.ts`): com `value` inválido, a
função se autocorrige recursando com `periodoAtual(mode, hoje)` como
substituto. `periodoEmCurso` — usada só pela Visão Macro, via
`rangeAnteriorComparavel` (comparação "vs. período anterior") — chama
`rangeForPeriod` duas vezes, uma delas com o sentinela `SEM_CLAMP`
(`new Date(8640000000000000)`, ano 275760, usado pra pedir o fim do
período "sem truncar em hoje"). `periodoAtual(mode, SEM_CLAMP)` devolve
`"275760-09"` — ano de 6 dígitos, nunca bate no regex de 4 dígitos que
valida o formato. Com `periodValues` vazio (`periodValue = periodValues[0]
?? ''`, o estado "nenhum mês selecionado" que já existia desde 09/09) e
`hoje = SEM_CLAMP`, a autocorreção recomputa sempre o mesmo substituto
inválido — recursão infinita, confirmada batendo o stack trace minificado
da produção linha a linha contra um build local com sourcemap.

Fix: `periodoAtualSeguro(mode, hoje)` valida o substituto antes de
recursar; só cai pro `hoje` real (`new Date()`) quando o `hoje` passado é
extremo demais pra caber no formato — comportamento idêntico ao anterior
pra qualquer `hoje` normal (inclusive mockado em teste), só quebra o ciclo
quando `hoje` em si já é a causa da invalidade. 2 testes de regressão
novos em `periodo.test.ts` (isolado, via `rangeForPeriod` com `hoje`
extremo, e pelo caminho real via `periodoEmCurso` com período vazio) — os
dois reproduziam o mesmo `RangeError` antes do fix.

Sessão trabalhou em git worktree isolado (`~/ws-dashboard-worktree-*`):
outra sessão estava ativa na mesma pasta, mudando de branch sob os pés
(ver `feedback_multiplas_sessoes_mesma_pasta` na memória).

Verificado: `npx vitest run` (307 testes) + `npm run build` (tsc -b) em
worktree isolado, fora do OneDrive. App exige login — não visto
renderizado. PR #128.

### 2026-09-11 — Visão Macro mostra as 12 etapas completas do funil

Junior: as abas de Visão Macro (Performance, Aging, Atual) estavam
ocultando etapas do processo — `MACRO_STAGES` (`FunilVendas.tsx`) era um
subconjunto de 10 das 12 etapas do catálogo (`STAGE_ORDER`), faltando
**Tentando Contato** e **Interesse Reunião**. As duas já existiam no
catálogo (`STAGE_DATE_FIELD`) e no funil de SDR da Performance
(`SDR_STAGES`, que sempre teve as 8 etapas completas) — só estavam fora
do subconjunto "executivo" da Visão Macro.

Fix de uma linha: `MACRO_STAGES` passou a ser `STAGE_ORDER` direto, em
vez de um array próprio com 10 etapas. Os 3 modos herdam de graça — todos
iteram sobre `MACRO_STAGES` (`funnel` no modo Performance,
`ordenarPorMacroStages` em Aging/Atual). Nada mais mudou: rótulo
"Oportunidade" (`MACRO_STAGE_LABEL`), travas de contagem (Fechamento pela
trava de venda, "Reunião Agendada SQL" só no Closer) e popups de deal
ficam intactos.

Nota de leitura: como o funil não é monotônico e Tentando Contato/
Interesse Reunião têm uso desigual entre funis, alguns degraus dessas
etapas vêm pequenos ou com conversão acima de 100% — comportamento já
esperado, mesmo padrão das etapas menos usadas (Comitê, Conexão).

Verificado: `npm run build` (tsc -b) + `npx vitest run` (305 testes) via
`~/ws-dashboard-build`. App exige login — não visto renderizado. PR #126.

### 2026-09-10 (2) — Assistente flutuante sai das abas de Vendas

Junior pediu para tirar o "campo de chat" do canto inferior direito das
abas de Vendas. É o `AiChat` (`src/components/AiChat.tsx`) — botão
flutuante que abre o "Assistente We Scale" (Edge Function `ai-assistant`,
dados dos últimos 30 dias). Fica vermelho no Modo GP porque usa
`var(--ws-vinho-b)`, que `gp-mode.css` sobrescreve pra `#E10600`.

Era renderizado global no `AppLayout` (1 linha, `<AiChat />` no fim do
layout), aparecendo em todas as abas. Passou a `{!isVendas && <AiChat />}`
— `isVendas` (= `getActiveKey(pathname) === 'vendas'`) já existia no
componente e cobre as 6 rotas de Vendas (`/funil-vendas`,
`/performance-vendas`, `/analise-perda`, `/analise-objecoes`,
`/gp-setembro`, `/metas`). Abas de Marketing inalteradas.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (302 testes) em
worktree fora do OneDrive. App exige login — não visto renderizado.
PR #119, deploy automático OK.

### 2026-09-10 — Corrida de Performance: peso de volume passa a ler Fonte Macro

Ponto 1 de 2 do pedido do Junior (o 2 é peso de venda por ticket da
marca, ainda pendente). O motor de pontuação da Campanha de Metas
(`src/lib/corridaPerformance.ts`, ver [[corrida-performance-pontuacao]])
deixou de pesar o volume por `origem_comercial` (só Inbound ×
Prospecção Ativa) e passou a ler **`fonte_macro`** de `vw_funil_vendas`
— o mesmo campo que o filtro de Fonte do dash usa.

**Regra (definida pelo Junior):**
- **1 pt:** Inbound · Indicação · Parceiro · `inbound - Repasse` ·
  Sem Classificação (e fonte em branco/nula)
- **2 pts:** todo o restante — Prospecção Ativa · Resgate · Evento ·
  Outro CRM · Franqueado · qualquer valor futuro

`inbound - Repasse` conta como Inbound (1 pt) por decisão dele. "Sem
Classificação" → 1 pt como piso conservador (ele está corrigindo a
classificação na origem; se sobrar deal sem classificar, pontua o
mínimo). `pesoFonte()`/`normalizarFonte()` tratam acento, caixa e
espaço em volta do `-`, então `INBOUND`, `Outro CRM`, `inbound -
Repasse` caem certo. Multiplicador de velocidade e bônus ×1,5 do "+1
no mesmo dia" **inalterados** — só o insumo do peso de volume mudou.

**Front:** `RrUnidade`/`VendaUnidade` carregam `fonte` (era `origem`);
`LinhaTrilha.volumeOutbound` → `volume2pts`; `useCorridaPerformance`
faz `select` de `fonte_macro` no lugar de `origem_comercial`. A régua
cinza dentro de cada `TrilhaCard` (SDR/Closer) na aba Campanha de
Metas ganhou a tabela de fontes por peso (1 pt / 2 pts), pro time
inteiro entender a regra sem sair da tela; subtítulo por pessoa
passou de "· N outbound" pra "· N de 2 pts".

Nota de leitura: em Set/2026, das ~30 RR realizadas, 20 estão como
"Sem Classificação" (→ 1 pt) — a competição só fica significativa
depois do ajuste de classificação na origem que o Junior está fazendo.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (302 testes,
~19 novos/ajustados em `corridaPerformance.test.ts`) + `oxlint` limpo
nos arquivos tocados, em worktree fora do OneDrive. App exige login —
não visto renderizado; mapa de peso conferido por SQL contra a base
real. PR #117.

### 2026-09-09 (4) — Campanha de Metas: botões de volta consertados + dados seguem a(s) volta(s), multi-seleção

Junior reportou 2 bugs na aba **Campanha de Metas** (`CampanhaMetas.tsx`,
rota `/gp-setembro` — `GpSetembro` é só re-export de `CampanhaMetas`).

**Bug 1 — botões/pills invisíveis.** A página usava `var(--ws-brand)` em 9
lugares, **token que não existe** no design system (o certo é
`--brand-accent`, `#E10600` no tema F1 — ver `src/index.css` /
`src/styles/gp-mode.css`). `var()` sem fallback não resolve → o botão
*ativo* (fundo `--ws-brand` + texto branco) ficava transparente sobre a
página clara e sumia. Por isso a volta selecionada não aparecia e o toggle
só mostrava "Ciclo mensal" (o "Ciclo semanal", ativo por padrão, também
invisível). Trocado nos 9 pontos.

**Bug 2 — a volta selecionada não filtrava nada** (só trocava um rótulo no
card Classificação; o toggle Ciclo semanal/mensal também era inerte).
Agora:
- **Seletor de voltas = multi-seleção** (marque várias p/ o acumulado). A
  janela ativa é a **UNIÃO** das voltas — V1 + V3 não-contíguas mantêm o
  buraco da V2 de fora. `Ciclo mensal` = mês inteiro, botões apagados
  (`disabled`). Default: `Ciclo semanal` na volta atual.
- **Realizado** (closers → Classificação/ranking/Meta do time/cards de
  piloto; trilhas SDR/Closer; Grid dos SDRs) passa a contar só a janela.
- **Meta do Closer na janela** = meta mensal viva de
  `DB_Metas_Performance` (R$ 981.385 / 25 un no time em set/26) × a
  **fração das voltas**. A FORMA da distribuição semanal (não-uniforme)
  vem de `Metas 2026.xlsx` (`General - Líderes de Expansão`, aba **Closer**
  · bloco "FECHAMENTO POR SEMANA"): Douglas/Jéssica `20/40/20/20%`, Bruna
  `25/25/25/25%`, Aurélio `12,5/25/37,5/25%`. Somando as 4 voltas dá
  exatamente a meta mensal. Vale pra R$ e unidades; % de atingimento
  recomputado na página sobre a meta escalada.
- **Meta do SDR na janela** (SQL/RR do Grid) — a planilha só tem semanal
  de **ligações**, não de SQL/RR, então é **rateada pelos dias** de cada
  volta (V1–3 = 7/30, V4 = 9/30). Subtítulo avisa "meta rateada pelos dias
  da(s) volta(s)".
- **Trilhas de pontos** (Corrida de Performance) só janelam volume/pontos
  — não têm meta. Ver [[corrida-performance-pontuacao]].
- Seguem **mensais** de propósito: "Histórico de resultados", barrinhas de
  histórico dos pilotos, "Metas por Marca" (tem seletor próprio).
- Hero banner ("Volta X de 4", dias pra bandeirada) continua mostrando a
  volta **atual**, não a selecionada — é status, não filtro.

**Implementação.**
- `src/constants/metasCampanhaF1.ts` (novo, testado — 17 casos):
  `VOLTAS_F1` (datas + `fracaoDias` + label), `FRACAO_VOLTA_CLOSER`,
  `emJanelas`/`janelasKey` (recorte client-side por **dia Brasília** via
  `toLocalDate`, união de janelas), `fatorMetaCloser`/`fatorMetaSdr`,
  `janelaLabel`, `pctDecorridoJanela` (ritmo esperado da janela).
- `useMetasClosers` e `useCorridaPerformance` ganham param **opcional**
  `janelas`: a query **segue trazendo o mês inteiro**, o recorte é na
  agregação (`useMemo` com `janelasKey` como dep estável) — trocar de
  volta **não refetcha**. Sem `janelas` (ex.: `GpStrip`) o comportamento é
  o mês todo, inalterado. `useMetasClosers` passou a guardar as linhas
  cruas em estado e derivar `closers` por `useMemo` (antes agregava dentro
  do `fetchAll`). `useCorridaPerformance.fetchSqls` agora seleciona
  `data_agendamento_reuniao_sql` (antes só `nome_sdr`).

Verificado: `npm run build` (tsc -b) + `npx vitest run` (297 testes, 17
novos em `metasCampanhaF1.test.ts`) + `oxlint` limpo, num git worktree
fora do OneDrive. App exige login — recorte por volta conferido por SQL
contra a base real (set/2026 · V1: Sarah 8 SQL/6 RR, Xayane 11/12, Thiago
0/4 · V2: Sarah 12/3, Xayane 3/2 · 0 vendas fechadas no mês → trilha
Closer "sem vendas no período"). PR #113. O 1º deploy falhou num passo de
infra do pipeline (`ssh-keyscan` pro VPS); `gh run rerun --failed`
resolveu.

### 2026-09-09 (3) — Visão Geral: Odonto Legacy no Grid + segregação Oral Unic em 3 buckets

Auditoria de MQL/investimento na Visão Geral revelou 3 problemas encadeados,
todos consertados em 3 PRs sequenciais (#109 → #110 → #111).

**Achado 1 — Consolidado não fechava com a soma do Grid.** Em Set/2026, o
KPI grande mostrava 345 MQL mas a soma dos 7 cards do Grid dava 241 —
**104 MQL invisíveis (30% do total)**, todos Odonto Legacy.

Causa: `BRAND_LIST_MARKETING` (`brands.ts:43`) filtrava `odonto-scale` fora
do Grid com o comentário *"Odonto Legacy fica dentro de Oral Unic"*. Na
prática, **100% dos 214 leads Legacy com marker `[ODL]/[OS]` em Set/2026
estão gravados com `marca='Odonto Scale'`**, não em Oral Unic — o filtro
escondia dado real. `VALID_MARCAS` do Consolidado incluía `Odonto Scale`,
descolando os 2 lados.

Fix (#109): deletar `BRAND_LIST_MARKETING` — só era consumido na Visão
Geral. `BRAND_DEFS` passou a mapear `BRAND_LIST` inteiro (8 cards). Saúde
da Marca não afetada (Odonto Legacy segue como sub-tab dentro de Oral Unic,
regra separada).

**Achado 2 (só depois do #109 chegar em produção) — Odonto Legacy tinha 104
MQL mas R$ 0 de investimento**, CP-MQL zerado. Padrão **inverso** dos leads:
100% do invest Odonto Legacy em Set/2026 está gravado como `marca='Oral
Unic'` com marker `[ODL]/[OS]`, **não** em `marca='Odonto Scale'`.

Fix (#110): helper local `filterMediaByMarca` reproduz a regra do
`useMediaOdontoLegacy` (usado em Saúde da Marca) e aplica em
`computeScope`, `computeBrands` e `buildSeries`. Split por marker
(`isMediaOdontoLegacy` de `oralUnicMapping.ts`):
- Card **Odonto Legacy**: `marca='Odonto Scale'` cru + `marca='Oral Unic'`
  com `[ODL]/[OS]`
- Card **Oral Unic**: `marca='Oral Unic'` sem marker Odonto

Consolidado inalterado no #110 — só realoca entre cards. Em Set/2026:
card Odonto Legacy foi de R$ 0 → **R$ 8.290**, Oral Unic de R$ 18.030 →
R$ 9.740.

**Achado 3 — Comunidade Legacy (`[CMD]`) ainda inflava o card Oral Unic em
R$ 3.960**, sem MQL correspondente. Decisão de negócio do Junior: o
ecossistema Oral Unic vive em **3 buckets segregados**:
- **Franquia** (Nossa + V4): `[OUF]` + `[V4]` + sem marker
- **Consultoria** (Odonto Legacy = Scale, mesma coisa): `[ODL]`, `[OS]`, e
  as 2 Google Search Intenção mapeadas manualmente em
  `oralUnicMapping.ts:isMediaOdontoLegacy`
- **Comunidade** (`[CMD]`, `[LEGACY]`): **FORA da Visão Geral**. Segue
  visível em Saúde da Marca / S&OP como topo de funil — não tem MQL nem
  meta de venda, então inflaria CP-MQL do card sem contrapartida

Fix (#111): helper `isComunidadeRow` aplicado no `filterMediaByMarca`
(bucket Oral Unic) + no Consolidado de `computeScope`/`buildSeries`.
Consolidado cai R$ 3.960 em Set/2026 (Comunidade some da tela principal).

Nota: `[SEARCH] LEGACY Franchise marca` (R$ 42 em Set) tem "LEGACY" no
nome mas foi confirmado como **Franquia** pelo Junior — não bate com
nenhum helper de Legacy/ODL, cai correto em Franquia.

**Achado colateral (não é bug de dashboard, dado real do banco):** Franquia
Nossa Oral Unic despencou de **R$ 27.880 (jul)** → **R$ 14.354 (ago)** →
**R$ 148 em set (9 dias)**. Migração completa Nossa → V4 iniciada em
ago/2026 quando a conta compartilhada V4 foi ligada (24/08). Ritmo V4 em
set: R$ 626/dia. Junior notificado — decisão de negócio, fora de escopo do
dashboard.

Verificado: `npm run build` limpo nos 3 PRs (~220ms cada), 280/280 testes
passando. Auditoria por SQL contra a base real (queries mostradas ao Junior
antes de cada fix). App exige login — não visto renderizado nesta sessão.
Deploys #109 às 13:40, #110 às 13:51, #111 às 14:06.

Bônus da sessão (não relacionado ao Visão Geral): fotos F1 da **Bruna**
(PR #107, card Closer, McLaren) e **Vanessa Daniel** (PR #108, Grid SDR,
Ferrari) completam o grid de fotos da Campanha de Metas — todas as 8
pessoas (4 Closers + 4 SDRs) agora com foto real.

### 2026-09-08 (8) — Comitê entra no funil da Visão Macro

Sequência da entrada "Pré-Contrato" de 08/09. Junior pediu **Comitê** entre
Oportunidade · COF e Pré-Contrato na Visão Macro. Mesmo caso: a etapa já
existia no catálogo (`STAGE_DATE_FIELD` → `data_comite`, `STAGE_ORDER`,
`STAGE_LABEL`) e no funil completo de 12 etapas da Performance — só estava
fora do subconjunto da Visão Macro. Mudança de uma linha: `MACRO_STAGES`
(`FunilVendas.tsx`) foi de 9 pra 10 etapas. Funil (Performance), Aging e
Atual herdam sem outra alteração — os três iteram sobre `MACRO_STAGES`
(Performance via `montarFunil`, Aging/Atual via `ordenarPorMacroStages`).

Nota de leitura: no modo Performance a linha aparece sempre (mesmo com 0);
em Aging/Atual só quando há negócio em aberto parado nela — comportamento
de propósito dos dois modos. E como o funil não é monotônico e Comitê é
usado por poucos funis, o degrau vem pequeno e a conversão
Oportunidade→Comitê pode passar de 100% (seta pra cima).

Verificado: `npm run build` (tsc -b) + `npx vitest run` (280 testes) via
`~/ws-dashboard-build`. App exige login — não visto renderizado.

### 2026-09-09 (2) — Campanha de Metas: "Corrida de Performance" nos cards + Grid dos SDRs com dado real

Junior pediu 4 ajustes na aba **Campanha de Metas** (`CampanhaMetas.tsx`,
rota `/campanha-metas`; não confundir com a página `/gp-setembro`).

**1. Os 4 cards de prêmio viram 2 cards de trilha.** Pole Position / Volta
Mais Rápida / Pit Stop Perfeito / Troféu Senna saíram; entraram **Trilha
SDR** e **Trilha Closer**, seguindo `corrida-de-performance-logica.md`
(doc que o Junior mandou). Modelo **híbrido** (decisão dele): cada card
mostra a **regra** (pontos de volume × degraus de velocidade) + a
**pontuação do mês por pessoa** — sem ranking cross-trilha, sem os
guardrails de no-show/desconto do doc.

Motor puro e testado: `src/lib/corridaPerformance.ts`. Regra:
`PONTOS = Σ (volume da unidade × multiplicador de velocidade daquela
unidade)` — aplicado **por-RR / por-venda**, nunca sobre a média do período
(o exemplo 3/50/48/51/49 dias do doc vira teste). Volume: 1 pt inbound /
2 pt outbound (lê `origem_comercial`; `Prospecção Ativa` = outbound), ×1,5
se a pessoa fez +1 unidade no mesmo dia calendário (Brasília, via
`toLocalDate`). Velocidade SDR = `data_agendamento_reuniao_sql −
data_novo_mql` (degraus 0,5 / 1 / 3 / 7 dias → 1,5× … 0,5×); Closer =
`data_venda − data_reuniao_realizada` (14 / 17 / 28 / 40 dias). Degraus
fixos do doc (mediana do time SDR ≈ 1,0 d, Closer ≈ 16,8 d — n pequeno,
recalibrar).

**2. Faturamento dos closers: confirmado correto, sem mudança.** Já vinha
de `vw_funil_vendas` (`status_atual='Ganho'`, `data_venda` no mês,
`valor_contrato` por `nome_closer`) — mesma fonte e trava da aba
Performance (`buildCloserRows`). Em deal Ganho, `valor_contrato` é
**idêntico** a `valor_produto` (o "campo de Produto" / taxa de franquia do
PR #91) — conferido ago/2026, 0 linhas divergentes. Set/2026 tem 0 vendas
fechadas, por isso os cards mostram R$ 0 — não é bug. Mantido em
`valor_contrato` pra não divergir da Performance.

**3. "Histórico de resultados": vem de `useHistoricoAtingimento`** — 1 query
em `DB_Metas_Performance` (`funcao='Closer'`, `meta_financeira`, meses
mar–ago/2026) + 1 em `vw_funil_vendas` (Ganhos no range), agregado no
cliente por (closer, mês). Célula = `soma(valor_contrato) ÷ meta_financeira
× 100`; "—" quando não há meta no mês; MÉDIA = média das % só dos meses com
meta. Filtrado por `CLOSERS_ATIVOS`. **Não foi tocado** — Junior só
perguntou a origem.

**4. Grid dos SDRs.**
- **Metas viram inteiro** (`nfCeil`) — some o "73,7" e o
  "58,84999999999999" (as metas de `meta_sql` / `meta_reuniao_realizada`
  no banco são fracionárias por causa do rateio por marca).
- **Realizado ligado**, mesma fonte da Performance: SQL =
  `data_agendamento_reuniao_sql` no mês, RR = `data_reuniao_realizada` no
  mês, contados por `nome_sdr` (lista canônica `SDRS_ATIVOS`). Antes vinha
  `0` hardcoded (`useMetasSDRs` tinha `realizadoSql: 0` placeholder).
- **Linha "Agendamento" removida** — `meta_agendamento == meta_sql` em
  toda linha do banco, e "Agendamento"/"SQL" são a mesma etapa depois da
  padronização de nomenclatura (PR #89). Entra **"Tempo até agendar"**
  (mediana MQL→agendamento + tag do degrau) — a dimensão de velocidade do
  doc.
- Some a pill "AGUARDANDO" e a nota "Realizado em definição com o time".
- Vanessa Daniel não tem meta de SDR em setembro → card dela zera
  legitimamente (0 / 0). Foto F1 dela ainda pendente (Junior vai mandar).

**Hook novo `useCorridaPerformance(mesRef)`** — 3 recortes do mês em
`vw_funil_vendas` (RR realizada, SQL agendado, venda ganha), **sem filtro
de origem** (o peso K.O. da pontuação precisa de Inbound + Prospecção Ativa
juntos). Mesmo padrão de query focada de `useMetasClosers` /
`useHistoricoAtingimento`. Devolve `sdrTrilha` / `closerTrilha`
(`LinhaTrilha[]`) + `sdrRealizado` (Map por SDR) pro Grid.
`useMetasSDRs` enxugou: saiu `meta_agendamento` e os campos `realizado*`
placeholder.

**Fora de escopo** (dito ao Junior): hero banner, `PolePositionCard`, chip
"Pool de prêmios · R$ 12k", `SennaCard` da sidebar, `GpStrip`, página
`/gp-setembro`.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (280 testes, 14
novos em `corridaPerformance.test.ts`) num git worktree fora do OneDrive.
App exige login — não visto renderizado; inputs conferidos por SQL contra
a base real (set/2026: Xayane 13 RR / mediana 0,76 d, Sarah 6 / 0,47 d,
Thiago 4 / 1,98 d, Vanessa 0; 0 vendas no mês → trilha Closer mostra "sem
vendas"). PR #102.

### 2026-09-09 — MultiSelect estilo Excel: limpar/selecionar tudo sempre visíveis, filtro obrigatório vazio vira erro, lista de Marca consistente

Continuação da entrada de 08/09 (7). Junior pediu 3 ajustes:

**1. Rodapé estilo Excel.** "Selecionar tudo" e "Limpar seleção" **sempre**
renderizados (quando há opções), esmaecidos (`opacity .4`, `disabled`) quando
não fazem nada. "Limpar" agora é sempre `→ []` — saíram `clearTo`/`clearLabel`/
`resolveClear`/`rodapeAcoes` (da entrada anterior). Helper puro novo
`acoesRodape(selected, optionValues)` → `{ selecionarTudoAtivo, limparAtivo }`.

**2. Filtro obrigatório vazio = estado inválido, não trava.** `minSelected`
virou `required`. Sai a trava que impedia desmarcar o último item — o usuário
pode zerar Marca/Período. Quando zera:
- o controle ganha borda + halo vermelho (`--status-critico`), `aria-invalid`,
  e o resumo vira "Selecione…";
- a página (Visão Macro, Performance, Análise de Perda) esconde o conteúdo e
  mostra `FiltrosObrigatoriosAviso` (componente novo, estilo `QueryErrorBanner`)
  — "Selecione uma marca e um período para ver os dados". `FilterBar` continua
  no topo pra corrigir. Guard por página: `brandKeys.length === 0 || (periodMode
  !== 'dia' && periodValues.length === 0)`, antes do `return` principal (depois
  de todos os hooks). Modo Dia nunca fica inválido.
- `SharedFiltersContext`: `brandKeys`/`periodValues` aceitam `[]`
  (`isStringArray`, não mais `isNonEmptyStringArray`); `range` cai em `rangeDia`
  quando `ranges` está vazio (evita crash em hook; a página não renderiza dados
  mesmo). Recuperação: o "Limpar" global da `FilterBar` (`resetFiltros`) volta
  aos padrões.

**3. Lista de Marca consistente — sem "We Scale" fantasma.** "We Scale"
(ex-"Scale Partners", 8ª marca adicionada por outra sessão em 08/09) tem **0
linhas em `vw_funil_vendas`** — o funil dela ("Eventos") está fora do allowlist.
Aparecia/sumia do dropdown conforme a seleção. Correções:
- **`useFunilVendas` não filtra mais marca no servidor** — as 3 páginas
  carregam o recorte inteiro da origem e filtram marca no cliente (via `scope`),
  igual Fonte/SDR. Removido `marcaFetch` das 3 páginas (e o `marca?` do hook, do
  `useMediaData` e do `useMetasPerformance` na Performance). Custo: a interação
  "1 marca só" fica tão pesada quanto o Consolidado (que já é o padrão). Decisão
  do Junior.
- **`opcoesMarcaDisponiveis(marcasDisponiveis)`** — 1 regra só em qualquer
  estado: as marcas de `BRAND_LIST` com ≥1 deal no recorte (origem + período).
  Saiu o ramo "seleção estrita mostra todas" (08/09 (7)) **e** o escape hatch
  `∪ brandKeys` — redundante agora que "Limpar"/"Selecionar tudo" estão sempre
  disponíveis, e era o que vazava "We Scale" (presente em `TODAS_MARCAS`).
  `Premium Club` (3 deals na view, não está em `BRAND_LIST`) segue fora do
  filtro — não é marca de UI; fora de escopo.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (266 testes) via
`~/ws-dashboard-build`. App exige login — UI não vista renderizada; lógica
coberta por `MultiSelect.test.ts` e `brands.test.ts`.

### 2026-09-08 (7) — "Limpar seleção" do MultiSelect volta ao estado sem recorte; Marca não trava mais numa marca só

Junior reportou dois bugs no filtro de Marca (valem pra qualquer `MultiSelect`
com piso): (1) "Limpar seleção" não limpava — deixava a **primeira** marca
selecionada; (2) quando isso acontecia, as **outras opções sumiam** do dropdown
e só voltavam pelo botão "Limpar" global da barra.

**Bug 1 — clear que não limpa.** [`MultiSelect.tsx`](src/components/ui/MultiSelect.tsx):
o botão fazia `onChange(minSelected === 0 ? [] : [selected[0]])`. Marca tem
`minSelected={1}` (não pode ficar vazio — quebra o escopo do funil e o
`isNonEmptyStringArray` do contexto), então "limpar" virava "mantém a 1ª".
Fix: props novas `clearTo?: string[]` + `clearLabel?: string`. Quando definidas,
o botão vai pro estado "sem recorte": **Marca → todas as 7 marcas (Consolidado)**,
**Período (mês/trim/ano) → só o período atual** (antes também caía em
`[selected[0]]`, igualmente arbitrário). Os 4 filtros abertos (Fonte/Sub-fonte/
SDR/Closer) e os 5 do `StageDealsDrawer` não passam `clearTo` — continuam
limpando pra `[]` = "Todas", comportamento intacto.

**Bug 2 — opções somem ao isolar 1 marca.** `opcoesMarcaDisponiveis`
(`brands.ts`) derivava a lista das linhas carregadas. Com **exatamente 1 marca**
selecionada o fetch filtra no servidor, então as linhas só têm essa marca e o
dropdown colapsava pra 1 opção — e o rodapé (`selected.length < options.length`
= `1 < 1`) escondia até o "Selecionar tudo". Era a "ressalva pré-existente" de
31/08. Fix: **seleção estrita (não-Consolidado) mostra a `BRAND_LIST` inteira** —
uma vez que o usuário isolou marcas, as linhas não dizem mais "quais têm dado",
então não dá pra estreitar. O ramo Consolidado mantém o estreitamento
intencional (ex.: Prospecção Ativa não tem Eletrovias/Viva).

**Rodapé refeito** (`rodapeAcoes`, pura e testada): "Selecionar tudo" some
quando o "Limpar" já leva a todas as opções (caso da Marca, onde `clearTo` ==
todas as marcas) — evita dois botões com o mesmo efeito; "Limpar" só aparece
quando muda algo. Período mantém os dois (ações distintas: "Selecionar tudo" =
todos os meses, "Limpar" = só o mês atual).

Verificado: `npm run build` (tsc -b) + `npx vitest run` (269 testes, +17:
`MultiSelect.test.ts` novo com 15, +2 em `brands.test.ts`) via
`~/ws-dashboard-build`. App exige login — não visto renderizado.

### 2026-09-08 (6) — Leadtime dos pop-ups em dia/hora/minuto

Junior reclamou que "4.3 dias" nas colunas de tempo dos pop-ups fica ruim de
ler. Novo formatador `fmtDuracao(dias)` em `dealDrawerShared.tsx`: `"4d 7h
12min"`, `"6h 0min"`, `"29min"` — acima de 1 dia mostra os três componentes;
abaixo, some o dia (e a hora, se zero). null/NaN → `"—"`, ≤0 → `"0min"`.

Aplicado nas 6 células de tempo por-deal dos pop-ups: Leadtime
(`StageDealsDrawer` nos dois modos, `SimpleDealsDrawer`, `PerdaDealsDrawer`,
`RepeatedDealsDrawer`) **e** "Parado na etapa" (`StageDealsDrawer` Aging/Atual —
troquei junto pra não ficar `"4d 7h 12min"` do lado de `"2.3d"` na mesma
tabela). `fmtDias` (compacto, `"4.3d"`) **continua** só na
`EtapaLeadtimeList` da Visão Macro, onde os valores são MÉDIAS de vários deals
e dia/hora/minuto seria falsa precisão.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (259 testes, 6 novos
pra `fmtDuracao`) num worktree fora do OneDrive. App exige login — não visto
renderizado.

### 2026-09-08 (5) — Colunas "Leadtime" e "Taxa de Franquia" em todos os pop-ups de deal de Vendas

Junior pediu duas colunas novas em **todos** os pop-ups de deal das abas de
Vendas: **Leadtime** e **Taxa de Franquia** (ao lado de Unidades).

**Banco — `vw_funil_vendas` (`CREATE OR REPLACE VIEW`, matview não tocada,
mesmo padrão do `sub_fonte_crm` em 31/08).** Coluna nova `valor_produto
numeric` = valor do **Produto** anexado ao deal no RD (`payload->>'_valor_
contrato'`), que é o que representa quanto foi/seria faturado de taxa de
franquia. Mesma extração numérica que `valor_contrato` já faz na matview
(inclusive tratando `"0"` como ausente via `NULLIF(...,0)` — sem isso, ~7.100
deals apareceriam com "R$ 0,00" porque o payload traz `_valor_contrato: "0"`
explícito na maioria), **mas SEM o gate de `status = 'Ganho'`**: fica
disponível em qualquer etapa/status. `COALESCE(<extração>, d.valor_contrato)`
cobre o caminho legado (`atributos_legado`) pros deals Ganhos. É **total** do
deal, não por-unidade (deal de 2 unidades mostra o total faturado). Checksum
da view idêntico antes/depois (7.108 linhas, 45 ganhos, 4.826 perdidos, 2.237
em andamento, `sum(valor_contrato)` = R$ 1.998.779,98, `sum(quantidade_
unidades)` = 389); `valor_produto` = `valor_contrato` em 100% dos Ganhos
(superset estrito) e passou a preencher **286 deals não-Ganhos** (perdidos/em
andamento com produto anexado) que antes não tinham valor visível.

**Front.** `FunnelRow.valor_produto` + `'valor_produto'` no `COLS` de
`useFunilVendas` → chega nos 4 pop-ups de uma vez (todos leem `vw_funil_vendas`
via `useFunilVendas`). Helper puro novo `leadtimeDias(inicio, ref, agora)` em
`dealDrawerShared.tsx` (testado): dias corridos do MQL (`data_novo_mql`,
fallback `data_criacao_original`) até a **data de referência daquela linha no
pop-up** — entrada na etapa (Performance), venda (Receita/Fechamentos), perda
(Análise de Perda), última repetição (Repetidos), ou hoje se o deal ainda está
vivo. `null` (mostra "—") quando falta o início, data inválida, ou a `ref` é
anterior ao início.

Por pop-up:
- **`StageDealsDrawer`** (Visão Macro + Performance): "Taxa de Franquia" depois
  de Unidades; "Leadtime" nova coluna. Nos modos Aging/Atual a antiga coluna
  **"Em andamento" virou "Leadtime"** (é a mesma métrica: tempo em andamento no
  funil inteiro desde o MQL), ao lado de "Parado na etapa". No modo Performance
  "Leadtime" = MQL → entrada na etapa.
- **`SimpleDealsDrawer`** (KPIs Receita/Fechamentos/Vendas por fonte): "Taxa de
  Franquia" depois de Unidades; "Leadtime" (MQL → `data_venda`) antes de Data.
  Mantida a coluna "Valor" (`valor_contrato`) — pra deal Ganho as duas batem.
- **`PerdaDealsDrawer`** (Análise de Perda): a coluna **"Valor" (quebrada — era
  `valor_contrato`, sempre `NULL` pra Perdido) foi substituída por "Taxa de
  Franquia"**. Adicionadas "Unidades" (não existia aqui) e "Leadtime"
  (MQL → `data_perdido`).
- **`RepeatedDealsDrawer`** (Repetidos, Visão Macro): "Unidades", "Taxa de
  Franquia" e "Leadtime" (MQL → última repetição) antes de "Última repetição".

`MqlDrawer` (Lista de MQLs) ficou de fora — vive nas abas de Marketing (Saúde
da Marca / Visão Geral), outra fonte de dados (leads do Marketing, sem produto/
unidades).

Verificado: `npm run build` (tsc -b) + `npx vitest run` (249 testes, 6 novos em
`dealDrawerShared.test.ts`) num git worktree fora do OneDrive. Checksum da view
conferido por SQL contra a base real. App exige login — não visto renderizado.

### 2026-09-08 (4) — Padronização de nomenclatura nas abas de Vendas

Junior pediu 4 trocas de rótulo **só de exibição** (nenhum dado, view,
`StageKey` interno ou alias de `resolveStage` mudou) nas 3 abas React de
Vendas — Visão Macro, Performance, Análise de Perda:

1. **"Agendamento" / "Reunião Agendada SQL" → só "SQL".** `STAGE_LABEL['Reunião
   Agendada SQL']` foi de `'SQL · Reunião agendada'` pra `'SQL'` — pega as
   barras de funil das 3 abas de uma vez. Na Performance, "trocar tudo" a
   pedido dele: leadtimes "Conexão/Contato Efetivo → Reunião Agendada" →
   "→ SQL", "Tempo para Agendar" → "Tempo até o SQL", card "SQL (reuniões
   agendadas)" → "SQL", conversão "MQL → Agendamento" → "{MQL/Lead} → SQL".
2. **"Reunião Realizada" / "RR" → "Diagnóstico" / "DIAG".** `STAGE_LABEL`
   já usava `Diagnóstico` como chave; o que mudou foi o texto solto:
   colunas de tabela `RR` → `DIAG` (SDR e Closer), cards "RR (reuniões
   realizadas)" / "Reuniões realizadas" → "Diagnóstico", leadtime "Tempo
   para Realizar Reunião" → "Tempo até o Diagnóstico", conversões
   "Reunião Realizada → SAL" → "Diagnóstico → SAL".
3. **"SAL qualificados" → "SAL"** nos cards da Performance (SDR e Closer).
4. **MQL vira "Lead" na visão Prospecção Ativa.** MQL só faz sentido pra
   lead qualificado vindo do Marketing (Inbound); em Prospecção
   Ativa/Outbound o topo do funil é só "Lead". Dois helpers novos em
   `metrics.ts`: `mqlWord(origem, plural?)` → `'MQL'`/`'MQLs'` no Inbound,
   `'Lead'`/`'Leads'` na Prospecção Ativa; `stageLabel(stage, origem)` =
   `STAGE_LABEL[stage]` com a troca do topo aplicada. As 3 páginas já
   liam `origem` do `useSharedFilters()` — passaram a usar `stageLabel(…,
   origem)` em vez de `STAGE_LABEL[…]` em todo rótulo visível, e
   `mqlWord(origem)` nos textos soltos ("Conversão {MQL/Lead}→Ganho",
   "{MQL/Lead} no período", coluna "{MQL/Lead}", "sobre os {MQLs/Leads}
   do período", "Funil · {MQL/Lead} → SAL" etc.). O `Heatmap` da Análise
   de Perda ganhou prop `origem` pros cabeçalhos de coluna.

**Fora de escopo** (decisão do Junior): `metasEngine.ts` (etapa "Reunião
Realizada" é do motor de metas, outro subsistema), páginas de Marketing,
`MqlDrawer`, e a página **GP Setembro** (HTML estático da campanha F1).

Verificado: `npm run build` (tsc -b, exit 0) + `npx vitest run` (247
testes, 4 casos novos em `metrics.test.ts` pra `mqlWord`/`stageLabel`)
num worktree fora do OneDrive. App exige login — não visto renderizado.

### 2026-09-08 (3) — Performance/SDR: conversões SQL→SAL e SQL→No-show; card de conversões sem barra

Junior pediu 2 conversões novas no card "Conversões — topo do funil" da aba
SDR:
- **SQL → SAL** = `strip.sal / strip.sql`.
- **SQL → No-show** = deals que passaram pela etapa "No Show" ÷ SQL. Nova
  contagem `strip.noShow` via `countStageEvents(eventos, 'No Show', …)` —
  mesma base por evento das demais linhas. "No Show" já existia no catálogo
  do `metrics.ts` (`data_no_show`, alias `No Show / Reagendamento`), fora de
  `STAGE_ORDER` de propósito.

Junto, o layout do `ConversoesCard` foi refeito a pedido dele: **sai a barra
de 0–100% e a marcação "Gargalo/Melhor"** — a polaridade "maior = melhor"
não vale pra conversão e é invertida pro No-show (alto = ruim). Entra uma
grade de blocos (`repeat(auto-fit, minmax(150px, 1fr))`): rótulo em cinza +
`XX%` grande em cor neutra (`--ws-text-primary`), no mesmo estilo dos cards
de Leadtime logo abaixo. `ConversionBar` e a const `GARGALO` foram
removidos. O componente é compartilhado, então o card "Conversões — fundo
do funil" da aba Closer herdou o mesmo layout.

Nota de leitura: o card do SDR mistura "Agendamento" (linhas antigas) e
"SQL" (linhas novas) pro mesmo estágio — os rótulos antigos ficaram
intocados de propósito (diff mínimo, e "Agendamento → Reunião Realizada"
lê melhor que "SQL → RR").

Verificado: `npm run build` (tsc -b) + `npx vitest run` (220 testes) via
`~/ws-dashboard-build`. App exige login — não visto renderizado. PR #87.

### 2026-09-08 (2) — Análise de Perda migra pro stack da Visão Macro; motivos de perda deixam de ser frágeis a acento

Última das 3 abas de Vendas ainda na base antiga (pendência da seção 8).
Pedido do Junior: validar se os números batem com Visão Macro/Performance,
trazer os mesmos filtros, e melhorar a aba com as ideias das outras duas
(popup de deals).

**Validação antes de mexer no código.** Cruzando `vw_perdas` (evento) com
`vw_funil_vendas` (`status_atual='Perdido'`) em agosto/2026 direto no banco:
947 deals distintos vs. 918 — a diferença é quase toda **deal de teste** que
`usePerdas.ts` não filtrava direito (só excluía `nome_negociacao ilike
%teste%`, não motivo de teste tipo `"[NOVO] Teste"`/`"Registro de teste -
apagar"`, nem funis legados fora de `SDR`/`Closer`/`Prospecção
Ativa`/`Odonto Scale`). `computeMotivos`/`computeKpis` da página antiga
também não excluíam a categoria `ignorar` (teste/duplicado) — contava cheio
em "Negociações Perdidas" e aparecia como barra cinza no ranking de motivos.

**Fonte de dados: `vw_funil_vendas`, não `vw_perdas`.** `metrics.ts` já
tinha `isLoss`/`rowsInLoss` (a mesma trava do Fechamento, por
`status_atual === 'Perdido'`) — usada até agora só pelo card "Tempo de
ciclo" da Visão Macro. Virou a base inteira da Análise de Perda. **Zero
mudança de banco**: `vw_funil_vendas` já tinha `motivo_perda`,
`data_perdido`, `valor_contrato`, `fonte_macro`, `sub_fonte`, `nome_sdr`/
`nome_closer`, `origem_comercial` — os mesmos campos que Visão Macro/
Performance já liam. `vw_perdas`/`usePerdas.ts` e `vw_funil_compat`/
`usePerformanceEquipe.ts` ficam órfãos (não deletados — mesmo padrão que
`usePerformanceEquipe` já tinha ficado após a migração da Performance em
03/09, pro caso de algo voltar a precisar deles).

**Lógica extraída pra `src/lib/perdaRows.ts`, testada.** As agregações
(`computeKpis`/`computeMotivos`/`computeEvitavel`/`computeEtapas`/
`computeCruzamentos`/`computeResponsaveis`/`computeMarcas`) viviam inline no
`.tsx`, sem nenhum teste. "Etapa que mais perde" e a etapa de cada linha do
card "Onde e quando se perde" usam `currentStage(row)` — de graça, herdam a
trava "Reunião Agendada SQL só conta no funil do Closer", que a lógica
antiga (baseada em `vw_perdas.etapa_canonica`) não aplicava. "Perda por
responsável" usa `stageOwnerRole` da etapa onde o deal foi perdido — não
presume que só `nome_sdr` OU `nome_closer` vem preenchido: verificado no
banco, 578 de 4.757 deals perdidos têm os dois campos preenchidos ao mesmo
tempo (passaram pelas duas camadas antes de perder).

**KPI novo: Receita Perdida.** Soma `valor_contrato` só dos perdidos com
`data_oportunidade` preenchida — por pedido do Junior, não faz sentido
contar como receita perdida um deal que nunca teve proposta de valor real
(ex.: perdido ainda em Diagnóstico, sem produto/valor definido).

**Filtros: `FilterBar` inteira.** Marca multi-seleção, Período multi +
granularidade, Fonte/Sub-fonte cruzados, SDR/Closer, "Deals criados no
período". Preservados os 2 controles que só existem nesta aba — Processo×
Mercado (motivo) e SDR×Closer por camada (responsável) — sem equivalente na
barra compartilhada. **Fora**: toggle Contagem (Passagens não se aplica a
evento terminal único — perda é trava de snapshot, igual Fechamento) e
toggle Vendas Negócios×Unidades (não migra como toggle; virou o KPI de
Receita Perdida). `FilterBar` ganhou `hideVendasToggle`/`hideContagemToggle`
(opcionais, default mostra — Visão Macro e Performance não mudam) pra
esconder os dois nesta página.

**Filtro de SDR/Closer herdado, sem trabalho extra de biblioteca.** Outra
sessão implementou e mergeou `sdrs`/`closers` em `SharedFiltersContext` +
`FilterBar` + `funilFilterOptions` (PR #72, mesmo dia) enquanto esta
migração estava em design, de propósito deixando Análise de Perda de fora
pra esta sessão absorver — só consumiu o que já existia em `main`.

**Popups em quase tudo.** Componente novo `PerdaDealsDrawer.tsx` (mesmo
padrão de `SimpleDealsDrawer`, colunas de perda: Negociação/Marca/Motivo/
Etapa perdida/Responsável/Valor/Data) — clicável nas 3 KPIs escuras, cada
linha de Motivo/Etapa/Responsável/Marca, e cada célula do heatmap Motivo×
Etapa.

**`motivosPerda.ts` deixa de ser frágil a acento** (pendência da seção 8
removida). `classificarMotivo` normaliza NFD (remove diacríticos), colapsa
espaço ao redor de "/" e lowercase antes do lookup — as 3 variantes de "Sem
interesse / não quis conversa" e os 2 espaçamentos de "Sem budget/momento"
(hoje 2 entradas separadas por causa disso) viram 1 entrada só.
Comportamento de `classificarMotivo` (assinatura, retorno) não muda.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (226 testes,
17 novos: 13 em `perdaRows.test.ts`, 4 em `motivosPerda.test.ts`) num
worktree fora do OneDrive, sem interferir nas outras sessões rodando na
mesma pasta. App exige login — não visto renderizado nesta sessão;
`perdidasDeals` conferido por SQL contra `vw_funil_vendas` real (161
perdidos no recorte padrão — Inbound, Consolidado, mês corrente — mesma
trava `isLoss` da Visão Macro).

Spec: `docs/superpowers/specs/2026-09-04-analise-perda-migracao-visao-macro-design.md`
Plano: `docs/superpowers/plans/2026-09-04-analise-perda-migracao-visao-macro.md`

### 2026-09-08 — Pré-Contrato entra no funil da Visão Macro

Junior pediu a etapa **Pré-Contrato** entre Oportunidade · COF e Fechamento
na Visão Macro. Mesmo caso da Conexão (21/08): a etapa já existia no catálogo
(`STAGE_DATE_FIELD` → `data_pre_contrato`, `STAGE_ORDER`, `STAGE_LABEL`) e no
funil completo de 12 etapas da Performance — só estava fora do subconjunto da
Visão Macro. Mudança de uma linha: `MACRO_STAGES` (`FunilVendas.tsx`) foi de
8 pra 9 etapas. Funil (Performance), Aging e Atual passaram a mostrá-la sem
nenhuma outra alteração — os três iteram sobre `MACRO_STAGES`.

Nota de leitura: como o funil não é monotônico e Pré-Contrato é usado por
poucos funis, o degrau vem pequeno e a conversão Oportunidade→Pré-Contrato
pode passar de 100% (seta pra cima) — comportamento esperado, igual Conexão.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (220 testes) via
`~/ws-dashboard-build`. App exige login — não visto renderizado.

### 2026-09-04 (4) — Xayane (SDR) aparecia como Closer no filtro novo; trava por cargo em vw_deal_ciclo

Junior testou o filtro de SDR/Closer do PR #72 e reportou: a lista de Closer
trazia "Xayane" — ela é SDR, não Closer. "A lógica tá certa (mostra o que tem
no banco), mas operacionalmente tem algo errado."

**Investigação confirmou dado errado, não bug do filtro.** `nome_closer` (em
`vw_deal_ciclo`) é eleito com prioridade `evento > posse/posse_atual >
campo_rd`. Pra negócios que entraram numa etapa do Closer mas foram
perdidos/no-show **antes** de o RD reatribuir o dono pra um Closer de
verdade, o evento de `mudanca_etapa` captura `responsavel` = quem ainda era o
dono no RD naquele instante — quase sempre o SDR que agendou a reunião.
Provado com um deal real (`695712d7...`, Inpot): o dashboard mostrava
Closer = Xayane, mas `payload->>'Closer responsável'` (campo dedicado do RD,
mantido por outra automação, mais confiável) já dizia **Jéssica**.

**Tamanho:** 149 ciclos com `nome_closer` = nome de SDR puro (Xayane 104,
Thiago 27, Sarah Padilha 16), 87% perdidos mas **19 ainda "Em andamento"**
(afetavam contagem ao vivo, não só ruído histórico). Achado um precedente do
mesmo padrão já reconhecido em código: `useMetasClosers.ts` comentava
"Vanessa Daniel aparece como Closer... mas é SDR na realidade" — mesma
família de bug, canto diferente do dashboard.

**Fix em `vw_deal_ciclo`** (`CREATE OR REPLACE VIEW`, matview
`mv_deal_ciclo_enriquecido` refeita na hora): as três fontes de Closer
(`clo_evento`, `clo_posse`, e o ramo `posse_atual` dentro de `pre`) passaram a
exigir que o cargo da pessoa em `nome_cargo_foto` **não seja exatamente
`'SDR'`** — falha essa checagem e cai pro próximo da cadeia (`campo_rd`).
Cargo `'SDR/Closer'` (Vanessa Daniel) não é bloqueado, só o `'SDR'` puro —
ela pode legitimamente fechar negócio às vezes. `papel_responsavel` (que já
existia em `vw_deal_eventos_ciclo`, calculado do mesmo `nome_cargo_foto`, só
nunca tinha chegado até `clo_evento`) resolveu o lado evento sem precisar de
join novo; `clo_posse` e `posse_atual` ganharam `LEFT JOIN nome_cargo_foto`
próprio, porque partem de `vw_deal_posse.dono` (nome cru, sem cargo).

Verificado: checksum de `vw_deal_ciclo` e `vw_funil_vendas` idêntico
antes/depois (9.351 ciclos, 50 ganhos, 4.605 perdidos, 4.696 em andamento;
7.036 linhas / 6.712 ciclo atual / 45 ganhos / R$ 1.998.779,98 / 4.758
perdidos / 2.233 em andamento). Pós-fix: Xayane/Thiago/Sarah Padilha somem de
`nome_closer` (149 → 0); os 3 deals de exemplo resolvem pra `campo_rd`
corretamente (`695712d7...` e `6a733c30...` → Jéssica, `6a51996...` → Aurélio
Briano). Vanessa Daniel intocada (2 ciclos, como esperado).

**Achado colateral, não corrigido:** o problema espelhado do lado SDR é
**maior** — 568 ciclos com `nome_sdr` = nome de Closer ativo, mas
concentrados em funis legados (`Odonto Scale`, `Get it`, `Inpot`/`Lisô Laser`
como nome de funil) onde pode ser fato histórico real, não bug. Registrado
como pendência na seção 8 — decisão de aplicar a mesma trava fica pro Junior,
caso a caso.

### 2026-09-04 (3) — Filtros de SDR e Closer em Visão Macro e Performance

Junior pediu dois filtros novos na `FilterBar` compartilhada: **SDR** e
**Closer**. `buildScopeFilter` (`metrics.ts`) já tinha os campos `sdrs`/
`closers` prontos no `ScopeOptions` — declarados mas nunca usados fora do
popup de etapa (`StageDealsDrawer`, que faz seu próprio filtro local). Só
faltava expor isso como filtro global.

Implementação seguiu o molde exato de Fonte/Sub-Fonte: `sdrs`/`closers`
entraram como estado persistido no `SharedFiltersContext` (mesmo padrão de
array vazio = sem restrição, incluídos no `resetFiltros`), dois `MultiSelect`
novos na `FilterBar`, e `funilFilterOptions` ganhou `sdrs`/`closers` na
entrada e na saída — cruzando cada lista com os demais filtros ativos + a
janela de período, **inclusive um com o outro**: selecionar um SDR restringe
as opções de Closer aos que já trabalharam deal dele, e vice-versa (mesma
regra "estilo Excel" que já existia entre Marca/Fonte/Sub-fonte).

Escopo ficou só em Visão Macro + Performance, as duas abas que já
compartilham essa infra. Análise de Perda pediu coordenação: outra sessão do
Claude Code já estava rodando em paralelo, migrando exatamente essa aba de
`vw_marketing_funil` para `vw_funil_vendas` + `FilterBar` (a pendência da
seção 8) — avisada via `send_message` pra incluir o mesmo filtro de
SDR/Closer como parte dessa migração, evitando trabalho duplicado ou
conflito de merge.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (209 testes, 7
novos) num worktree separado (`git worktree add`, fora do OneDrive, sem
interferir nas outras sessões rodando na mesma pasta) — e desta vez também
**visto renderizado**: rota temporária sem autenticação (removida antes do
commit, mesmo padrão da entrada de 19/08 sobre o `DateRangePicker`)
confirmou os dois filtros populados com nomes reais, filtrando o funil
corretamente, e o cruzamento SDR↔Closer funcionando (selecionar "Thiago"
como SDR reduziu as opções de Closer a só "Jéssica"). PR #72, merge direto
a pedido do Junior.

### 2026-09-04 (2) — Performance: % de conclusão em vez de delta; SAL do SDR arredondado e preenchido

Dois ajustes rápidos em cima da entrada anterior (mesmo dia).

**% de conclusão, não delta.** "vs. esperado até hoje" mostrava um delta
assinado (ex.: "-18,6%"), que lê como déficit. Junior pediu o inverso: de 10
esperados, 8 feitos → mostrar "80%" (quanto já foi cumprido), não "-20%".
Novo `Ritmo.pctDoEsperado` (`realizado ÷ esperado × 100`, sem cap — passa de
100% quando adianta o ritmo); `deltaPct` continua existindo só internamente,
pro limiar do selo "no ritmo" (>= -2%), nunca mais exibido em texto. Aplicado
no `MetaRitmoCard` e nas duas linhas do `MetaBreakdownDrawer` por pessoa (a
segunda linha, "% da meta total", reaproveita `pctRealizado`, que já existia).

**Sem vírgula em meta fracionária, e meta de SAL do SDR preenchida.**
Rateio de meta entre 2 pessoas cobrindo a mesma marca (ex. SQL de Inpot ÷ 2)
gera número quebrado; o anel "Hoje" do popup mostrava isso cru com 1 casa
decimal ("0 / 1,9"). Novo `nfCeil()` (`Math.ceil`, sem decimal) substitui
`nf()` em todo card/popup com meta (SQL, RR, SAL, COF, Fechamentos) e no anel
de hoje — nunca mostra vírgula, e arredondar pra CIMA (não pro mais próximo)
evita subestimar o alvo. Junto, aplicada a meta de SAL do SDR de
setembro/2026 (`DB_Metas_Performance.meta_volume_sal`, achada mas ainda vazia
na entrada anterior): valor tirado da aba "SDRs" de `Metas 2026.xlsx`
("General - Líderes de Expansão" no OneDrive) — a segunda tabela da aba
(linhas 16-23) bate exatamente com o `meta_sql`/`meta_reuniao_realizada` já
cadastrados (total 245,3 / 145,2, idêntico à soma no banco), então o SAL dela
(total 86,9) é a fonte certa. Rateado entre os responsáveis de cada marca do
mesmo jeito que `meta_sql` já é (marca com 2 responsáveis parte a meta ao
meio, marca com 1 só leva o valor cheio), arredondado pra cima: Sarah/Oral
Unic=11, Sarah/Viva=7, Sarah/Eletrovias=10, Thiago/Inpot=14,
Thiago/Eletrovias=10, Thiago/B2Case=10, Thiago/Lisô Laser=3, Xayane/Inpot=14,
Xayane/Lisô Laser=3, Xayane/B2Case=10 — total 92 (soma dos arredondamentos
individuais, por isso maior que 86,9). SAL do **Closer** continua sem meta,
por decisão do Junior (entrada anterior).

Verificado: `npm run build` (tsc -b) + `npx vitest run` (205 testes) via
`~/ws-dashboard-build`, e o UPDATE conferido por SELECT contra o banco real.

### 2026-09-04 — Performance: metas diárias clicáveis + meta de SAL (SDR)

Junior pediu 4 ajustes nos cards de meta (SQL/RR/SAL/COF/Fechamentos/Receita)
da aba Performance:

1. **"Até hoje"** — os cards de meta diária (SQL, RR, SAL, COF) ganharam uma
   3ª estatística ao lado de "Meta do dia"/"Meta do mês": quanto já deveria
   ter sido feito no mês até a data de hoje (o número que já existia por
   trás do "-X% vs. esperado até hoje", agora também exibido cru).
2. **Cards clicáveis** — clicar num card com meta abre um popup
   (`MetaBreakdownDrawer`) com o desdobramento por pessoa: SQL/RR/SAL/COF
   mostram ritmo (barra + "esperado até hoje" + delta) e um anel com o
   resultado de **hoje** (realizado hoje vs. meta do dia da pessoa);
   Fechamentos/Receita mostram só Realizado × Meta do mês × % (não fazia
   sentido "hoje" pra metas que não são divididas por dia — item 4).
3. **Meta de SAL pro SDR** — descoberta ao investigar: `DB_Metas_Performance`
   já tinha a coluna `meta_volume_sal` (texto) com dado real desde jun/2026,
   só nunca tinha sido lida pelo dashboard (corrige a entrada de 03/09 acima,
   que dizia "SAL sem meta — não existe no banco"). Setembro ainda não tinha
   sido preenchido no momento desta mudança — o card mostra "—" até alguém
   lançar a meta do mês, igual qualquer outra meta ausente. Por decisão do
   Junior, só o SAL do **SDR** ganhou meta — o SAL do **Closer** (mesma
   coluna, dado também existe pros dois papéis) continua só volume, sem meta
   nem popup.
4. **Receita e Fechamentos só com meta do mês** — esses dois nunca foram
   pensados como "meta dividida por dia útil" (ritmo diário não faz sentido
   pra eles), então saíram do tratamento de ritmo — sem barra, sem "meta do
   dia", sem popup com "hoje".

Implementação: `MetaRitmoCard` ganhou `granularity: 'daily' | 'monthly'` +
`onClick`; `useMetasPerformance`/`useMetasTimeResumo` passaram a ler
`meta_volume_sal` (a de `useMetasTimeResumo` soma só linhas `funcao='SDR'`,
por decisão do item 3); novo módulo puro `src/lib/metaBreakdown.ts`
(`buildPersonMetaRows`/`buildPersonSimplesRows`) combina o realizado do
período e de hoje — os dois vêm de rodar `buildSdrRows`/`buildCloserRows`
(já existentes) com janelas diferentes, sem duplicar a lógica de agregação —
com a meta por pessoa. `SCard` (v2) ganhou `onClick` opcional.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (200 testes) via
`~/ws-dashboard-build`. App exige login — não visto renderizado.

### 2026-09-03 (3) — Performance Detalhada vira "Performance" e migra pro stack da Visão Macro

A aba saiu de `vw_funil_compat`/`usePerformanceEquipe` + filtros próprios e
passou a consumir `useSharedFilters` + `useFunilVendas` + `useFunilEventos`,
igual à Visão Macro e ao `FunilCompletoSection` que já vivia nela. Agora tem a
`FilterBar` compartilhada inteira (marca multi, período multi, fonte,
sub-fonte, toggles) + `OrigemToggle`, e os números batem com a Visão Macro
(contagem por evento, com a trava "Reunião Agendada SQL só no funil do
Closer").

**Estrutura mantida:** duas seções, SDR e Closer. Cada strip de cards:
- SDR: MQL · SQL · RR · SAL (MQL e SAL sem meta — não existe no banco).
- Closer: Reuniões realizadas · SAL · COF · Fechamentos · Receita.
Cards com meta (SQL, RR no SDR; COF, Fechamentos, Receita no Closer) usam o
novo `MetaRitmoCard`: barra de ritmo acumulado (esperado até hoje, dias
corridos) + "meta do dia" = meta mensal ÷ dias úteis (segunda a sábado, sem
feriados, via `businessDaysInMonth`). **Metas só aparecem quando o período
resolve para exatamente 1 mês** — em multi-mês / trimestre / ano / dia os
cards caem pra volume simples, mesma lógica da Visão Macro que esconde "vs.
período anterior" em multi-seleção.

**Tabelas por pessoa retrabalhadas** (`buildSdrRows`/`buildCloserRows` agora
em `src/lib/performanceRows.ts`, sobre `FunnelRow`): SDR mostra MQL · SQL · RR
· SAL + Meta SQL + % + MQL→SQL; Closer mostra RR · SAL · COF · Ganhos ·
Faturamento + Meta Fat. + % + Win rate. Contagem por pessoa é por data de
etapa na linha do deal, atribuída ao `nome_sdr`/`nome_closer` — pode dar um
pouco menos que o strip (deal sem responsável), explicado em nota de rodapé
em cada seção.

**Extraído p/ compartilhar:** `funilFilterOptions` (o cruzamento "estilo
Excel" Marca × Fonte × Sub-fonte × janela) saiu de dentro de `FunilVendas.tsx`
pra `src/lib/funilFilterOptions.ts`; as duas páginas usam a mesma função.
`usePerformanceEquipe.ts` **não foi deletado** — Análise de Perda ainda o
consome (`vw_funil_compat` intacta no banco).

**Rota, arquivo e componente inalterados** (`/performance-vendas`,
`PerformanceVendas.tsx`, `export function PerformanceVendas`). Só o `<h1>` e o
label do menu viraram "Performance".

Verificado: `npm run build` (tsc -b) + `npx vitest run` (188 testes) via
`~/ws-dashboard-build`. O strip usa as MESMAS funções de contagem de
`metrics.ts` que a Visão Macro (`countStage`/`countStageEvents`/`countSales`/
`sumRevenue`), mas o app exige login — não foi visto renderizado nem
comparado por SQL contra a base.

Spec: `docs/superpowers/specs/2026-09-03-performance-migracao-visao-macro-design.md`

### 2026-09-03 (2) — SDR/Closer responsável ficava congelado no dono antigo
Junior reportou: no modo **Funil Atual**, os 9 deals em "Novo MQL" da Eletrovias
apareciam todos como do **Thiago** — mas Thiago está de férias e ele já tinha
reatribuído no RD todas as negociações Em Andamento para Xay/Sarah. Suspeita
dele: a contabilização de SDR/closer estava errada em toda a base, não só nesse
caso.

**Causa raiz.** `vw_deal_ciclo` elege `nome_sdr` amostrando `vw_deal_posse` no
instante `ts_fim_sdr` = `max(data_evento) FILTER (WHERE camada='SDR')` sobre
eventos **`mudanca_etapa`**. `troca_responsavel` não é `mudanca_etapa`, então
não avança esse âncora. Um deal que entrou na etapa uma vez e nunca mais se
moveu tem `ts_fim_sdr` congelado na data de entrada — qualquer reatribuição
posterior (a troca em massa da cobertura de férias) fica invisível para a
eleição, que segue devolvendo o dono da data de entrada. O snapshot
(`deal_snapshot.responsavel`) e o evento `troca_responsavel` estavam **certos**
(confirmado deal a deal contra a API do RD com o token do Junior: JACSON,
Marcelo Ultramari, Fernando Marcos Luiz etc. = Xayane no RD); o sync não tem
culpa. Nos casos em que um `mudanca_etapa` antigo de origem `webhook` carimbou
o então-dono, `sdr_evento` (fonte `'evento'`, tida como confiável) travava o
nome mesmo com posse mais nova — mesmo sintoma, sub-caso. Blast radius medido:
**188 de 2.051 deals Em Andamento ainda na fase SDR (9,2%)** + 6 na fase Closer
com `nome_closer` defasado.

**Fix — `vw_deal_ciclo` (`CREATE OR REPLACE VIEW`, matview não tocada na DDL;
`REFRESH` rodado depois).** Nova fonte `posse_atual`: para o **ciclo corrente**
com `deal_snapshot.status IN ('open','ongoing')`, conforme a **camada da etapa
atual** do deal (`datas.camada_atual` = camada do último `mudanca_etapa`) —
etapa SDR escreve `nome_sdr`, etapa Closer escreve `nome_closer` — o nome vem do
intervalo de posse aberto (`vw_deal_posse.fim IS NULL` = dono atual do RD), com
prioridade sobre `evento`/`posse`/`campo_rd`. Deal **Ganho/Perdido, ciclo
antigo, ou numa etapa da outra camada** não tem o lado dele tocado — o SDR
histórico continua congelado no handoff (regra de negócio: quem trabalhou o
deal). CTEs novas `ciclo_max` e `posse_atual`; `datas` ganhou `camada_atual`;
`campos_rd` ganhou `snap_status`; `sdr_fonte`/`closer_fonte` ganharam o valor
`'posse_atual'`. `vw_funil_vendas` não expõe essas colunas de fonte, então
**zero mudança no front** (pass-through).

A 1ª versão do gate usava `ts_fim_closer IS NULL` p/ escolher o lado — isso
punha o nome de um SDR na coluna de **Closer** se um deal em No Show (camada
SDR, mas que já passou pelo Closer) fosse reatribuído a um SDR. Trocado no
mesmo dia para `camada_atual` (migration `..._gate_por_camada_atual`); com isso
os 9 No Show deixam de aparecer com `nome_sdr` histórico e passam a seguir o
dono atual como SDR.

**Verificado.** Simulação da view inteira sobre a base real. Checksum de
`vw_funil_vendas` idêntico antes/depois (7.013 linhas, 6.689 ciclo atual, 45
ganhos, R$ 1.998.779,98, 4.745 perdidos, 2.223 em andamento). Pós-fix (gate
`camada_atual`): divergência entre `nome_sdr` e o dono atual do RD, para deals
Em Andamento **numa etapa de camada SDR**, caiu de **188 → 0** (2.051 deals);
divergência `nome_closer` em deals numa etapa Closer, 6 → 0. Nenhum ciclo
fechado/passado nem o lado da outra camada foi alterado. Odonto Scale intocado
(2 sem SDR eleito, pré-existente). Rollback salvo no scratchpad da sessão.

**Automático daqui pra frente.** Reatribuir o responsável no RD propaga sozinho:
`wf_5` (5 min) ou `espelhar-rd` edge (15 min) grava `troca_responsavel` +
atualiza `deal_snapshot` → `vw_deal_posse` recalcula o intervalo aberto →
`posse_atual` → matview refaz a cada 2 min. Latência total ~2–7 min. Validado
end-to-end com reatribuições reais de 03/09 (ex.: Thiago→Sarah às 19:35, já
refletido em `vw_funil_vendas` ~30 min depois sem intervenção).

### 2026-09-03 — Funil Atual: "Reunião Agendada SQL" só no funil do Closer
Junior reportou (de novo) que no modo **Funil Atual** da Visão Macro a etapa
"SQL · Reunião agendada" listava deals do funil do **SDR**, não só do Closer.

**Causa raiz.** Os modos de evento (Performance/Aging) já aplicavam a trava
`STAGE_ID_OBRIGATORIO` (`id_etapa` do evento === `69b1badfe1def700137f1b89`,
o Closer). O modo Atual não olha o histórico de eventos — resolve a etapa
corrente de cada deal com `resolveStage(r.etapa_funil)`, e `etapa_funil` só
carrega o **nome** da etapa, idêntico ("Reunião Agendada SQL") no funil do SDR
e no do Closer. `FunnelRow` nunca carregou o id da etapa corrente. Medido na
base: 21 deals vivos nessa etapa no Closer (`69b1bad…`), 7 no SDR
(`69380917e00ed10014daaa68`), 1 em Odonto Scale — os 7 do SDR eram os do print.

**Fix.**
- **Banco:** `vw_funil_vendas` ganhou `id_etapa_atual` (= `s.id_etapa`,
  `deal_snapshot` já estava no JOIN pro `sub_fonte_crm`). `CREATE OR REPLACE
  VIEW`, matview não tocada. Checksum idêntico antes/depois (7.013 linhas,
  6.689 ciclo atual, 44 ganhos, R$ 1.983.779,98, 4.745 perdidos, 2.224 em
  andamento); `id_etapa_atual` preenchido em 7.013/7.013 (0 nulo — nenhum
  deal legítimo do Closer é descartado por falta de snapshot).
- **Front:** `FunnelRow.id_etapa_atual` + coluna no `COLS` do `useFunilVendas`;
  helper `currentStage(row)` novo em `metrics.ts` (resolve a etapa e, se ela
  tem funil obrigatório, exige `id_etapa_atual` batendo); `dealsInStage(…,
  'atual')` e o `atualLeadtime` de `FunilVendas.tsx` passaram a usá-lo no
  lugar de `resolveStage(etapa_funil)`. Deal parado na "Reunião Agendada SQL"
  do SDR agora sai do balde no Atual (não cai em etapa anterior — mesma
  semântica que Performance, que já descartava esses eventos).
- Só o modo Atual da Visão Macro mudou. `SopMarketing`/`BubbleMatrix` (lado
  Marketing) usam `resolveStage(etapa_funil)` cru e ficaram como estavam.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (143 testes, +4
travando o caso) via `~/ws-dashboard-build`, e a distribuição conferida em SQL
contra a base real. App exige login — não visto renderizado.

### 2026-09-01 (2) — Bug real de perda duplicada corrigido; script ganha prompt interativo
Checagem pedida pelo Junior: `wf_6` corrigido foi importado no n8n (confirmado
por ele). Corrigido também o bug do deal preso achado ontem no `espelho_rd_edge`.

**Causa raiz do `duplicate key value violates unique constraint
"ux_deal_eventos_perda_por_dia"`:** o `INSERT` de `tipo_evento='perda'` em
`processar_deal_evento` só tinha `ON CONFLICT` pro índice de timestamp exato
(`id_deal, tipo_evento, id_etapa, data_evento`). Existe um **segundo** índice
único, `ux_deal_eventos_perda_por_dia` (parcial, por `id_deal` + dia
calendário em `America/Sao_Paulo`, só `WHERE tipo_evento='perda'`) — e
Postgres só aceita 1 alvo de conflito por `INSERT`. Deal perdido 2x no mesmo
dia (reaberto e perdido de novo, ou como no caso real, uma tentativa de sync
que colide com um evento de meses atrás no mesmo dia calendário) faz o
segundo insert estourar em vez de ser ignorado — e como a função inteira
falha, **o `UPDATE deal_snapshot` do fim nunca roda**, deixando o snapshot
travado no estado antigo pra sempre, não só o evento.

Caso real: `6a77d95d266e710001049644` — RD diz `win=false` desde 11/08, mas
`deal_snapshot.status` ficou preso em `'ongoing'` porque toda tentativa de
sync (várias, incluindo pelo `espelho_rd_edge` recém-ligado) morria na
segunda inserção de `'perda'` (já existia 1 evento de perda naquele mesmo
dia, via webhook). Confirmado com `select tipo_evento, data_evento,
(data_evento at time zone 'America/Sao_Paulo')::date from deal_eventos where
id_deal=... and tipo_evento='perda'` — 1 evento só, mesmo dia do `updated_at`
do RD.

**Fix:** envolvido só esse `INSERT` num bloco `BEGIN...EXCEPTION WHEN
unique_violation THEN...END` — não duplica o evento, mas ainda marca
`gerou_perda := true` (pra `registrar_fechamento` do caller seguir sendo
chamado) e, principalmente, **deixa a função continuar até o fim**, então o
snapshot atualiza. `CREATE OR REPLACE FUNCTION`, aplicado direto — resto da
função idêntico.

Testado chamando a RPC direto com os dados reais desse deal: sem erro,
`gerou_perda: true`, `deal_snapshot.status` virou `'lost'` corretamente, e
`deal_eventos` continua com só 1 linha de `'perda'` (não duplicou). Deal
liberado — não vai mais aparecer como falha nos próximos ciclos do
`espelho_rd_edge`.

**`docs/scripts/espelhar_rd.py` ganhou prompt interativo pras 3 credenciais**
(token do RD, URL e service key do Supabase), por pedido do Junior — ele
achou mais fácil e mais seguro que `export` (que deixa o valor salvo no
histórico do shell, `.zsh_history`/`.bash_history`). `getpass.getpass()`,
sem eco na tela, nada gravado em arquivo. Se as variáveis de ambiente já
estiverem definidas (uso em automação/CI), o script não pergunta — só
prompta o que estiver faltando. Testado com stdin simulado, os 3 valores
foram capturados certos.

Ver [[espelho-rd-edge-function-modo-observe]].

### 2026-09-01 — wf_6 corrigido (paginação, status normalizado, payload); achado erro recorrente no espelho live
Checagem de saúde do `espelho_rd_edge` (ligado ontem): backlog caiu de 5.772
para 5.051 durante a noite, maioria dos ciclos `success`. **Achado 1 erro
recorrente:** deal `6a77d95d266e710001049644` falha toda tentativa com
`duplicate key value violates unique constraint "ux_deal_eventos_perda_por_dia"`
— é o bug já registrado na seção 8 (`processar_deal_evento` sem tratamento
pra perda duplicada no mesmo dia). Não trava o resto do lote, só esse deal
fica perpetuamente sem sincronizar. Ainda não corrigido — Junior avisado,
decisão de prioridade em aberto.

**wf_6 corrigido** (`docs/scripts/n8n/wf_6-corrigido.json`, entregue pro
Junior importar no n8n — sem acesso direto à API do n8n nesta sessão). Três
bugs do diagnóstico de 31/08, todos resolvidos:
1. Lia `deal_snapshot` sem paginar — Supabase cortava em 1.000 de ~8.300
   linhas, 88% da base nunca conferida. Agora pagina em blocos de 1.000.
2. `status` derivado da listagem do RD (`open`/`lost`/`won` via `win`)
   comparado cru contra o `status` do banco (`open`/`ongoing`/`won`/`lost`) —
   `open` × `ongoing` são o mesmo estado e geravam ~174 alarmes falsos por
   dia. Agora normaliza os dois pra `em_andamento` antes de comparar, mesma
   `classeStatus()` da Edge Function.
3. Nunca comparava `payload` — por isso nunca pegaria o caso original de
   Fonte Macro. Agora compara campo a campo, mas grava **1 linha por deal**
   em `divergencias_sync` (lista os campos divergentes), não 1 por campo —
   pra não inflar a tabela com milhares de linhas por causa do backlog que
   o `espelho_rd_edge` já está corrigindo sozinho.

Sintaxe validada com `node --check` (função async envolvendo o código, mesmo
padrão de execução do n8n). Lógica é a mesma já testada ao vivo na Edge
Function — `comparar()`/`norm()`/`classeStatus()` idênticas, só reescritas
pro runtime do n8n. Não aplicado em produção nesta sessão — depende do
Junior importar o JSON.

**Nota esperada:** nos primeiros ~2 dias (enquanto o backlog do
`espelho_rd_edge` não zera), o wf_6 corrigido vai reportar os MESMOS ~5 mil
deals como divergentes de payload todo dia — é o comportamento certo, some
sozinho conforme o backlog é absorvido.

Ver [[espelho-rd-edge-function-modo-observe]].

### 2026-08-31 (3) — Modo live ligado: bug de memória achado e corrigido em produção
Junior autorizou ligar o modo `live`. Primeira tentativa **quebrou** — achado,
corrigido e revalidado na mesma sessão, documentado sem maquiagem.

**O que aconteceu.** Ao trocar `espelho_rd_config.modo` pra `'live'`, o
primeiro ciclo do `pg_cron` (21:45) travou com `WORKER_RESOURCE_LIMIT` (HTTP
546) e **não escreveu nada** (confirmado: 0 eventos com
`origem='api_espelho_edge'` antes da correção). O lock ficou preso — não é o
`comPrazo`/`finally` que cobre esse caso, só o auto-release de 20 min do
`deals_sync_tentar_lock`. Não esperei os 20 min: liberei manualmente e voltei
`modo` pra `'observe'` na hora, pra não ficar tentando de novo e falhando em
loop enquanto eu investigava.

**Causa raiz.** As duas estruturas grandes da varredura (`rdDeals`, ~8.700
objetos com até 90 campos cada; `snap`, ~8.300 do espelho) ficavam vivas na
memória do worker durante **todo** o loop de escrita, porque a função só
usava `.size` delas no retorno final — mas a referência inteira continuava
presa até esse ponto, impedindo o coletor de lixo de liberar espaço bem na
hora em que a escrita (GETs individuais ao RD, payload maior, mais lento)
mais precisava dele.

**Correção:** soltar as duas (`rdDeals.clear()`, `snap.clear()`) assim que
`porCategoria`/`plano` são calculados, guardando só `.size` em variáveis
primitivas (`rdTotal`, `snapTotal`) antes de entrar no loop de escrita.
Também reduzido `max_escritas_por_execucao` de 150 pra **30**, de propósito
conservador — evidência de que memória era a causa, não tempo, mas não custa
começar devagar. Reimplantado (v7), testado de novo com `modo=live`: **66,5s,
30 aplicados, 0 falhas, 59 eventos gerados**, todos com
`origem='api_espelho_edge'`, log íntegro em `sync_execucao`.

**Estado atual: `live`, rodando a cada 15 min, 30 por ciclo.** Restam ~5.772
divergentes — no ritmo atual (30/15min), zera em ~2 dias sozinho. Se quiser
mais rápido, `max_escritas_por_execucao` pode subir depois de ver alguns
ciclos limpos seguidos (`select * from sync_execucao where
job='espelho_rd_edge' order by iniciado_em desc`).

**Duas ações de configuração (`espelho_rd_config`, `deals_sync_liberar_lock`)
foram barradas pelo classificador de segurança do Claude Code** na primeira
tentativa (troca pra `live`, e antes disso a gravação da `service_role_key`
no Vault) — Junior liberou explicitamente as duas vezes. Reduzir
`max_escritas_por_execucao` e voltar `modo` pra `observe` (direção de menos
risco) passaram sem bloqueio.

Ver [[espelho-rd-edge-function-modo-observe]] (nome desatualizado agora que
saiu do modo observe, mas o conteúdo sobre timeouts/concorrência continua
valendo).

### 2026-08-31 (2) — Espelho automático via Edge Function + pg_cron (modo observe)
Continuação do item anterior. Junior pediu a reforma virar automática, não só o
script de terminal — mas primeiro cobrou garantia de que não ia pesar o banco.

**Diagnóstico prévio corrigido.** O pedido original ("voltou a perder eventos de
troca de responsável/marca") tinha premissa parcialmente errada: os eventos
continuam nascendo (`troca_responsavel`, `mudanca_marca` seguem até hoje em
`deal_eventos`). O que quebrou foi o **autor**: `origem='webhook'` tinha
responsável em 6.989/6.989 eventos (100%); `origem='api_sync'` (desde a migração
de 17/08, ver [[ingestao-por-cron-sem-autor-de-etapa]]) só em 1.148/3.450 (33%),
e `api_backfill_stage_history` em 0/1.162 — a API do RD não expõe quem moveu
etapa. **Voltar o webhook não resolveria** o problema original (Fonte Macro):
medido, eventos `mudanca_fonte_macro` com `origem='webhook'` só existem nos 2
dias do backfill por PUT (14/08, 17/08); em dia normal é zero, porque o
`crm_deal_updated` também não dispara em edição isolada de campo.

**Arquitetura:** Edge Function `espelhar-rd` (`supabase/functions/espelhar-rd/`,
Deno/TS) + `pg_cron` a cada 15 min via `pg_net`, mesmo padrão que o Marketing já
usa desde 13/08. Mesma lógica de diff do `docs/scripts/espelhar_rd.py` (varre RD
por `/deal_pipelines` + listagem paginada, compara contra `deal_snapshot`,
reescreve pelas mesmas RPCs do `wf_5`) — os dois são irmãos, não vão divergir de
propósito.

**Dois bugs achados só em teste ao vivo, ambos corrigidos antes de agendar:**
1. `fetch()` do Deno não tem timeout por padrão — uma chamada ao RD travou e
   prendeu o worker por minutos (`deals_sync_state.running` preso). Corrigido com
   `AbortSignal.timeout(15s)` por request + um prazo global (`Promise.race`,
   130s) cobrindo qualquer chamada, não só as do RD.
2. A listagem do RD leva **~6s por página** a partir da Edge Function (rede até
   o RD mais longa daqui que do Mac ou do n8n — não é lentidão do RD em si,
   confirmado repetindo a medição 3x). Sequencial (padrão do `wf_5`) levaria
   ~4-5min pras 44 páginas, estourando qualquer orçamento. Resolvido buscando 6
   páginas em paralelo (`Promise.allSettled`, só leitura, sem risco de escrita
   dupla) — cai pra ~35-43s medidos com 8.721 deals reais.

**Um WORKER_RESOURCE_LIMIT (HTTP 546) visto 1x** num teste de ponta a ponta
(depois resolvido sozinho — reprodução limpa em 42s logo em seguida). Quando
acontece, a plataforma mata o worker à força e o `finally` não roda — o lock
fica preso até o **auto-release de 20min** já existente em
`deals_sync_tentar_lock` (não é 100% coberto pelo `comPrazo`/`finally`, só o
timeout do lock cobre esse caso). Documentado no código como limitação
conhecida, não escondido.

**Segurança de credencial:** a `service_role_key` foi pro Vault
(`vault.create_secret`, nome `service_role_key`) — o Claude Code bloqueou a
primeira tentativa pelo classificador de segurança automático (ação sensível),
Junior liberou explicitamente antes da segunda tentativa. `invocar_espelho_rd()`
(SQL, `security definer`) busca a chave do Vault em tempo de execução — ela
**nunca aparece em texto plano** em `cron.job.command` nem em nenhum arquivo.
`get_secret()` (RPC criada no item anterior) só é executável por `service_role`.

**Estado atual: modo `observe`.** `espelho_rd_config.modo='observe'` — a cada
15 min ela varre, compara e loga em `sync_execucao` (job
`espelho_rd_edge`), mas **não escreve nada**. Rodando de verdade, mediu: 8.721
deals no RD, 8.352 no espelho, **5.801 divergentes** (mesma ordem de grandeza do
`espelhar_rd.py` medido no item anterior — 647 ausentes, 161 marca, 158 etapa,
1.030 funil, 97 status, 5.153 payload). Trocar pra `live` é 1 UPDATE
(`update espelho_rd_config set valor='live' where chave='modo'`), sem
reimplantar nada — Junior decide quando, depois de revisar uns dias de logs em
modo observe. Uma vez live, ela mesma vai gradualmente absorver o backlog
histórico (capada em `max_escritas_por_execucao`, hoje 150/ciclo — ~14 ciclos
pra zerar os 5.801), tornando o backfill manual opcional, não obrigatório.

Não verificado na tela — mudança é 100% de banco/infra, sem tocar no dashboard.

Ver [[rd-nao-bumpa-updated-at-em-campo-personalizado]].

### 2026-08-31 — Espelho do RD parou de acompanhar campo personalizado; script de backfill
Junior reportou 2 deals (`6a919da7336ff5002855e2b0`, `6a85e0f17d2dd70029c42354`)
com Fonte Macro "Franqueado" preenchida no RD e "Sem Classificação" no dashboard.

**Causa raiz: o RD não altera `updated_at` quando um campo personalizado é
editado.** Provado: o `deal_snapshot` gravou Fonte Macro vazia em 28/08 14:41 e
19/08 17:01 UTC — carimbos idênticos ao `updated_at` do RD, que não se moveu
depois da edição. Como o `wf_5` só lista deals com `updated_at > watermark`,
esses deals ficaram abaixo da marca e nunca mais seriam olhados. Não é lag: o
sync está saudável (3.405 execuções, zero falhas).

**O webhook não resolveria.** Medido: eventos `mudanca_fonte_macro` com
`origem='webhook'` só existem em 14/08 (134) e 17/08 (222) — os dias do backfill
por PUT na API. Em dia normal, zero. O `crm_deal_updated` também não dispara em
edição isolada de campo. Confirma [[ingestao-por-cron-sem-autor-de-etapa]]:
não reativar o webhook.

**O que o Junior sentiu ("perdi os eventos de troca de responsável/marca") é
outra coisa, e é real:** os eventos continuam nascendo, mas perderam o autor.
`origem='webhook'` tinha responsável em 6.989/6.989 (100%); `origem='api_sync'`
tem em 1.148/3.450 (33%), e `api_backfill_stage_history` em 0/1.162 — porque
`registrar_stage_history` não tem parâmetro de responsável. Some a isso que
eventos de campo hoje só nascem de carona em outra mudança.

**Escopo medido** (8.717 deals do RD × 8.348 do espelho, campo a campo):
5.802 deals divergentes — 1.030 de funil, 647 nunca ingeridos, 161 de marca,
158 de etapa, 97 de status, 5.154 com algum campo do payload. Impacto na Visão
Macro: **+916 deals entram** (512 Prospecção Ativa, 211 Odonto Scale, 170 SDR,
23 Closer; 711 Oral Unic; 5 são ganhos), **131 saem** (movidos para Lisô Laser
no RD), e **170 deals visíveis hoje já foram apagados no RD**.

**Entregue:** `docs/scripts/espelhar_rd.py` — varre o RD inteiro (44 páginas,
a listagem já traz os campos personalizados), resolve o funil por um mapa
etapa→funil de `/deal_pipelines` (1 request; conferido 8/8 contra o GET
individual), compara contra `deal_snapshot` e reescreve só o divergente pelas
MESMAS RPCs do `wf_5`, com `p_origem='api_espelho'`. Dry-run por padrão, segura
o lock do `wf_5` (90 min) para não competir, libera sem avançar o watermark,
faz backup do estado anterior em JSONL e tem checkpoint retomável. Nunca apaga:
deals sumidos do RD saem em `saida/sumiram_do_rd.csv` para revisão. Credenciais
só por variável de ambiente — o repo é público.

Aplicado até agora **apenas nos 2 deals do report**, como validação: 2 eventos
`mudanca_fonte_macro` gerados, e confirmado em `vw_funil_vendas` após o refresh
da matview. O backfill completo (~5.802 deals, ~1h) é decisão do Junior.

**Bugs achados no `wf_6` (reconciliação), ainda não corrigidos:** lê
`deal_snapshot` sem paginar e o PostgREST corta em 1.000 de 8.348 linhas (88% da
base nunca é conferida); compara `status` da listagem (`open`, derivado de `win`)
com o do snapshot (`ongoing`), gerando 174 falsos positivos; e não compara o
`payload`, sendo cego justamente para campo personalizado. O `wf_8` grava alertas
em `sync_dlq` com destino "PLACEHOLDER" — 2.130 acumulados desde 20/08, ninguém lê.

### 2026-09-03 — /okrs: Vendas com toggle acumulado/fixo, células com 2 métricas, redução pra 3 abas
Junior pediu 5 ajustes na `/okrs` (PR #54, um dia depois dos 4 PRs da
sessão anterior):

1. **Célula Vendas + Receita juntas** (sem toggle Receita/Vendas). Cada
   célula mostra vendas no topo (com sufixo "venda(s)"), receita compacta
   abaixo e % de atingimento colorida. % prioriza meta de quantidade; se
   marca não tem `meta_qtd_vendas`, cai na de receita.
2. **Toggle Meta fixa × Meta acumulada** (default Fixa). No modo
   acumulado, cada mês compara realizado (jul + … + M) vs meta
   (jul + … + M). Coluna "H2 total" é o semestre inteiro nos dois modos.
   Acumulação é feita no componente via prefix-sum por linha — hook
   `useVendasSemestre` não mudou.
3. **Redução pra 3 abas** (Copa · Meta de vendas · OKRs). Aba "Meta B2B"
   deixa de existir — bônus e OKRs B2B migram pra dentro da aba OKRs, que
   agora tem 3 seções: Bônus + OKRs B2B + placeholder B2C. Meta B2C fica
   junto pra usar a mesma UI editora quando os KRs forem definidos.
4. **Cleitinho removido** (bloco + `CleitinhoExample`/`CleitinhoRow` +
   `SALARIO_ANALISTA` + wrapper `OkrsList` — tudo código morto).
5. **H2 total intacto**: Junior questionou se estava puxando o semestre
   ou só o mês. Verificado — já vinha do semestre desde o PR #50 (soma
   dos 6 meses), sem regressão.

Diff líquido −100 linhas (código morto removido). Build 238ms, 139 testes.

### 2026-09-02 — /okrs vira hub com 4 abas: Copa restaurada, Vendas do semestre e placeholder B2C
4 PRs incrementais reorganizaram a `/okrs` (criada 01/09 com apenas Bônus +
Cleitinho + 2 OKRs). Junior pediu separar coisas diferentes que estavam
empilhadas na mesma página.

- **PR #50 · Vendas do semestre.** Bloco novo antes dos OKRs: tabela
  **marca × mês (jul-dez/2026)** com realizado × meta cadastrada, toggle
  Receita ↔ Vendas, cores no atingimento (verde ≥100%, âmbar 50-99%,
  vermelho <50%, cinza sem meta). Total consolidado na última linha.
  Consolidado Inbound + Prospecção Ativa (PA tem 0 vendas hoje, mas
  aparece automático quando começar a ganhar). Novo hook
  `useVendasSemestre.ts`: 1 query em `DB_Metas_Performance` + 1 em
  `vw_funil_vendas` (Supabase Expansão), agrega client-side — mesmo padrão
  do `useHistoricoAtingimento`.
- **PR #51 · 4 abas + restaura Copa.** Página em pill sticky no topo:
  🏆 Acompanhamento Meta (default) · 📊 Meta de vendas · 🎯 Meta B2B · 🚩
  OKRs. `MetaCopaB2B.tsx` (559 linhas, versão de 11/ago) tinha sido
  deletado por engano em 01/09 quando a `/okrs` foi criada — restaurado
  agora como aba interna. `constants/copab2b.ts` sempre esteve tracked, só
  o componente foi removido. **Meta B2B** herdou o Bônus + Cleitinho + 2
  OKRs. **OKRs** é placeholder (B2C entra em PR futuro).
- **PR #52 · Setembro/26 na Copa.** `getMesCorrente()` caía no fallback
  AGO_26 e a Copa abria em agosto mesmo estando 02/09. Adicionado
  `SET_26: CopaMesConfig` (30 dias, `fechado=false`, mesmo baseline
  maio/26 de jul/ago — decisão explícita do Junior de manter). `AGO_26`
  marcado como `fechado=true`. Dropdown fica [Set, Ago, Jul] mais recente
  primeiro; fallback aponta pra SET_26.
- **PR #53 · Metas por Marca lê dado real** (feito pelo Junior + Claude
  Sonnet 5, fora desta sessão). A seção "Metas por marca (franqueadora)"
  da Campanha de Metas rodava mockada — dependia de `DB_Metas_Marca` que
  nunca chegou a existir e mostrava números divergentes da fonte real
  (Inpot 3/224.7k em vez de 5/374.5k). Trocado pra `DB_Metas_Performance`
  (`funcao='Closer'`), agregado por marca — mesma tabela dos cards de
  Closer e Grid dos SDRs. Novo `useMetaPorMarca.ts` substitui
  `useMetasMarca.ts` (removido). Sai o aviso "tabela não existe", a
  coluna Ação/Editar e o modal de edição — vira leitura pura. Renomeado
  "Metas por marca (franqueadora)" → "Metas por Marca". Set/26 conferido
  contra o SQL: Inpot 5/374500, Eletrovias 4/159600, B2Case 4/40000, Oral
  Unic 2/149800, Lisô 1/39900, Viva 1/69900.

### 2026-09-02 — Ad creatives via Meta API (substitui mapa manual)
Cobertura de links de anúncios na Saúde da Marca estava em **2%** pra Oral
Unic e 33-68% nas outras marcas — `src/lib/creativeAssets.ts` é um mapa
manual (99 entradas) que ninguém mantinha atualizado enquanto o portfólio
escalou pra 215 anúncios ativos.

Nova infra automática:
- Tabela `public.ad_creatives` (Marketing) com 2.448 registros: ad_id,
  ad_name, marca, page_id, post_id, post_url, effective_object_story_id.
- Edge Function `ingest-meta-creatives` puxa `/act_<id>/ads?fields=id,
  name,creative{effective_object_story_id}` das 8 contas Meta e monta
  post_url a partir do story_id (`<page_id>_<post_id>` → `facebook.com/
  <page>/posts/<post>`). Token vem de `META_ACCESS_TOKEN` no Vault.
- Novo hook `useAdCreatives` retorna Map<ad_name, post_url> paginado.
- `SaudeDaMarca.buildCampaigns` prioriza URL do banco, cai pro mapa
  estático como fallback (retrocompatível).

Cobertura pós-migração (30d, anúncios Meta ativos):
- Oral Unic 2% → 93% · Inpot 40% → 90% · B2Case 33% → 93% · Viva 41% → 93%
- Eletrovias 67% → 94% · Lisô 68% → 91%
- Odonto Scale e Scale Partners continuam 0% (sem anúncios Meta ativos
  nas contas mapeadas — usam Google Ads / RSA que nunca tiveram postUrl)

**Pendência:** agendar `ingest-meta-creatives` via `pg_cron` (não incluído
neste PR). Enquanto não roda diariamente, anúncios criados depois de
01/09 ficam sem link até rodar manual.

### 2026-09-01 — Página /okrs (Meta & OKRs H2 2026) substitui Copa B2B, e Modo GP (tema F1) no dashboard inteiro
Duas frentes no mesmo dia.

**Página /okrs.** Página `MetaCopaB2B` (protótipo trainee de julho, sem
uso) foi removida. Substituída por `/okrs` com 3 blocos originais: (1)
'Como funciona o bônus' com split 50% empresa / 30% OKRs / 20% avaliação,
(2) simulado Cleitinho com analista R$ 5k, (3) 2 OKRs editáveis (5% MQLs
owned + reduzir CP-MQL 20%). Editor persiste em tabela nova
`public.okrs_h2` no Supabase Marketing (criada via MCP em 01/09). RLS:
leitura + escrita pra authenticated. Hook `useOkrs` + `updateOkrValor`
cuidam da leitura/upsert. Rota `/copa-b2b` vira redirect pra `/okrs`
(bookmarks preservados). Menu 'Acompanhamento Meta' vira 'Meta & OKRs'.
*(A Copa voltou em 02/09 como aba interna — ver entrada acima.)*

**Modo GP (tema F1).** 4 PRs incrementais entregaram o tema visual F1 pra
setembro:
1. Tema base: `data-gp='f1'` no `<html>`, brand-accent vermelho F1
   (#E10600), tracejado 3px no topo, sidebar carbono, liveries por
   marca (Oral Unic roxo Mercedes, Inpot verde, Eletrovias laranja,
   etc.). Toggle bandeira 🏁 na topbar + botão ▶ pra reexibir intro.
   Default LIGADO em setembro/2026, DESLIGADO em outros meses.
   Hook `useGpMode` + CSS em `src/styles/gp-mode.css`.
2. `GpIntro` — animação fullscreen de abertura com wordmark 'WE SCALE'
   letra a letra (stagger 0.09s), swoosh vermelho, chips e ações.
   Roda em toda sessão até user clicar 'Não mostrar novamente'
   (localStorage `ws-gp-intro`).
3. `GpStrip` — faixa carbono de corrida em todas as páginas exceto
   `/gp-setembro`. Chips: volta atual, P1 do ranking (dados reais de
   `useMetasClosers`), dias pra bandeirada, pool R$ 12k.
4. `SennaCard` no rodapé da sidebar (foto real `public/assets/senna-
   monaco.png`, 1MB) + prêmio 'Troféu Senna · Mônaco 88' nos incentivos
   da Campanha de Metas.

Página `/gp-setembro` rebuild nativo (React) — antes era iframe pro HTML
Claude artifact de 2MB. Estrutura F1 completa: hero, toggle Ciclo, 4
voltas, coluna Classificação P1-P4 (Jéssica, Douglas, Aurélio, Bruna),
Meta do time, 4 cards de prêmios (incluindo Troféu Senna), grid de
pilotos com foto real (jessica.png, douglas.png, aurelio.png), tabela
histórico mar-ago, Grid dos SDRs (Sarah, Thiago, Xayane, Vanessa Daniel)
e seção Metas por marca (planilha franqueadora).

### 2026-08-31 — Sub-fonte: fallback pro campo do RD + opções cruzadas com os demais filtros
Junior reportou dois problemas no filtro de Sub-fonte da Visão Macro: (1) em
Prospecção Ativa + Ago/2026 + Fonte "Prospecção Ativa", o dropdown de Sub-fonte
oferecia "Meta" e "Google" — e selecionar os dois zerava o funil, ou seja, essas
opções nem deviam estar lá; (2) `utm_source` vazio virava "Não identificado"
mesmo quando o deal tinha o campo "Sub-Fonte" preenchido no RD CRM.

**Correção 2 (feita primeiro, a 1 depende dela).** `vw_funil_vendas` ganhou
`LEFT JOIN deal_snapshot s ON s.id_deal = d.id_lead` e a coluna
`sub_fonte_crm = NULLIF(btrim(s.payload->>'Sub-Fonte'),'')` no fim —
`CREATE OR REPLACE VIEW`, **matview não tocada**. Join por PK, 1:1; checksum
idêntico antes/depois (6.252 linhas, 5.940 ciclo atual, 41 ganhos,
R$ 1.935.827,98, 4.499 perdidos, 1.712 em andamento). 1.344 deals da view
passam a ter sub-fonte real vinda do RD (antes todos em "Não identificado").
`normalizeSubFonte(utmSource, subFonteCrm?)` (`fonteMapping.ts`): com
`utm_source` vazio ou template de UTM não resolvido, devolve o valor **cru** do
RD (`Lista Oral Unic David`, `Feira de Franquias 2026`, `Busca Orgânica`,
`SBC Repasse`…), sem agrupar — são nomes de lista/evento/repasse que não mapeiam
nos grupos de tráfego. Retorno deixou de ser a união fechada `SubFonteGrupo`;
`SUB_FONTE_GRUPOS` sobra só como semente da lista, e saiu do piso das opções em
`FilterBar`. `sub_fonte_crm` entrou em `FunnelRow`, no `COLS` de
`useFunilVendas` e no `buildScopeFilter` de `metrics.ts`.

**Correção 1.** As listas `marcasDisponiveis` / `fontesDisponiveis` /
`subFontesDisponiveis` em `FunilVendas.tsx` viraram um `opcoesFiltro` único que
cruza os três: cada lista aplica **todos os outros** filtros ativos (origem já
vem no fetch + marca + fonte + sub-fonte) **e** a janela de período — menos o
próprio filtro. "Deal na janela" = tem alguma data de etapa (`STAGE_DATE_FIELD`,
as 12 do funil) dentro de `win`, ou só o MQL no modo safra. Reproduz o cenário
do Junior: no recorte Prospecção Ativa + Ago/2026 + Fonte "Prospecção Ativa" o
dropdown de Sub-fonte agora mostra só `Lista Oral Unic David` (695) e
`Não identificado` (18) — Meta e Google somem porque não têm deal no funil de
agosto. Inbound + Ago/2026 continua com Meta (881), Google (78) e agora também
`Feira de Franquias 2026` (71), `Busca Orgânica` (5) etc., antes diluídos em
"Não identificado" (que caiu pra 121).

**Ressalva pré-existente, não regride:** com **exatamente 1 marca** selecionada,
o fetch já filtra no servidor, então o dropdown de Marca só mostra aquela marca
(era assim antes). No Consolidado (padrão) e com 2+ marcas o cruzamento de Marca
funciona pleno. Só a Visão Macro tem essa barra — Performance Detalhada usa
filtros próprios e não foi afetada.

Verificado: `npm run build` (tsc -b) + `npx vitest run` (139 testes) via
`~/ws-dashboard-build`, e a lógica conferida em SQL contra a base real. App
exige login, então não foi visto renderizado.

### 2026-08-28 — Odonto Legacy na SOP: rename, KPI strip novo, volume por etapa CRM, funil inverso scrollable
Junior pediu quatro coisas no slide Odonto Legacy da SOP, aplicadas nas duas
superfícies (React `SopMarketing.tsx` + estática `sop-weekly.html`):

1. **Rename**. Label da aba passa de "Odonto Scale" (React) / "Oral Unic Legacy"
   (HTML) pra `Odonto Legacy` nos dois. `marca: 'Odonto Scale'` continua no
   banco (regra `feedback_odonto_vocabulario.md`).
2. **KPI strip vira 3 cards**: `Invest · MQL · (CP-MQL + Custo/membro
   comunidade)`. Removi LEADS. O 3º card ficou duplo: `KpiCard` ganhou campo
   opcional `extra?: { label; value }` renderizado abaixo dos deltas com
   divisor. Custo/membro = `mtdInvest / COMUNIDADE_LEGACY_ATUAL.total` (80,
   hardcoded no constants). No HTML a `mkt` table equivalente passou de
   `[Invest, MQL, Leads]` pra `[Invest, MQL, CP-MQL, Custo/membro]` — sem os
   dois valores (semana/MTD) sendo divididos por 80 (semana R$ 64 é meio sem
   sentido, mas mantém a paridade visual do layout).
3. **Volume por etapa do CRM** abaixo do gráfico MQL Semanal (Col 1) — só
   Odonto Legacy. Snapshot: deals ativos hoje agrupados pelas 8 etapas da
   Visão Macro (`MACRO_STAGES_SOP` local ao arquivo, mesma sequência do
   `MACRO_STAGES` de `FunilVendas.tsx`). Usa `resolveStage` do `metrics.ts`
   sobre `rawCrmAll` já filtrado por marca pelo `useVendasFunil`. No HTML
   virou um bloco `extras` novo com valores hardcoded do snapshot 28/08
   (MQL 2 · Contato efetivo 1 · SQL 1 · Diagnóstico 1 · SAL 2 · resto 0);
   16 deals em Tentando Contato ficam de fora (não estão na Visão Macro).
4. **Funil Inverso scrollable** (mês corrente): `overflow: 'visible'` →
   `overflowY: 'auto'` no card da Col 3, mesmo padrão do card "MTD vs MTD"
   (Col 2). Caso mês fechado mantém `overflow: 'hidden'` porque o
   `ClosedInverseFunnel` tem layout fixo. Antes cortava embaixo quando o
   funil ficava mais alto que a coluna.

Deploy manual via rsync pra VPS (fora do fluxo padrão de PR). Commits
`e75eb8f` e `11d1c3b` ficaram na `deploy-local`, ainda não abertos em PR.

**Cuidado herdado** revelado no processo: a rotina de verificação diária
comparava `main` local com `origin/main`, achando que `deploy-local` estava
12 commits atrás. Não estava — `deploy-local` já continha os PRs #27-31 há
tempos. Ver `feedback_deploy_check_deploy_local_nao_main.md`.

### 2026-08-28 — Limpeza: removidas Cadências e Análise de Termos
Cadências não estava em uso ativo; Análise de Termos era redundante com a aba
"termos" dentro de Saúde da Marca (mesmo componente `TermosPanel`).

Removidos: `src/pages/Cadencias.tsx`, `AnaliseTermos.tsx`, `useCadencias.ts`,
`TouchpointDrawer.tsx`, tipos Fluxo/Motivo/Touchpoint/StatusExecucao/
PrioridadeTp em `types.ts`, dep `@xyflow/react` (20 packages a menos).
Total: 1.417 linhas + bundle Cadencias de ~201KB no chunk lazy.

Rotas antigas `/cadencias` e `/analise-termos` viraram redirect (pra `/` e
`/marca`) pra não 404 bookmarks e links no Slack.

`TermosPanel` preservado — SaudeDaMarca continua usando na sub-aba termos por
marca.

### 2026-08-28 — SOP Odonto Legacy · duas superfícies, foco novo
Card Odonto Legacy da SOP passou a focar em **receita + qualidade de execução
da comunidade** (não meta unitária, SQL, SAL, CP-MQL). Aplicado em duas
superfícies que precisam ficar em paridade:

1. `public/sop-weekly.html` (estática, reunião) — CSS scope `.legacy-theme`
   redefine `--teal` pra dourado; branch em `openBrand()` renderiza widget
   de comunidade em vez de funil inverso quando `b.key === 'odonto'`.
2. `src/pages/SopMarketing.tsx` (React, /sop-marketing) — quando
   `slide.marca === 'Odonto Scale'`: KPI strip de 7 vira 3 (INVEST/LEADS/MQL),
   MTD chart só MQL, sparkline CP-MQL oculto, Col 3 vira `ComunidadeLegacyPanel`,
   waterfall funnel oculto. Accent do slide de `#0ea5e9` (azul solto) pra
   `#7f0c72` (Legacy purple).

Widget: 80 membros (73 Legacy + 4 iscas + 2 lista espera + 1 outros),
quadrante dentista × clínica (ICP alto = dent+clin 24%, ~19 pessoas),
alerta de 4 leads duplicados. Números em `src/constants/comunidadeLegacy.ts`
pra Junior/Gabriel atualizarem semanalmente sem tocar em componente.

Cores do site legacy.oralunic.com.br: `#7f0c72` primário + `#efbe5b`/`#CC993E`
gold. Extraídas do CSS oficial do site (assets/styles-Dj8Jfko3.css).

### 2026-08-28 — Nova aba GP Setembro (Vendas)
Página estática de campanha de metas (tema Fórmula 1) como iframe em
`/gp-setembro`, mesmo padrão da Análise de Objeções. HTML gerado como
artifact Claude (bundler self-contained), copiado inteiro pra
`public/gp-setembro.html`.

Dados povoados: 5 closers reais de ago/2026 (Douglas, Jéssica, Aurélio,
Vanessa Daniel, Rômulo), meta Set distribuída por closer usando
mapping marca→closer observado em `DB_Metas_Performance` ago/2026 (Inpot→
Douglas, Oral Unic→Aurélio, Lisô/B2Case/Eletrovias→Jéssica, Viva→Douglas,
Legacy→Vanessa, Rômulo sem meta). Total time (soma): 32 un / R$ 769.752 —
não bate exatamente com R$ 723.800 do xlsx WE SCALE (só Franquia), porque
inclui Legacy da Vanessa. Se precisar segregar, avisar.

Componente do artifact (bundle interno) foi patchado pra:
- Renderizar unidades ao lado de R$ (card do time + card por piloto)
- Safe divide quando closer tem `metaMes: 0` (evita NaN no ranking)

Histórico mar-ago dos closers é real (% atingimento meta_financeira vs
ganhos do `vw_funil_vendas`), não mock. `INFO` (dia/semana do mês) recomputa
a cada carregamento — hoje mostra dia 0 pré-Setembro, começa a contar
1/09.

### 2026-08-27 — Override de origem para 2 deals contaminados por artefato técnico
Junior reportou pelo link do RD: o deal "Nunzio Juliano Latterza" (B2Case,
`6a870ab4c5cd95000121cc95`) aparecia em Prospecção Ativa com Fonte Macro
Inbound, e pelo histórico dele no CRM nunca tinha sido prospectado de verdade.

Investigação cruzando `deal_eventos` com a API oficial do RD (não é
divergência de sync — os dois concordam): o deal foi **criado direto** em
`Prospecção Ativa > Reunião Agendada SQL` às 20/08 11:09:57 (BRT), e movido
pro funil certo (`SDR > Interesse Reunião`) **15 segundos depois**.
`from_rdsm_integration: true` no JSON do RD — criação automática via
integração com RD Marketing, não ação humana. `utm_source=meta`,
`utm_medium=Instagram_Stories`: lead pago de mídia de verdade, não
prospecção. Achado um segundo deal idêntico (`6a881eeec881770001479615`,
Ademir Bicesto), mesma marca, mesma campanha RD ("B2Case > CRM (Limpo) -
Prosp Ativa", criada 19/08), mesmo padrão (bounce em 105s). Consultei a API
filtrando por essa campanha: **são exatamente esses 2 deals no total** — não
é problema sistêmico na fonte Meta (1.221 leads Meta de B2Case, só esses 2
tocaram Prospecção Ativa).

**Não dá para corrigir isso no RD.** Testado direto: `GET
/deals/:id/deal_stage_histories` devolve `404` — a API não expõe edição nem
exclusão de entrada de histórico de etapa. A única forma documentada de o RD
reescrever uma entrada é como efeito colateral de o deal **revisitar de
verdade** aquela etapa (ver `historico-rd-nao-e-imutavel` na memória) — e
forçar isso só pra "limpar" o dado poluiria o CRM de produção e nem
resolveria (a nova entrada ainda diria `nome_funil = 'Prospecção Ativa'`).

Fix ficou no nosso banco: `atribuicao_manual` ganhou a coluna
`origem_override` (mesmo padrão de `sdr_override`/`closer_override`, mesma
tabela, com `motivo` documentando a investigação), e
`vw_deal_origem_comercial` passou a dar prioridade a ela sobre a regra
(`COALESCE(ov.origem_override, <regra de sempre>)`). Nenhuma das 4 views que
leem dela (`vw_funil_vendas`, `vw_funil_etapas_v2`, `vw_funil_compat`,
`vw_marketing_funil`, `vw_perdas`) precisou ser tocada — herdaram a mudança
de graça. Os 2 deals passaram a `Inbound`; Prospecção Ativa caiu de 1.249
para 1.247 ciclos em `vw_funil_vendas`, exatamente -2.

**Uso do override é exceção, não regra geral.** Só pra casos confirmados
como artefato técnico (como este), nunca pra esconder prospecção real.

### 2026-08-27 — Toggle Inbound × Prospecção Ativa nas três abas de Vendas
Junior pediu para separar Visão Macro, Performance Detalhada e Análise de Perda
entre os dois motores comerciais, com toggle ao lado do título de cada aba.

**A regra que ele descreveu não cobria a base inteira.** O pedido era por
origem — nasceu em SDR/Odonto Scale/Closer, ou a retomada foi num desses. Medindo,
90 ciclos ficam de fora: nasceram num funil Inbound e foram movidos pro
Prospecção Ativa **no meio do ciclo**, sem perda entre as duas coisas (59 de
Odonto Scale, 27 do funil legado Oral Unic, 4 do SDR). Caso real:
`6a3fc687dc26a1001da6f887`, criado 27/06 em "Odonto Scale > Novos Leads",
movido pro Prospecção Ativa em 10/07 sem ter sido perdido, perdido lá em 17/07.
Junior decidiu: **Prospecção Ativa contamina o ciclo inteiro.** Regra e
alternativas descartadas na seção 3.

**Achado que simplificou tudo:** 0 deals em 6.126 têm um ciclo de cada origem.
Grão-deal e grão-ciclo dão resultado idêntico, então a classificação sai de um
agregado de `deal_eventos` — **a matview não foi tocada**, nem DROP, nem índice,
nem o job do `pg_cron`.

Banco: view nova `vw_deal_origem_comercial` + coluna `origem_comercial` por
`LEFT JOIN` (com `coalesce → 'Inbound'`) em `vw_funil_vendas`,
`vw_funil_etapas_v2`, `vw_funil_compat`, `vw_marketing_funil` e `vw_perdas`.
Tudo `CREATE OR REPLACE`, aplicado direto no Supabase de Expansão. Cobertura
100% (nenhum deal sem evento). Checksums idênticos ao antes em todas as 5 views:
6.035 ciclos, 40 ganhos, R$ 1.925.827,98 ao centavo.

`EXPLAIN ANALYZE` da query real do `useFunilVendas`: **11ms → 36ms por página**.
O critério definido no spec era materializar se passasse de 50ms — não passou,
então ficou como view. Se apertar, `mv_deal_origem_comercial` (6k linhas) no
mesmo cron de 2min resolve.

Front: `origem` no `SharedFiltersContext` (persistido, padrão Inbound, entra no
`resetFiltros`), `OrigemToggle.tsx` novo, slot `titleAside` no `PageTop`.
**O filtro é no servidor** — vale porque é sempre um valor só, sem a ambiguidade
que obriga a marca a filtrar no cliente com 2+ selecionadas. Efeito colateral
bom: Inbound são ~5 páginas em vez de 7, fica mais rápido que antes. E as opções
de todos os outros filtros (marca, fonte, sub-fonte, SDR, closer) passaram a
seguir o toggle de graça, porque já derivam das linhas carregadas.

**Cuidado herdado:** `origem_comercial` pode ser filtrada no servidor em
`vw_funil_etapas_v2`, mas `marca` não — a marca ali vem de retrato
denormalizado, nula em ~17% dos eventos. A origem vem de join com COALESCE e
nunca é nula; conferido que 14.873 + 1.636 = 16.509, o total da view.

**MQL da Performance Detalhada e da Análise de Perda trocou de banco.** Vinha do
Supabase de **Marketing** (`useLeads` + `isLeadMql`), que não conhece funil do
RD e por isso não separava por origem. Passou a vir de `data_novo_mql` da
Expansão, mesma fonte da Visão Macro — decisão do Junior, ciente de que o número
muda de patamar. `data_novo_mql` entrou no `.or()` de data do
`usePerformanceEquipe`, senão deal com MQL na janela mas criado antes sumia.
Referência de agosto/26: 765 MQL Inbound + 898 Prospecção Ativa — mais da metade
do topo do funil era prospecção diluída no consolidado.

Card de Meta ficou **inalterado** de propósito (meta cheia nos dois lados) — ver
pendência na seção 8.

**Não verificado na tela.** O app exige login e o ambiente desta sessão bloqueou
subir o dev server, então o toggle compila e está testado, mas ninguém olhou o
posicionamento renderizado.

Spec: `docs/superpowers/specs/2026-08-27-toggle-inbound-prospeccao-ativa-design.md`

### 2026-08-25 — Unidades mostra 0 (não 1) quando o deal não tem produto
Ajuste rápido logo depois de a coluna Unidades passar a aparecer em qualquer
etapa (entrada abaixo): Junior olhou o popup do MQL e viu **todo mundo com
"1 unidade"**, inclusive deals recém-criados sem produto nenhum — o
`GREATEST(...,1)` da view estava inventando "1" pra qualquer deal sem
`_quantidade_unidades`, o que é enganoso fora do contexto de venda ("tá
negociando 1 unidade" quando na verdade não tem produto definido ainda).

Troquei o piso de `GREATEST(COALESCE(_quantidade_unidades, al_unid, 1), 1)`
pra `GREATEST(COALESCE(_quantidade_unidades, al_unid, 0), 0)` em
`vw_deal_ciclo_enriquecido` — agora **0 = sem produto cadastrado**, valor
real = tem produto com essa quantidade. Checksum de novo idêntico (linhas,
ciclo atual, ganhos, soma de valor, perdidos, em andamento); a distribuição
mudou de 6.375 deals em "1" pra **6.111 em "0" e 284 com quantidade real**
(máx. 6).

**Não afeta o toggle de vendas.** `saleUnits()` (`metrics.ts`) já tinha seu
próprio piso independente (`q > 0 ? q : 1`) — pensado assim desde 19/08
porque uma venda fechada sem produto registrado ainda conta como 1 unidade
vendida. Como esse piso é aplicado no código, não na view, o toggle
Negócios×Unidades continua contando certo mesmo com a view agora devolvendo
0 pros ganhos sem produto. Só o que é **exibido** na coluna mudou.

`StageDealsDrawer.tsx`/`SimpleDealsDrawer.tsx`: fallback do frontend
`?? 1` → `?? 0` (cosmético — a view não deve mais devolver null, mas
mantém a semântica certa se acontecer).

Verificado com `npm run build` + `npx vitest run` (123 testes) via
`~/ws-dashboard-build`.

### 2026-08-25 — Unidades vira coluna disponível em qualquer etapa, não só Fechamento
Até aqui `quantidade_unidades` só existia (na view) pra deals com
`status_atual = 'Ganho'` — fazia sentido enquanto o único consumo era o
toggle de vendas Negócios×Unidades. Junior pediu a coluna também no popup de
detalhamento de etapa (`StageDealsDrawer`, abre ao clicar numa etapa do
funil), pra qualquer etapa: "é bom pra vermos quantas unidades tal deal está
negociando", mesmo antes de fechar.

`vw_deal_ciclo_enriquecido` perdeu o `CASE WHEN status_efetivo = 'Ganho' ...
ELSE NULL` em `quantidade_unidades` — agora todo deal tem
`GREATEST(COALESCE(_quantidade_unidades, al_unid, 1), 1)`, ganho ou não (o
produto e a quantidade já existem na negociação antes de virar venda).
Checksum antes/depois: linhas, ciclo atual, ganhos, soma de valor_contrato,
perdidos, em andamento — todos idênticos; só `quantidade_unidades` foi de 41
linhas preenchidas (só ganhos, de 6.395 no total) pra 6.395 (todas), min 1 /
max 6. `saleUnits()`/`countSales()` (`metrics.ts`) não mudam de
comportamento — já só liam esse campo em deals com `isSale(r)` verdadeiro.

`StageDealsDrawer.tsx` perdeu a condicional que escondia a coluna Unidades
fora de Fechamento — aparece sempre agora. `SimpleDealsDrawer.tsx` (popups
leves de Receita/Fechamentos/Vendas por fonte, que só listam Ganho) também
ganhou a coluna, já que esses popups sempre lidam com vendas concretizadas.

Pré-condição pro dado fazer sentido: `_quantidade_unidades` no payload
precisava estar confiável pra qualquer deal, não só os ganhos — só ficou
assim depois de corrigir e rodar um backfill numa quebra de ingestão do n8n
(`achatarDeal()` parando de gravar esse e outros 2 campos desde 13/08/2026),
achada investigando o mesmo pedido do Junior. Não detalhado aqui por não ser
mudança de dashboard, mas relevante pra entender por que o campo passou a
ser confiável agora e não antes.

Verificado com `npm run build` + `npx vitest run` (123 testes) via
`~/ws-dashboard-build`.

### 2026-08-21 — Funil de UMA marca zerado: filtro de marca no evento
Junior filtrou 17–21/08 e viu **1 MQL** na Oral Unic (CRM: 10 deals criados) e
**1** na Viva — mas selecionando as **duas marcas juntas** os números voltavam
ao normal. Duas marcas mostrando mais que a soma de cada uma é impossível, e
foi essa inversão que apontou o caminho.

**Causa raiz: `useFunilEventos` filtrava `.eq('marca', ...)` no servidor.**
O hook só faz isso quando há **exatamente 1 marca** selecionada (com 2+ ele
busca tudo e filtra no cliente) — exatamente o recorte que quebrava. E a
coluna `marca` de `vw_funil_etapas_v2` vem de `deal_eventos.marca`, um retrato
gravado na ingestão que está **nulo em 554 dos 636 eventos** da janela (87%);
545 desses eventos pertencem a deals que **têm** marca no `deal_snapshot`. Em
agosto/26 o preenchimento caiu para 82,7% (era 99,5% em junho): a origem
`api_backfill_stage_history` nunca preenche marca, e `api_sync` preenche só
metade.

O filtro era **redundante** desde sempre: o recorte por marca já vem de
`idsEscopo` — o conjunto de `id_lead` de `vw_funil_vendas` (marca
autoritativa), aplicado no `extra` de `countStageEvents` / `dealsInStage` /
`repeatedDealsInStage`. Removido dos dois consumidores (Visão Macro e
`FunilCompletoSection`). `marca` saiu também de `FunnelEventRow` e do `select`
do hook, pra ninguém reintroduzir o filtro. Perf não sofre: o predicado ficava
acima da window function da view, não podava scan nenhum.

Verificado end-to-end com o `metrics.ts` real sobre a API real (17–21/08):

| | MQL | Contato | Conexão | SQL | Diag |
|---|---|---|---|---|---|
| Oral Unic antes | 1 | 0 | 1 | 0 | 0 |
| Oral Unic depois | 9 | 4 | 3 | 0 | 0 |
| Viva antes | 1 | 2 | 2 | 0 | 0 |
| Viva depois | 9 | 7 | 6 | 3 | 2 |
| As duas juntas | 18 | 11 | 9 | 3 | 2 |

O "antes" reproduz os prints do Junior etapa por etapa, e depois do fix a
união das duas marcas é a soma exata das duas sozinhas.

Sobra em aberto, menor: com "Deals criados no período" **On**, Viva bate certo
com o CRM (9 = 9), mas Oral Unic dá 8 contra 10 do CRM. Não é exclusão da
view (os 8 deals do período estão todos lá, funil SDR) — é diferença na
origem, ainda não investigada. E note que, com o toggle **Off**, a linha MQL
conta **passagem pela etapa** no período, não criação de deal: as duas coisas
não têm por que bater.

### 2026-08-21 — Conexão entra no funil da Visão Macro
Junior pediu a etapa **Conexão** logo depois de Contato Efetivo. A Visão Macro
foi de 7 pra 8 etapas (`MACRO_STAGES` em `FunilVendas.tsx`) — só isso: a etapa
já existia no catálogo (`STAGE_ORDER`/`STAGE_DATE_FIELD` → `data_conexao`) e no
funil completo da Performance Detalhada, então funil, Aging e Atual passaram a
mostrá-la sem nenhuma outra mudança.

Nota de leitura: Conexão não é usada por todos os funis, então o degrau vem
**menor** que "SQL · Reunião agendada" logo abaixo dele (em ago/26, no cru:
Contato Efetivo 337 → Conexão 160 → SQL 217). A conversão Conexão→SQL vai
passar de 100%, com seta pra cima — comportamento já esperado, o funil não é
monotônico.

### 2026-08-20 — Achada a causa real do filtro de 1 dia zerando o funil
O calendário novo (ontem) resolveu a UX, mas o Junior reportou que selecionar
um único dia (ex.: 19/08 a 19/08) ainda zerava o funil inteiro — enquanto um
range de 2 dias (18/08–19/08) mostrava dado normalmente. Sintoma exato: bug
de fuso horário, não de UI.

Causa raiz: `toLocalDate` (`dateUtils.ts`) fazia `new Date(value)` pra
qualquer entrada, presumindo sempre `timestamptz`. Mas `vw_funil_etapas_v2.dia`
(base do funil em modo Performance/Passagens, via `useFunilEventos`) é uma
coluna `date` **pura, sem hora**. `new Date('2026-08-19')` (sem hora) o
JavaScript interpreta como **meia-noite UTC**, não meia-noite local — e
formatar isso em Brasília (UTC-3) devolve **18/08**, o dia anterior. Todo
evento de 19/08 virava 18/08 e caia fora de uma janela de exatamente um dia
(19 a 19); numa janela de 2 dias (18–19) o evento deslocado ainda caía
dentro, escondendo o bug.

Confirmado direto no banco antes de mexer no código: `vw_funil_etapas_v2`
tinha 182 eventos em 19/08 e 129 em 18/08 — não era falta de dado, era o
dia sendo computado errado no cliente. `toLocalDate` agora detecta string
`YYYY-MM-DD` pura (sem hora) e devolve direto, sem tentar converter fuso —
só datas com hora (`timestamptz`) passam pela conversão UTC→Brasília. Corrige
tanto o filtro de janela (`isInWindow`) quanto a deduplicação por mês em
modo "Deals únicos" (`toLocalYearMonth`, usado em `eventsInStage` e
`groupRepeatedDeals`) e a data exibida nos pop-ups de deal (`fmtData`) —
todos liam da mesma função. Novo `dateUtils.test.ts` trava o caso.

O fix de "min/max cruzados" nos dois `<input type="date">` de ontem era uma
correção real (evitava range invertido), mas não era a causa deste zero
específico — o bug estava um nível abaixo, na conversão de data, e só
apareceu de forma visível depois que o calendário novo tornou trivial
selecionar exatamente um dia.

### 2026-08-19 — Filtro de Dia vira calendário com atalhos, no lugar de 2 inputs nativos
Selecionar um range no modo Dia exigia abrir o calendário nativo duas vezes
(um `<input type="date">` pro início, outro pro fim) — incômodo pra qualquer
recorte, e a raiz de o filtro de dia só mostrar zero ("ainda não está dando
pra ver os dados do dia", segundo o Junior).

Novo `src/components/ui/DateRangePicker.tsx`: um botão só, abre popover com
calendário mensal (clique no dia inicial, depois no final — a ordem não
importa, o componente reordena sozinho) + coluna de atalhos (Hoje, Ontem,
Esta semana, Últimos 7 dias, Últimos 30 dias) que aplica na hora. Seleção
manual no calendário exige confirmar em "Aplicar" — sem isso o segundo
clique já aplicaria a seleção sem chance de revisar. Dias futuros ficam
desabilitados; navegação de mês trava no piso (`PISO_PERIODO`) e em "hoje".

Inspirado no seletor do dashboard antigo (Lovable) que o Junior mandou de
referência — sem a coluna de atalho "mês inteiro" que aquele tinha, porque
duplicaria o modo Mês que já existe separado no filtro de período.

Verificado manualmente: como o app inteiro exige login (Claude não tem
credencial), o componente foi montado numa rota temporária sem autenticação
só pra esse teste, verificado no browser (seleção de range, atalhos,
navegação de mês, dias futuros bloqueados) e removido antes do commit — não
sobrou nenhum vestígio no código.

### 2026-08-19 — Filtros dos popups viram MultiSelect; popups leves de KPI; Aging/Atual ganham leadtime duplo
`MultiSelect` saiu de `FilterBar.tsx` pra `src/components/ui/MultiSelect.tsx`
(junto com `controlStyle`/`labelStyle`/`ordenarOpcoes`) pra ser compartilhado.
`StageDealsDrawer` (popup ao clicar numa etapa do funil) trocou os 5
`<select>` nativos (marca/funil/fonte/SDR/closer) por `MultiSelect` — mesmo
visual da barra, e agora aceita marcar vários valores por filtro, não só um.
As opções já vinham dos próprios deals do popup (nunca lista fixa); isso não
mudou, só ganhou `ordenarOpcoes` (ordem pt-BR) no lugar de `.sort()` cru.

Receita, Fechamentos e Vendas por fonte ganharam popup ao clicar — mas leve:
`SimpleDealsDrawer`, só a lista de deals ganhos (negociação/marca/fonte/
valor/data), sem filtro nem quebra por marca/responsável como o popup do
funil. `MetricCard` já suportava `onClick`; `SCard` (local a `FunilVendas.tsx`)
ganhou a mesma capacidade pro card de Vendas por fonte, que não é MetricCard.

**Aging e Atual pararam de usar Mediana/P75 e de mostrar o funil visual.**
Viram `EtapaLeadtimeList` — uma linha por etapa, na mesma sequência de 7 do
Performance (antes Aging ordenava por quantidade de deals, usando a etapa
crua da view, sem resolver variantes de rótulo pro mesmo StageKey — corrigido
junto). Cada linha mostra 2 médias: tempo parado NESSA etapa, e tempo em
andamento no funil inteiro desde o MQL (métrica nova). `computeAging`
(`aging.ts`) mudou de percentil pra média e ganhou um 3º parâmetro
(`mqlPorDeal: Map<id_lead, data_novo_mql>`) pra calcular a segunda métrica;
resolve a etapa com `resolveStage` antes de agrupar. Atual não usa mais
`vw_deal_etapa_periodos` pra isso — computa as duas datas direto de cada
`FunnelRow` vivo (`data_<etapa atual>` e `data_novo_mql`), sem depender da
tabela de aging.

### 2026-08-19 — Marca vira multi-seleção; card de Meta ganha quebra por marca
Filtro de Marca era o único ainda com `<select>` nativo (destoava do resto da
barra) e só permitia uma marca (ou Consolidado) por vez. Virou `MultiSelect`
igual Fonte/Período, e agora aceita **várias marcas ao mesmo tempo** — não só
"uma" ou "todas". `SharedFiltersContext.brandKey: string` virou
`brandKeys: string[]` (nunca vazio; todas as marcas reais marcadas ao mesmo
tempo é visualmente igual a "Consolidado", sem valor sentinela separado).

Busca no servidor continua filtrada por marca quando é **exatamente 1**
selecionada (mais rápido); com 2+ busca tudo e filtra no cliente via
`buildScopeFilter({ marcas })`, mesmo padrão já usado por Fonte/Sub-Fonte.
Cor de tema usa a da marca só com 1 selecionada; com 2+ cai no teal do
Consolidado. Afeta `FunilVendas.tsx` e `FunilCompletoSection.tsx`
(Performance Detalhada), que leem o mesmo filtro compartilhado.

Card de Meta ganhou dropdown "ver por marca" (ícone de seta) em Receita e
Fechamentos, mostrando meta + realizado de cada marca selecionada — só
aparece com 2+ marcas em jogo. `useMetaResumo` parou de aceitar `marca` e
passou a sempre buscar todas (a tabela de metas é pequena) devolvendo
`porMarca: Map<string, MetaResumo>`; quem soma/filtra pro subconjunto
selecionado é o próprio `FunilVendas.tsx`, junto com o realizado (mesma
lógica pros dois lados, mesmo `scopedSemMarca`). Título do card também virou
igual "Funil de vendas"/"Vendas por fonte" (`font-display`, 18px) — antes era
um rótulo pequeno em caixa alta, destoando dos vizinhos.

"Vendas por fonte" passou a mostrar quantidade **e** % lado a lado na legenda
(só tinha %).

### 2026-08-19 — Funil de Vendas vira Visão Macro: rename, multi-seleção de período, funil simplificado, meta
Renomeado para **Visão Macro** (menu + título). Três problemas de filtro
corrigidos e um pedido de conteúdo (brainstorm com o Junior sobre o que fazia
sentido numa tela de snapshot executivo de Expansão de Franquias):

**Filtro de dia zerando dados.** Os dois `<input type="date">` tinham
`min`/`max` cruzados entre si; digitar (não só usar o calendário) podia
produzir um range invertido sem nenhum aviso, zerando tudo. Cada campo agora
se autocorrige — mudar o início empurra o fim junto se ficar pra trás, e
vice-versa — o que também resolve trivialmente "quero ver só um dia".

**Multi-seleção de período (mês/trimestre/ano), estilo Excel.** Reaproveitado
o `MultiSelect` que já existia pra Fonte/Sub-Fonte. Semântica é **união
exata**, não intervalo: selecionar Jun + Ago mostra só esses dois meses, sem
preencher Julho. `SharedFiltersContext` trocou `periodValue: string` por
`periodValues: string[]` e passou a expor `ranges: DateRange[]` (a união,
cada período já truncado em "hoje" individualmente se em curso) ao lado de
`range` (caixa delimitadora, só pra texto/consultas de intervalo único).
`metrics.ts` ganhou um terceiro parâmetro em `toWindow`/`isInWindow`
(`ranges`) com prioridade sobre `dateRange` — sem isso, meses em `activePeriods`
(mecanismo antigo, nunca usado de fato) não teriam o truncamento de "hoje" que
`rangeForPeriod` já fazia. Com 2+ períodos selecionados a comparação "vs.
período anterior" some da tela — não existe "anterior" bem definido pra um
conjunto não-contíguo.

**Funil simplificado.** Visão Macro passou de 12 para 7 etapas (MQL → Contato
Efetivo → SQL · Reunião Agendada → Diagnóstico → SAL → Oportunidade →
Fechamento — "Oportunidade · COF" virou só "Oportunidade" nessa tela). O
funil completo de 12 etapas + custo por etapa + badges de repetidos migrou
pra **Performance Detalhada**, num bloco novo e independente
(`FunilCompletoSection`) que lê a mesma base (`vw_funil_vendas` +
`SharedFiltersContext`) da Visão Macro — sem tocar no resto da página, que
continua na base antiga (`vw_marketing_funil`, filtros próprios).
`TrapFunnel` saiu de dentro de `FunilVendas.tsx` pra
`src/components/ui/TrapFunnel.tsx`, compartilhado pelas duas telas.

**Card "Conversão global" removido** — duplicava a KPI "Conversão MQL→Ganho"
do topo, mesmo número duas vezes na mesma tela.

**Card de Meta novo.** Receita e Fechamentos vs. `DB_Metas_Performance`
(`meta_financeira`/`meta_qtd_vendas`), somada por todos os meses cobertos
pelo período selecionado (trimestre/ano somam os meses; Consolidado soma
todas as marcas, excluindo `Geral/Outbound/Repasse` como já fazia
`metaTimeSdr`/`metaTimeCloserFat`). Meta é mensal por natureza — some da tela
no modo Dia. Novo `useMetaResumo` em `useMetasPerformance.ts`; ignora o
toggle Negócios×Unidades (não existe meta de unidades na base).

Branch original ficou 8 PRs atrás da `main` (features de "repetidos" e
No-show redesenhado, já em produção) sem eu perceber de início — refeito numa
branch nova a partir da `main` atual pra não regredir nada já publicado.

### 2026-08-18 — `vw_deal_ciclo_enriquecido` parava de rodar por timeout
Dashboard demorando 10-15s pra carregar e às vezes quebrando com "canceling
statement due to statement timeout" — em **todas** as abas, não só Funil de
Vendas.

Causa raiz: a CTE `ult` de `vw_deal_ciclo_enriquecido` recomputava a cadeia
inteira de views (`vw_deal_ciclo` → `vw_deal_eventos_ciclo`, com joins em
`deal_eventos`, `deal_contatos`, `atribuicao_legado`, `pessoa_alias`,
`nome_cargo_foto` e uma subquery correlacionada por linha) uma **segunda vez**
só pra achar o ciclo máximo por `id_lead` — 1 vez em `ult`, 1 vez em `norm`.
O role `anon` do dashboard tem `statement_timeout` de só 3s; qualquer página
de `vw_funil_vendas` (sem filtro de data, ~5 páginas de 1000 linhas por
carregamento) já levava ~1,9s cada, perto ou acima do limite.

Troquei a CTE `ult` por uma window function (`max(ciclo) OVER (PARTITION BY
id_lead)`) sobre o mesmo scan de `vw_deal_ciclo` que `norm` já fazia —
resultado idêntico, sem a segunda passada. Validado com checksums (count,
count ciclo_atual, count ganhos, soma de valor_contrato — idênticos antes e
depois) e `EXPLAIN ANALYZE` na query real do hook: 1896ms → 882ms por página
(2,15x mais rápido), 168k → 116k buffer hits. Afeta `vw_funil_vendas` e
`vw_marketing_funil` (ambas dependem dessa view), portanto todas as abas de
Vendas. Aplicado direto no Supabase de Expansão (`cygxmduuwlwfbodfrlkr`),
sem migration no repo (é `CREATE OR REPLACE VIEW`, não versionado em código).

Ainda sobra trabalho: mesmo a ~880ms/página, 5 páginas sequenciais somam
~4s+ sob carga — perto do timeout de novo. Se o problema voltar, os próximos
suspeitos são a subquery correlacionada de `ciclo` em `vw_deal_eventos_ciclo`
(hoje 1 índice-only-scan por linha de evento) e o padrão de paginação do
`useFunilVendas` (5 round-trips sequenciais porque o PostgREST limita a
1000 linhas por request).

### 2026-08-17 — Leadtime de perda/fechamento passa a respeitar período
Os cards de "Tempo de ciclo" (Funil de Vendas) ignoravam o período e o toggle
"Deals criados no período" — eram sempre média vitalícia, mesmo com o rótulo
do card de perda dizendo "no período". `rowsInLoss` (novo, espelha `isSale`/
`rowsInStage`) e `rowsInStage(..., 'Fechamento', ...)` agora aplicam `win` e
`viewModes`, iguais ao resto da página.

### 2026-08-18 — Mais espaço entre "repetidos" e a seta de conversão
"+N repetidos" e a seta de conversão (▼ XX%) entre etapas do funil ficavam
quase colados — a legenda só tinha `marginTop: 3` e a linha de conversão
tinha altura fixa de 15px sem padding. PR #17.

### 2026-08-18 — Caixa de No-show: centralizada, tracejado preto, com repetidos
Primeira versão da caixa de No-show (pill laranja) ficava descentralizada do
eixo do funil — a div centralizava contra a largura da linha inteira,
incluindo a coluna de custo, não só contra a coluna do funil — e visualmente
igual ao selo de repetidos, confundindo os dois. A legenda de "+N repetidos"
por etapa tinha o mesmo bug de centralização, só que menos visível (texto
sem borda).

Virou um retângulo de bordas arredondadas, borda tracejada preta, sem
preenchimento, com largura calculada pela mesma função de escala das etapas
do funil — proporcional à quantidade de No-show, igual aos degraus. No-show
também ganhou sua própria contagem de repetidos (o evento "No Show" também
pode ter passagem repetida no histórico), clicável, abrindo o mesmo popup
das outras etapas. PR #15.

### 2026-08-18 — Popup de repetidos por deal + No-show sai do topo
O contador de repetidos agrupava por passagem, não por deal — um "+5
repetidos" podia ser 2 deals sem dizer quantas vezes cada um. `groupRepeatedDeals()`
(novo em `metrics.ts`) agrupa por deal (ou deal+etapa no popup geral) e expõe
`vezes`, agora coluna na tabela. Badge "Repetidos" do cabeçalho ficou clicável:
abre popup com todas as etapas, breakdown "Por Etapa" + coluna Etapa.

No-show saiu do cabeçalho do card (onde parecia mais um KPI) e virou uma
saída lateral tracejada logo após "SQL · Reunião agendada" — ponto real onde
o deal sai do fluxo normal — com visual que deixa claro que não é etapa do funil.

`StageDealsDrawer` e o novo `RepeatedDealsDrawer` passaram a compartilhar
BarList/topBreakdown/StatusBadge/cell/fmtData via `dealDrawerShared.tsx`, que
antes viviam duplicados dentro do primeiro. PR #13.

### 2026-08-18 — Repetidos no Funil de Vendas (modo Passagens)
Com o toggle **Contagem = Passagens**, cada passagem além da primeira do
deal/ciclo no mês agora conta como "repetido" — antes o drawer já mostrava a
mesma linha várias vezes nesse modo, mas sem nenhuma indicação de que era
repetição, nem contador algum.

Adicionado: badge com o total de repetidos (+ %) no cabeçalho do card do
funil; legenda clicável "+N repetidos" abaixo de cada etapa; popup por etapa
listando quais deals são os repetidos (ver ajuste de agrupamento por deal,
acima).

`repeatedDealsInStage()` (novo, em `metrics.ts`) espelha `dealsInStage()` —
mesma regra de escopo, ciclo e cohort — pra lista nunca divergir do número
mostrado. Fechamento nunca tem repetido: é a trava de venda (`status_atual`),
não uma passagem no histórico de eventos, então o conceito não se aplica. PR #11.

### 2026-08-17 — Correção do toggle de Contagem
Passagens aparecia **menor** que Deals únicos, e Fechamento zerava em Passagens.
Três causas: os modos liam bases diferentes; venda não é etapa no histórico; e
"Reunião Agendada SQL" duplicava no handoff SDR→Closer (71 → 144).
Os dois modos passaram a ler o histórico de eventos, Fechamento sempre pela
trava de venda, e SQL só na etapa do Closer. PR #4.

### 2026-08-17 — Filtro de Fonte dinâmico
As opções de Fonte estavam fixas no código (`Inbound`, `Resgate`,
`Sem Classificação`). Quando "Prospecção Ativa" passou a existir, 174 deals
ficaram inalcançáveis pelo filtro. Agora as opções derivam dos dados. PR #3.

### 2026-08-14 — Fonte Macro = "Prospecção Ativa" no RD
401 de 423 deals do funil Prospecção Ativa classificados via API do RD.
Os 268 marcados como `Resgate` foram **preservados** por decisão do Junior.
21 bloqueados por falta de Marca — depois preenchidos com Marca=Oral Unic,
Cidade=a, Estado=a. 2 deals estavam deletados no RD.

Verificação feita antes: **nenhuma cadência ativa usa Fonte Macro como
gatilho**. A cadência #5 usa **Sub-Fonte** — o plano original de mover Fonte
Macro para lá teria quebrado 268 deals.

### 2026-08-14 — Event Sourcing captura Fonte Macro
`processar_deal_evento` passou a ler `event_fields_config`, cumprindo o que a
tabela prometia na descrição. Novo campo rastreado = 1 INSERT.

### 2026-08-14 — Funil de Vendas migrado para o Supabase de Expansão
MQL vinha da tabela `leads` do Supabase de **Marketing** e era o denominador da
conversão global. Agora todo o volume vem do banco de Expansão.
Inclui: view `vw_funil_vendas`, 12 etapas (4 novas: Interesse Reunião, Conexão,
Comitê, Pré-Contrato), FilterBar sticky, período por granularidade, modos
Performance/Aging/Atual, e correção do `overflow:hidden` do AppLayout que
impedia sticky. Primeiro conjunto de testes do repositório (vitest). PR #1.

Spec: `docs/superpowers/specs/2026-08-14-funil-vendas-supabase-design.md`

---

## 10. Histórico do lado Marketing (Gabriel)

Ingestão de mídia migrada de n8n para Edge Functions do Supabase em 2026-08-13,
agendadas por pg_cron no projeto `jmuluoksnlqrvzbcltim`:

| Function | Escreve em | Quando |
|---|---|---|
| `ingest-meta-ads` | `media_daily_raw` | minuto 5 de cada hora |
| `ingest-google-ads` | `media_daily_raw` | minuto 10 de cada hora |
| `ingest-google-search-terms` | `keywords_daily`, `search_terms_daily` | 05:20 UTC |
| `ingest-facebook-pages` | `fb_page_daily`, `fb_posts` | 05:30 UTC |

Secrets no Vault do projeto de Marketing, acessados via `public.get_secret(name)`.
Workflows n8n antigos desativados, não deletados.


### 16/11/2026 — Compactação mensal somente na prévia

Branch `codex/mensal-compactacao-previa`: gzip negociado apenas para respostas de leitura mensal bem-sucedidas e maiores que 1 KB, preservando autorização, no-store e payload descompactado. 23 testes aprovados; ensaio A/B autenticado e renovação natural além de 300s na mesma instância isolada, respostas e indicadores idênticos. Evidência agregada privada em `outputs/audits/mensal-compactacao-20261116.local/resultado.json`. Rede oscilante: redução de bytes comprovada, ganho de tempo total não garantido. Serviço publicado com arquivo/processo preservados; sem PR, instalação, RD, fatos ou Vendas nesta etapa.

### 16/11/2026 — Leituras independentes da Visão Geral em paralelo, somente prévia

Branch `codex/visao-geral-consultas-paralelas`, base publicada `e65b429`: antecipação das fontes de referência junto à ouro somente nos GETs do cliente Marketing na rota `/`. União, filtros, paginação, autorização e caches preservados; nenhuma resposta parcial em falhas. Cliente CRM e demais rotas mantêm a sequência anterior. 1.201 testes, build e lint aprovados. Ensaio autenticado alternado (três aberturas por versão): mediana dos cartões 7,28s → 5,83s; tela com histórico 7,72s → 6,20s. Mesmas 40 consultas por abertura; 37 respostas de dados idênticas por hash, cartões e tabela das oito marcas iguais. Recortes 01–16/11, 06–12/11 e outubro completo preservados. Rede/cache variam; ganho observado não é garantia por sessão. Evidência agregada privada em `outputs/audits/visao-geral-paralelo-20261116.local/resultado.json`. Sem PR, push, publicação, RD, fatos do DW ou Vendas; próximo gate é apresentar resultado.


### 16/11/2026 — Eletrovias: cache antecipado e consultas compartilhadas somente na prévia

Branch `codex/eletrovias-cache-previa`, base publicada `4878dbc`. Candidata combina manutenção aos180s (já existente no repositório, ausente no instalado) com carga única por dataset, autorização por pedido, validade máxima300s e retentativa15s. SQL, transformações e contrato ativo idênticos ao instalado; nenhuma flag ativada.26 testes aprovados. Ensaio autenticado em memória, sem instalação:1888 linhas de leads/609 de mídia integralmente iguais por hash, chamadas duplicadas compartilhadas, uma carga e uma renovação por dataset. Renovação natural concluída aos205s, última conferência aos351s na mesma instância. Cartões e tabela das oito marcas iguais em outubro e01–16/11. Eletrovias:688/608 MQLs e75/98 SQLs, respectivamente. Tempos da prévia incluem retransmissão SSH/autorização duplicada e não são benchmark comparável de produção. Arquivo/processo publicados preservados; sem PR,push,publicação,RD,fatos DW ou Vendas. Evidência privada: `outputs/audits/eletrovias-cache-20261116.local/resultado.json`. Próximo gate: apresentar resultado antes de PR/instalação.


### 16/11/2026 — Referência mensal reduzida somente na prévia da Visão Geral

Branch `codex/marketing-referencia-reduzida`, base publicada8427b4b. GETs da Visão Geral excluem da referência somente as linhas das seis marcas com substituição mensal integral no período coberto pela ouro; Oral Unic/Legacy conservam referência completa para comunidade/consultoria. Outubro e linhas fora da janela permanecem; filtros lógicos existentes voltam ao fluxo integral, sem reescrita. União, paginação, projeção, autorização, erro e fallback legado preservados. Demais rotas/clientes continuam como antes.1.219 testes, build e lint sem erros. Seis aberturas alternadas: cartões4,20s→3,01s de mediana (−28,4%); tela com histórico4,63s→3,10s. Referência novembro: leads1488→111 e mídia1345→456, quatro consultas→duas,626.074→60.466 bytes de transferência dessas consultas (−90,3%). Houve uma abertura de9s; ganho não é garantia por sessão. Dados finais completos idênticos por hash em quatro períodos; cartões/tabela/filtros das oito marcas iguais. Referências protegidas (111 leads/278 linhas de mídia Oral Unic/Legacy) idênticas. Base compilada conferida contra entrada publicada. Evidência privada: `outputs/audits/marketing-referencia-reduzida-20261116.local/resultado.json`. Sem PR, push, publicação, gateway, RD, fatos DW ou Vendas. Próximo: apresentar resultado antes de revisão/PR.


### 18/11/2026 — Nutrição: primeira versão somente na prévia

Branch `codex/nutricao-ouro-previa`, base main `bdd5489`. Rota/menu `/nutricao` com flag de prévia e hostname local; acesso total validado no cliente e servidor. Métricas agregadas lidas por SELECT de `ouro.rdm_email_automacoes_diario`, catálogo e cobertura (Metabase DB3). Inventário fornecido liga IDs exatos a quatro marcas: 96 nutrições, sendo 84 ativas e 12 reservas; rastreios separados. Snapshot privado fora do build/Git, sem contatos. Não mistura grão diário/mensal, ausência não vira zero e não infere entradas/conversões.

Recorte 01–17/11 UTC conciliado independentemente: 34 processados, 33 entregues, 4 aberturas e 0 cliques; Oral Unic sem medição. 1.236 testes gerais, sete Python e build aprovados; prévia autenticada conferida por marca/período/fluxo, detalhes, ausência, erro e celular. Evidência privada em `outputs/audits/nutricao-previa-20261118.local/`. Sem PR, push, publicação, instalação, RD, fatos do DW ou Vendas. Recarregar relê a fotografia, não aciona RD. Próximo: avaliação de Gabriel antes de preparar leitura definitiva/renovação e PR.


### 18/11/2026 — Nutrição: candidata à publicação autorizada

Gateway isolado `nutricao_ouro`: SELECT fixo no Metabase/DB3 reutiliza o contrato validado da ouro; atualização a cada 3600s, retentativa 60s, expiração 7200s e troca atômica. Sessão e permissões revalidadas por pedido; nova chave `aba.nutricao` no catálogo, sem concessões automáticas a papéis. Frontend usa a rota definitiva com flag de build; modo local preservado. Não cria views, roles DW ou operações RD. Doze testes Python (contrato/acesso/cache), 1.236 testes frontend e build aprovados; resposta definitiva igual à fotografia validada. Publicação depende de PR/review e instalação exclusiva do serviço, sem reiniciar os demais.


### 23/11/2026 — S&OP Legacy: presenças de novembro e 236 membros

Prévia sobre `origin/main 28bdea4`. Comunidade informada por Gabriel:236 membros, corte23/11. Export `meetinglistdetails_2026_11_01_2026_11_23.csv` (SHA256 `a1f256ef40a86298acc43f22e9d0732253a7c19f4716485400abaae718fec7b6`):54 linhas, quatro sessões somente do anfitrião fora das lives,13 linhas da equipe excluídas nas três lives;37 entradas externas viram23 presenças (reconexões deduplicadas por e-mail).05/11:6;12/11:9;19/11:8.16 e-mails únicos, seis recorrentes; acumulados6/14/16. Internos anteriores/anfitrião e mais Thaís Brunelli/Rakeline confirmados por Gabriel nesta rodada. Sem união por nome quando e-mails diferem; sem taxa de presença sobre a base antiga de inscritos. Outubro preserva inscrições e192 membros.

1.273 testes, build e lint sem erros; quadro real conferido em prévia isolada desktop/celular, sem overflow ou erro JS. Sem QA da folha autenticada inteira/PDF, sem publicação, RD, fatos DW ou Vendas. Código contém só coortes agregadas, sem nomes/e-mails de participantes. Entrega por PR; merge do usuário antes de deploy.

### 26/11/2026 — Acompanhamento Meta: paginação completa, candidata em revisão

Branch `codex/okrs-paginacao-completa`, base publicada `8dccda2`. A aba falhava em novembro ao atingir oito páginas (4.000 registros); a ouro retornava 4.728 linhas nas três frentes, das quais 1.154 negociações. A correção pagina até o término confirmado, sem aceitar totais parciais, e mantém os cálculos de MQL/Inbound, demais indicadores e consultas de Vendas.

1.322 testes aprovados, build e lint sem erros. Cobertura de outubro/novembro com fixtures, limites, duplicação, truncamento, aborto e integração do cliente Supabase/adaptador mensal reais (uma leitura da ouro para dez páginas). Agregados de novembro consultados independentemente no Metabase; baseline de outubro capturado na produção autenticada. A comparação visual da prévia dos dois meses permanece pendente: login confirmado pelo usuário no navegador interno, mas ferramenta falha na inicialização por configuração do caminho do workspace. Não confundir os testes automatizados com QA autenticado. Evidência privada em `outputs/audits/okrs-paginacao-20261126.local/`. PR em rascunho até concluir essa conferência; sem publicação, RD, fatos DW ou Vendas alterados.


### 27/11/2026 — WhatsApp: prévia de campanhas e confirmação no RD (não publicada)

Branch `codex/whatsapp-campanhas-previa`, base publicada `40b5ce1`. Nova página/contrato isolados por flag local, com filtros, gráficos, eventos e separação de finalidade. Testes incluídos no custo total por decisão posterior de Gabriel, com subtotal próprio; rotina fora dos indicadores de campanhas. RD usado só para confirmação: 156 fichas/IDs conferidos, incluindo 31 nomes com teste; 37 fichas com envio/conclusão em novembro, sete com teste no nome. Nenhum contador da interface alimenta a prévia.

A leitura `server/whatsapp_previa/campanhas.py` usa exclusivamente métricas da ouro e mantém modelos sem vínculo em pendências. A relação por ID de campanha ainda não está exposta; não há totais reais de campanhas validados nem QA visual da nova página. Detalhe do contrato/limites em `server/whatsapp_previa/README.md`. Testes de população, deduplicação, cobertura e bloqueio da flag fora do localhost aprovados; build aprovado. Sem PR, push, publicação, mudanças em RD, fatos do DW, Vendas ou serviços de produção. Inventário e evidência agregada privados em `outputs/audits/whatsapp-campanhas-20261127.local/`.


### 30/11/2026 — S&OP Legacy: comunidade243 e quatro lives de novembro

Comunidade de novembro atualizada para243 membros, corte30/11, por confirmação de Gabriel. Export detalhado `meetinglistdetails_2026_11_01_2026_11_30.csv`, SHA256 `35f5e5d74b14680b703cf467127818b9d23ce29b5a7c16e91192763172ec953b`:67 registros,46 entradas externas nas quatro datas viram31 presenças após deduplicação; internos/anfitrião excluídos.05/11:6,12/11:9,19/11:8,26/11:8; acumulado6/14/16/20,20 e-mails únicos e6 recorrentes. Contagens anteriores idênticas. Sessão curta27/11 fora por confirmação explícita de Gabriel; somente as quatro lives semanais. Não unir identidades diferentes por nome. Código contém só coortes agregadas, sem contatos. Outubro preservado.

Branch isolada `codex/legacy-sop-243`, base`40b5ce1`, em `/Users/gablimas/.codex/worktrees/legacy-sop-20261130/Dashboard`. Evidência agregada/reprodução privada em `outputs/audits/legacy-lives-20261130.local/`. 1.323 testes frontend e build aprovados; lint dos arquivos alterados sem erros. Quadro renderizado em teste com243 membros/20 únicos/6 recorrentes; filtros, histórico até23/11 e outubro preservados. Prévia de WhatsApp permanece em outra branch, aguardando Maicon. Sem RD, fatos DW, Vendas ou publicação. Preparação para revisão/merge; não é QA de produção/PDF.


### 01/12/2026 — Missão: Legacy e Partner fora dos placares das marcas

A pedido de Gabriel, somente os placares anual e outubro–dezembro excluem
Odonto Legacy/Odonto Scale e Scale Partner/We Scale. Metas fixas, Ganho,
data da venda em Brasília e dedupe por negócio/ciclo preservados. Receita,
negócios, percentual e saldo usam o mesmo recorte; tabela Meta do período,
consultas, demais indicadores e Vendas não mudam.

Prévia dos componentes reais com fotografia agregada auditada de 01/12:
ano R$4.497.087,98, saldo R$434.912,02, 91,18%, 66 negócios; trimestre
R$1.695.400,00, saldo R$372.960,00, 81,97%, 14 negócios. Ensaio local usa
linhas sintéticas por mês/marca para reproduzir os agregados, sem contatos
ou dados de produção no PR. 1.325 testes, build, lint dos arquivos alterados
e renderização local conferidos. Preparação em branch isolada, sem publicação,
RD ou fatos DW; prévia WhatsApp preservada aguardando Maicon. Merge pelo usuário.


### 2026-12-07 — Fechamento de novembro da comunidade Legacy (prévia)

Total de novembro corrigido de 243 para 162 membros conforme confirmação de Gabriel em 07/12; corte permanece 30/11. O export Zoom reenviado é idêntico ao anterior (SHA-256 `35f5e5d74b14680b703cf467127818b9d23ce29b5a7c16e91192763172ec953b`): quatro lives 05/12/19/26 de novembro com 6/9/8/8 presenças externas, acumulados 6/14/16/20, 20 únicos e 6 recorrentes. Reconexões e internos confirmados excluídos; sessão de 27/11 permanece fora. Somente dados agregados no código. Histórico de outubro preservado; a fonte compartilhada também atualiza o denominador do custo/membro, sem alterar investimento ou fórmula. Testes focados de presença e MTD (6), renderização estática do componente, TypeScript, lint dos arquivos alterados e build aprovados. Inspeção visual não realizada: ferramenta do navegador bloqueada antes da abertura por erro no caminho do workspace. Preparação isolada da prévia WhatsApp; sem publicação, RD, fatos DW ou Vendas.

### 15/12/2026 — Legacy nos placares de Meta 2027

A autorização de Gabriel substitui a exclusão de Legacy de 01/12. O recorte usa negócios ganhos pela data de venda em Brasília e soma uma vez por negócio e ciclo. Metas fixas, consultas e demais indicadores preservados. Testes de cálculo, renderização e virada do trimestre aprovados. Prévia local dos dois placares conferida com dados agregados e Chrome em duas larguras.

### 15/12/2026 — Aviso de contrato na Meta 2027

Removido o aviso de contrato sem valor nos placares anual e trimestral. A mudança é visual. A contagem de ganhos e os cálculos de receita, saldo e atingimento continuam usando os mesmos critérios.

### 15/12/2026 — Meta anual e Odonto Club (histórico superado)

Gabriel aprovou a parcela de R$ 211.364 de Legacy no anual. O contrato de 13/11 (R$ 22.000) permanece em Legacy uma vez, sem incluir a marca histórica Premium Club. A venda de Club de 25/09 foi conciliada por ID e valor com a ouro. A exceção no placar considera o negócio, o ciclo e a data e usa o valor da origem uma vez. Meta trimestral e consultas preservadas.

### 16/12/2026 — Disparos de WhatsApp em prévia local

A rota e a permissão existentes foram preservadas. O build normal mantém o gateway da ouro com o novo nome. A prévia de campanhas usa uma flag exclusiva de localhost. A versão por ID do RD separa os relatórios da leitura por modelo e calcula R$ 0,45 por envio confirmado, incluindo testes no custo. O CSV nominal restrito deduplica telefones e exige correspondência de ID e telefone para exibir e-mail.

Conferência local com dados reais e sessão de teste sobre o inventário de 15/12. Conferidos resumo, lista, exportação por marca e consolidado. Acesso real do operador ainda sem QA na sessão do usuário. As duas rotas de descoberta e detalhe v1 seguem em 403. Não ativar leitura nominal em produção pelo merge. Procedimento em `server/whatsapp_previa/README.md`.


### 20/12/2026 — Tema natalino
Prévia aprovada por Gabriel. Substituição visual do UFC no layout, Campanha e TV, mantendo regras, fotos e rankings. Build e 1.556 testes locais na base a7c1120. QA visual prévia com dados simulados nas duas telas de Marketing. Sem alteração de banco.
