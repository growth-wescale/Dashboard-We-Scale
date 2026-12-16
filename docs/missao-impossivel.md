# Meta 2027 — acompanhamento isolado de metas

## Meta anual das marcas — decisão final de 15/12/2026

Acompanhamento Meta exibe um único placar de receita para 2026. A meta
anual volta a R$ 4.932.000 após a retirada dos R$ 211.364 de Legacy.
O realizado e a contagem de ganhos excluem Odonto Legacy (Odonto Scale),
Odonto Club, Premium Club e Scale Partner (We Scale). Sai a exceção de
25/09 em Partner. A venda de 13/11 registrada em Legacy também fica fora.
O recorte usa a marca da venda e mantém a data em Brasília e um contrato
por negócio e ciclo.

O quadro de meta trimestral e sua referência de ritmo foram retirados.
Permanecem o seletor de mês, os indicadores mensais, a tabela das sete
marcas e o plano de mídia de outubro a dezembro. As consultas, a S&OP e
os cadastros de metas continuam iguais.

## Histórico superado — inclusão de Legacy e Odonto Club em 15/12/2026

A meta de 2026 passa de R$ 4.932.000 para R$ 5.143.364 com a parcela fixa
de R$ 211.364 de Legacy (S&OP, agosto a dezembro). O trimestre continua com
R$ 2.068.360. As revisões mensais da S&OP não recalculam a meta anual.

A venda de Odonto Club em 25/09/2026 (R$ 35.880) foi conferida por ID e
valor em `ouro.vw_legacy_dashboard_receita` e `vw_funil_vendas`. A origem
traz Scale Partner como marca. A exceção usa o ID, o ciclo e a data em
Brasília, sem lançar receita avulsa. O valor vem do contrato ganho e entra
uma vez, mesmo se a marca passar a Legacy. Demais vendas de Partner ficam
fora. A tabela mensal das sete marcas e as consultas permanecem iguais.

O contrato ganho de 13/11 de R$ 22.000, produto Premium Club, já vem com
a marca Odonto Legacy e permanece nessa receita por decisão de Gabriel.
Não há lançamento adicional nem inclusão de metas ou vendas da marca
histórica Premium Club no anual. O filtro do trimestre é preservado.
A consulta do placar não traz o produto. Novos casos de Odonto Club sob
Partner precisam de conciliação antes de entrar no anual.

## Revisão de dezembro — 08/12/2026

Título alterado para **Meta 2027**. O nome não redefine os placares: valores,
períodos e critérios de receita de 2026 permanecem, sem novas metas de 2027.
Verbas mensais confirmadas por Gabriel: Inpot R$ 19.567; Eletrovias R$ 6.215;
Lisô Laser R$ 1.800. Aplicadas à projeção de MQL Inbound, pacing e tabela do
plano. Projeções, com CP-MQL meta preservado: 89, 168 e 6 MQLs, respectivamente.
Dezembro soma R$ 27.582; o plano trimestral revisado soma R$ 213.182.
Outubro/novembro preservados; mês sem verba aprovada continua sem projeção.
Investimento realizado, metas do funil inverso e consultas não são alterados.
Os rateios 40/40/20 descritos no histórico abaixo foram superados para dezembro.

## Histórico superado — receita de Legacy em 15/12/2026

Os placares anual e de outubro a dezembro voltam a incluir as vendas ganhas
de Odonto Legacy, inclusive as registradas como Odonto Scale, em todo o
período selecionado. Scale Partner (We Scale) continua fora. Receita, saldo,
atingimento e negócios ganhos seguem o mesmo recorte. As metas fixas e a
tabela mensal das sete marcas permanecem inalteradas.

## Histórico de 01/12/2026 — exclusão de Legacy superada em 15/12

Os placares anual e outubro–dezembro são metas das marcas. Excluem Odonto Legacy
(Odonto Scale) e Scale Partner (We Scale) do realizado, dos negócios ganhos e
respectivos saldos/percentuais. Metas fixas, datas de venda em Brasília e dedupe
por negócio/ciclo preservados. O filtro é exclusivo desses dois placares; não
altera consultas, tabela Meta do período, demais indicadores ou páginas de Vendas.

## Revisão preparada em 03/11/2026

O seletor usa o fim do mês em Brasília para meses fechados e a data de hoje para o mês corrente. Metas, realizados, comparativos, investimento e referências de ritmo acompanham a seleção. Na S&OP, as três frentes prioritárias mostram o resumo mensal para usuários com acesso a Metas.

A primeira barra mantém o MQL total da marca. A barra de Marketing compara negócios com Fonte Macro Inbound com a meta projetada para mídia. A origem vem da negociação da mesma marca por ID. Quando o MQL não traz ID, aceita-se apenas um ID de negócio registrado na distribuição para o mesmo e-mail, marca e dia em Brasília. Contatos com várias negociações possíveis não são atribuídos por aproximação. O realizado conta cada ID Inbound uma vez. A tela indica quantos MQLs ficaram sem confirmação e distingue ausência de cobertura de zero. Os registros históricos abaixo descrevem a versão anterior.

## Histórico — escopo autorizado em 07/10/2026

Somente `/okrs` → **Acompanhamento Meta**. A aba OKRs, Meta de vendas,
Configuração das Metas, Campanha, TV, Visão Geral, S&OP, fontes e regras
compartilhadas permanecem intactas. Não há escrita no banco nem novo serviço.
A versão anterior do PR #227 foi revertida pelo #228. Não recuperar seu
carregamento completo de deals/eventos.

Preservados os dois placares fixos: anual de R$ 4.932.000 e outubro–dezembro
de R$ 2.068.360. Receita de todas as marcas/origens, somente Ganho, data da
venda em Brasília, valor do contrato uma vez por ciclo. Não ratear receita.
Os saldos são independentes; Q4 não foi redefinido como saldo anual.

## Contrato dos cards

### Meta do período — tabela do quadro de Vendas

Antes do Plano de investimento, a Missão mostra a meta do mês vigente de
outubro a dezembro para as sete marcas do print: Oral Unic, Inpot,
Eletrovias, Lisô Laser, B2Case, Viva e Instituto do Autismo. Receita e
fechamentos aparecem como realizado / meta cadastrada, atingimento e total,
em tabela. O realizado usa Ganho pela data da venda em Brasília, negócio e
ciclo únicos, sem multiplicar por unidades. As metas vêm das parcelas Closer
de `DB_Metas_Performance` no mesmo mês, sem alterar o cadastro. A agregação
segue o quadro de Vendas: soma somente linhas Closer com colaborador definido;
valores vazios não acrescentam à soma. Meta zero ou ausente aparece como “—”.
O realizado total inclui as sete marcas, mesmo as que ainda não têm meta. O
trimestre e os placares fixos conservam suas regras próprias.
Reutiliza a leitura de vendas existente e amplia somente o filtro de marcas
da consulta de metas; os demais recortes de MQL, SQL, SAL e mídia permanecem
nas três frentes prioritárias.

### Meta projetada de mídia paga — ajuste de 27/10/2026

No card mensal de MQL, a segunda linha usa o mesmo formato visual da linha
MQL: realizado / meta, barra, traço temporal, percentual e diferença. O
denominador é a meta projetada com mídia paga:
`orçamento mensal planejado ÷ CP-MQL meta`, arredondada ao inteiro mais
próximo. Usa o mesmo orçamento da tabela e do pacing de investimento:
Inpot/Lisô 40/40/20; Eletrovias 28/28/20 mil. Exemplo de outubro: Inpot
36.000/220 ≈ 164, Eletrovias 28.000/37 ≈ 757 e Lisô 28.800/300 = 96 MQLs.

O numerador é o MQL realizado já contado no card, **de todos os
canais**, pois a consulta atual não traz origem e não há classificação paga
validada. Assim, no print de Inpot, a comparação seria 108 / 164, sem afirmar
que os 108 vieram de mídia paga. Contagem exclusiva de mídia exige acesso à
fonte e regra de atribuição homologada. A meta total do funil inverso e o
CP-MQL observado permanecem nas linhas originais. Nenhuma fonte, orçamento
ou meta foi alterada por este ajuste local.

### Regra vigente aprovada em 20/10/2026 — funil inverso local

Somente as metas dos cards MQL e SQL/SAL passam a ser calculadas nesta página.
A base é a soma de `meta_qtd_vendas` dos Closers da marca no mês vigente,
já lida de `DB_Metas_Performance`. Não usar as metas de fechamento da imagem
no lugar desse cadastro. Não descontar vendas realizadas do alvo mensal.

| Marca | MQL → SQL | SQL → SAL | SAL → Venda |
|---|---:|---:|---:|
| Inpot | 23% | 39% | 20% |
| Eletrovias | 10% | 36% | 28% |
| Lisô Laser | 15% | 30% | 28% |

São as referências entre etapas do print, aprovadas por Gabriel, não taxas
observadas no CRM. Não combinar com a âncora direta MQL → Venda, que diverge
do produto das etapas. Não reutilizar as referências de pré-vendas (20%/23%).

Cálculo: `SAL = ceil(vendas × 100 / SAL→Venda)`;
`SQL = ceil(SAL × 100 / SQL→SAL)`;
`MQL = ceil(SQL × 100 / MQL→SQL)`.
Arredondar cada etapa para cima antes de calcular a anterior, para que cada
alvo inteiro sustente o seguinte. Exemplo de teste, não meta imposta: para
3 vendas Inpot, 15 SAL / 39 SQL / 170 MQL; para 3 Eletrovias, 11 / 31 / 310;
para 2 Lisô, 8 / 27 / 180.

Meta mensal ausente ou qualquer parcela Closer inválida mantém MQL/SQL/SAL
pendentes; não usar parcial como alvo, nem repetir outubro nos outros meses.
Zero cadastrado é válido. Metas SDR publicadas não são os alvos destes cards,
mas continuam intactas no banco e nas demais páginas. Os realizados e suas
fontes/deduplicação não mudam; CP-MQL permanece gasto/MQL com custos-alvo
220/37/300 reais. Não estimar novas metas financeiras nem ajustar orçamento.
Placares anual/Q4, OKRs, pacing, receitas, Campanha, TV, S&OP e Vendas intactos.
Sem consultas adicionais, escritas no banco ou alterações em hooks globais.

### Histórico — metas MQL fixas, superadas pelo funil inverso acima

Metas MQL específicas desta página aprovadas em 08/10, out/nov/dez:
Inpot 164/163/82 (409); Eletrovias 757/756/541 (2.054);
Lisô Laser 96/96/48 (240). Usadas na versão anterior; não são fallback para
cadastro ausente na regra vigente de 20/10.

### Regras preservadas e origem histórica dos cards

Em 08/10, aprovado marcador visual de pacing somente no placar Q4:
proporção inclusiva dos dias de 01/10 a 31/12 (92 dias), limitada a 0–100%.
É referência linear temporal, não rateio de receita nem nova meta financeira.
MQL mantém percentual realizado/meta cadastrada; quando pendente, barra
neutra sem valor numérico fictício. Meta Anual e CP-MQL preservados.

Orçamento aprovado em 08/10/2026: Eletrovias R$ 28.000 em outubro,
R$ 28.000 em novembro e R$ 20.000 em dezembro (total R$ 76.000).
Inpot e Lisô preservam 40/40/20. Tabela e pacing usam os mesmos valores;
totais mensais das prioritárias: R$ 92.800 / R$ 92.800 / R$ 52.400,
somando R$ 238.000. Sem alteração de metas comerciais ou banco.

- Inpot, Eletrovias e Lisô Laser: três cards separados por marca (nove no total):
  MQL/CP-MQL, SQL/SAL e pacing de investimento, todos do mês vigente.
  Vendas/faturamento por marca foram retirados; os dois placares fixos não mudam.
- MQL: classificação/dedupe de `leadUtils` por marca, dentro do mês. Meta de
  volume segue o funil inverso vigente acima. CP-MQL = gasto/MQL, indisponível sem
  MQL; custos-alvo aprovados: Inpot 220, Eletrovias 37, Lisô Laser 300 reais.
  Eficiência do custo = meta/realizado, limitada a 100% quando dentro da meta;
  o valor real e diferença continuam visíveis, inclusive custo zero válido.
- Base de vendas vem de `DB_Metas_Performance`: soma das parcelas Closer por
  marca/mês. Derivação local MQL/SQL/SAL aprovada em 20/10 descrita acima.
  Nunca escreve nesse espelho nem modifica o motor comercial compartilhado.
- Falta de qualquer mês/parcela: meta total e percentual pendentes, soma
  parcial explicitamente rotulada. Zero cadastrado é diferente de null.
  Não repetir outubro em novembro/dezembro. Na leitura de 07/10 havia metas
  somente de outubro para as três prioritárias; próximos meses dependem do
  cadastro comercial normal, não desta implementação.
- SQL: reuniões agendadas, pela data `data_agendamento_reuniao_sql`.
  SAL: `data_sal`, usada por decisão de Gabriel como referência de realizada
  **apenas nesta página**. Não altera Diagnóstico/Reunião Realizada do CRM.
  Cada negócio+ciclo conta uma vez. Não conta reentradas/passagens nem faz
  consulta ao histórico de eventos. Inclui negócios antigos que avançaram
  no mês, sem filtro de origem. Não confundir estes volumes com uma taxa de
  conversão de coorte ou com contagem de reuniões MeetRox.
- `quantidade_unidades` usa `saleUnits` compartilhado. Receita não é
  multiplicada por unidades. Contratos sem valor são sinalizados.
- Pacing mensal no terceiro card de cada marca: gasto acumulado, orçamento mensal,
  saldo, percentual usado e ritmo contra proporção de dias corridos. Não
  inventar orçamento por canal nem presumir verba de Oral Unic.
- Fora de out–dez/2026, os blocos mensais são omitidos com aviso explícito;
  os placares continuam identificados como 2026.

## Proteção da leitura

`useMissaoResumo` e `missaoCache` são exclusivos da nova tela. Acesso é
verificado antes da montagem; cache por usuário/data, invalidado no logout
ou troca de conta. Clientes de conexão e permissões existentes não mudam.

`consultarMissao` executa **sequencialmente**:

1. Ganhos de 2026 até hoje (ou fim de 2026): até 500 linhas + sentinela.
2. Metas de out–dez das sete marcas do quadro/SDR/Closer: 200 + sentinela.
3. SQL/SAL do mês vigente das três prioritárias: 500 + sentinela.
4. Mídia das três marcas, mês até hoje, somente colunas necessárias;
   ordenação total `dia,id`, páginas de 500, máximo oito páginas.
5. Metas MQL do mês/três marcas: 200 + sentinela, somente marca/valor.
6. Leads do mês/três marcas: dia decrescente/id crescente, oito páginas de
   500 no máximo. Campos mínimos para classificação e dedupe; sem nomes.

Até 20 requisições por carga completa, uma por vez. Sem `SELECT *`, `count`,
histórico completo de eventos ou consultas por card. Leituras adicionais
exclusivas desta página, preservando o timeout total e cache anteriores.
Sentinelas dependem do limite padrão da API (1.000), maior que 501. Se esse
limite do servidor mudar, revisar o contrato para não aceitar truncamento.
Ao atingir o teto ou ocorrer erro, não exibe totais parciais ou zeros falsos.

Cache de 15 minutos; **sem polling**, retry automático ou reação ao refresh
global. Botão próprio, intervalo mínimo de um minuto entre tentativas, inclusive
remontagens/erros. Timeout total de 20 segundos; desmontagem cancela leitura
sem consumidores. Horário da última leitura fica visível. Este cache é local à
sessão da aba, não proteção global do banco entre múltiplos usuários.

## Verificação e limites

- Revisão de 20/10: build e lint sem erros, 757 testes aprovados. Prévia local
  com dados fictícios em 1440/1024/390px, nove cards sem overflow da página,
  15 marcadores e estados de metas pendentes/zero conferidos em navegador
  isolado. Não é QA autenticado nem leitura dos alvos comerciais atuais.
- A revisão altera somente `missaoMetas` e a apresentação da Missão, mais
  seus testes/este contrato. Loader, cache, fontes, consultas e clientes de
  banco permanecem inalterados; nenhuma escrita no banco ou mudança de metas
  compartilhadas. Merge/deploy e QA autenticado são gates separados.
- Testes puros de datas, metas incompletas, roles, ganho/dedupe/unidades,
  SQL/SAL, pacing, erro, paginação limitada, cancelamento e cache. Renderização
  React sem navegador valida conteúdo, acesso, falha e período fora da missão.
- Execução do **loader novo** em 07/10: três SELECTs CRM sequenciais HTTP 200;
  tempos observados 246/67/96ms. Sem dados individuais impressos/persistidos.
  Mídia não foi validada em sessão autenticada nesta execução; isso permanece
  pendente de QA com Gabriel. Não interpretar leitura anônima vazia como zero.
- Resposta rápida e menor quantidade de linhas não provam custo interno da
  view nem ausência de impacto concorrente. Não há acesso às métricas internas
  do banco; nenhum teste de estresse foi feito em produção.
- Publicação somente após revisão/merge de Gabriel. Depois conferir deploy,
  prints da página e disponibilidade de Vendas. Se houver regressão, reverter
  este PR pelo mesmo fluxo, sem mexer no banco.

Não abrir dashboard automaticamente. QA visual/autenticado por prints,
conforme orientação de Gabriel.
