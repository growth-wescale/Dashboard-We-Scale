# Relatório "Clara × bot" — desenho

> **Atualização 18/12/2026 (Junior):** data de corte = dia em que a Clara entrou em produção na marca (TI): Eletrovias 02/12, Inpot 04/12, Lisô Laser 04/12, B2Case 05/12, Viva 15/12, Oral Unic 15/12, sem transição. Substitui as datas de 5.3 e o início da Clara em 15/12 de 5.11; a janela da decisão vai do corte de cada marca a 08/02. Termômetro em 04/12. A data de corte de cada marca aparece na página.

Data: 17/12/2026 · Pedido do Junior · Área: Vendas › Relatórios

## 1. Intenção

Em dezembro de 2026 o primeiro atendimento dos leads no WhatsApp trocou de dono:
saiu o bot de cada marca (template da cadência + fluxo do RD Conversas) e entrou a
**Clara**, a IA do TI. O trabalho da Clara é conhecer o lead, confirmar o que ele pôs
no formulário (onde quer montar, prazo, por que se interessou) e marcar uma **ligação
de 5 minutos com o SDR**.

O relatório existe para **uma decisão: a Clara fica ou volta o bot**. A decisão é
**uma só para todas as marcas**, e a régua do Junior é que a Clara só fica se for
**claramente melhor** que o bot. O relatório fica fixo na aba Relatórios para ninguém
precisar puxar a análise de novo.

## 2. Objetivos, não objetivos, anti-objetivos

**Objetivos**
- Um veredito único (todas as marcas juntas): *Melhor*, *Pior* ou *Ainda não dá para dizer*.
- O veredito só diz "melhor" quando a diferença não pode ser acaso (ver 5.6).
- Mostrar quanto falta (em leads) para o veredito sair, enquanto não sai.
- Detalhe por marca e semana a semana, e o caminho da Clara (abertura → hand-off /
  ligação marcada → SQL), para explicar o resultado.

**Não objetivos**
- Tempo ou custo economizado do SDR e custo da IA (o Junior não pôs na decisão).
- Comparar versões do texto da Clara entre si (as versões aparecem só como marcas no gráfico).
- Veredito por marca (é informação de apoio, não decide nada).
- Prospecção Ativa (a Clara só atende Inbound).

**Anti-objetivos (o relatório falhou se…)**
- Mostra "Clara melhor" por uma diferença que é ruído (ex.: 1 SQL a mais numa marca de 4 leads).
- Pune a Clara por lead recente que ainda não teve tempo de agendar.
- Credita à Clara (ou ao bot) o efeito de dezembro, de LP nova ou de mudança no mix de marcas.
- Os números não batem com a Visão Macro quando a regra é a mesma.

## 3. Restrições e fatos do ambiente (medidos em 17/12/2026)

- **Quem abriu a conversa fica gravado por negócio** em `cadencia.disparos`: quando a
  Clara fica com a abertura, o 1º template vira `status = 'pulado'` com motivo contendo
  "Clara" ("A abertura pertence à Clara…", "…Clara B2Case…", "…Clara Viva…", "LP16 A
  abertura pertence à Clara…"). Abertura pelo bot = template enviado (`status = 'enviado'`).
  O schema `cadencia` não é lido pelo navegador (role anon): precisa de view em `public`.
- **A troca não foi limpa:**
  - Eletrovias: ligada em 02/12 15h37, mas os leads da LP de 02/12 a 08/12 ~14h20 ficaram
    sem cadência nenhuma (bug do Ingresso, corrigido pelo TI). Esses leads não servem para nenhum lado.
  - Inpot 04/12; B2Case 04–05/12; Lisô 04/12 no fluxo, 1ª abertura da Clara em 09/12;
    Viva tinha uma "Clara Viva" própria desde 05/12 (poucas aberturas) e a Clara única desde 15/12;
    Oral Unic 15/12. Odonto Legacy não tem Clara.
  - Mesmo depois do corte, parte dos leads abriu pelo bot (ex.: Inpot, contato que já existia
    no RD Conversas). Em 09/12 a Clara não abriu os testes.
  - O texto da Clara mudou em 08/12, 10/12 (abertura corrigida em 09/12 19h36) e 15/12.
- **Períodos sem bot no "antes":** Lisô sem WhatsApp do bot de 27/10 a 05/11 (motivo
  "marca nao liberada em disparo_controle"); Odonto Legacy de 05/11 a 18/11.
- **Rastro próprio da Clara** em `db_tarefas_sdr` (RLS só para `authenticated`; ler por view):
  tarefas "Ligação [MARCA] agendada por IA | …" e "Hand-off Clara (IA) > Humano: [MOTIVO]"
  (33 de cada de 09 a 16/12).
- **Volume:** novos negócios Inbound das 6 marcas com Clara caíram de ~400/semana (nov) para
  ~100/semana (dez). Em dez até 16/12: Eletrovias 109 MQL, Inpot 34, Oral Unic 31, Viva 24,
  B2Case 5, Lisô 4.
- **Variação natural do bot é grande:** Eletrovias, MQL → SQL em 7 dias, por semana de MQL,
  de set a nov: entre 6,7% e 20,5%, com 70 a 290 leads por semana. Isso é mais que o acaso de
  sorteio explica; o cálculo de confiança precisa contar essa variação (ver 5.6).
- **Contato Efetivo e Interesse Reunião não comparam:** o bot movia a etapa por webhook a
  qualquer resposta; a Clara move por outra regra (e por dias não moveu). Só o que vem do
  funil do Closer em diante é medido igual nos dois casos.
- **SQL tem trava:** "Reunião Agendada SQL" só conta no funil do Closer (e, para Odonto
  Legacy, na Reunião Agendada do próprio funil): `idsEtapaObrigatoria` em `metrics.ts`,
  sobre os eventos de `vw_funil_etapas_v2` (base ao vivo `dash_etapas`).
- Padrão existente a seguir: relatório da marca (`src/pages/RelatorioMarca.tsx`,
  `src/lib/relatorioMarca.ts`), rota `/relatorios/:slug`, cartão em `src/pages/Relatorios.tsx`,
  permissão `aba.relatorios`.
- Pasta no OneDrive: build e testes em cópia fora dele (CLAUDE.md, seção 7).

## 4. Abordagens consideradas

| | Como | A favor | Contra |
|---|---|---|---|
| **A (escolhida)** | Página no dashboard, contas na tela, como o relatório da Odonto Legacy. Usa as bases ao vivo + uma view nova "quem abriu". Datas de corte numa constante no código. | Bate com o dashboard, atualiza a cada minuto, padrão já existe, conta testável. | Mudar data de corte = publicar de novo (6 datas, quase não mudam). |
| B | View/RPC no banco entrega o veredito pronto. | Reaproveitável por n8n/e-mail. | Estatística em SQL difícil de testar; regra em dois lugares; ninguém mais usa. |
| C | A + datas editáveis pela tela. | Junior muda sem publicar. | Tela, gravação e permissão para mudar 6 datas uma vez. |

Descartados: painel no Metabase (números do DW do TI não batem com o dashboard; depende
do TI) e HTML gerado periodicamente (é o "ficar puxando" que o Junior não quer).

**Junior escolheu A em 17/12/2026.**

## 5. O desenho

### 5.1 Quem entra na conta (a unidade é o negócio)

Negócio de `vw_funil_vendas` (base `dash_vendas`) que cumpre **tudo**:
- `origem_comercial = 'Inbound'` e marca entre as 6 com Clara: Eletrovias, Inpot, Lisô Laser,
  B2Case, Viva, Oral Unic (Odonto Legacy entra só no termômetro, 5.7);
- **lead novo**: ciclo 1 (`ciclo = 1`, sem resgate) e **sem nenhum negócio do mesmo e-mail ou
  telefone nos 12 meses antes do MQL** (qualquer marca, funil ou status; janela fixa para setembro
  e dezembro terem o mesmo tanto de histórico; telefone pela chave DDD + 8 últimos
  dígitos, `distribuicao_tel_chave`, sobre `deal_contatos`). Não usar a marca de reconversão de
  `distribuicao_atribuicao`: ela só existe desde 28/10 (o "antes" de setembro ficaria sem filtro)
  e pesa muito mais em dezembro (21% dos negócios) que em novembro (6%);
- não perdido como "Duplicado" (`ehDuplicado`, mesma regra do relatório da marca) nem teste
  (`status_atual = 'Encerrado (teste)'`, motivo "Registro de teste", marca "Teste");
- tem `data_novo_mql`.

*Chamada minha:* só lead novo dos dois lados, porque a Clara não abre quem já tem contato no
RD Conversas; misturar reconversões só de um lado distorce a comparação.

### 5.2 Os dois grupos

- **Bot**: MQL **antes** do fim do bot da marca e abertura pelo bot (algum template de abertura
  da cadência com `status = 'enviado'`, sem marca de Clara).
- **Clara**: MQL **a partir** do início da Clara na marca e abertura da Clara (motivo com "Clara").
- **Fora do veredito, mas contados e mostrados:**
  - depois do corte, abertos pelo bot ("não passaram pela Clara");
  - sem abertura nenhuma (marca fora do disparo, sem telefone, sem cadência, erro de envio);
  - MQL dentro do período de transição da marca.

*Chamada minha:* o veredito mede a Clara pelos leads que ela de fato atendeu. Quantos leads
o roteamento deixou de mandar para ela aparece em linha própria (é problema do fluxo do TI,
não da conversa).

### 5.3 Datas de corte

Constante no código (`src/constants/claraCortes.ts`), por marca:
`{ marca, fimBot, inicioClara }` com data e hora (Brasília). MQL entre `fimBot` e `inicioClara`
= transição, fora da conta. Valores iniciais tirados do banco; o Junior confirma com as datas
do Maicon e eu atualizo:

| Marca | fimBot | inicioClara | Observação |
|---|---|---|---|
| Eletrovias | 02/12 15h37 | 15/12 | leads da LP de 02 a 08/12 ficaram sem cadência |
| Inpot | 04/12 04h22 | 15/12 | |
| Lisô Laser | 04/12 23h02 | 15/12 | 1ª abertura da Clara só em 09/12 |
| B2Case | 04/12 23h54 | 15/12 | |
| Viva | 05/12 00h40 | 15/12 | "Clara Viva" própria de 05 a 14/12 |
| Oral Unic | 15/12 (hora a confirmar) | 15/12 | |

O `inicioClara` é a versão de referência (5.11). Os `fimBot` vêm do fluxo de Ingresso do TI e
serão conferidos com as datas do Maicon.

Com a versão de referência em 15/12, a transição cobre de sobra o bug do Ingresso (02 a 08/12),
que também podia tirar a régua de ligações de Inpot e Lisô.

Como o grupo depende de quem abriu, um corte um pouco errado só move poucos leads entre
"grupo" e "fora do veredito"; não troca lead de lado.

Na mesma constante, as **versões da Clara** para marcar no gráfico: 08/12 (prompt comum +
fichas), 09/12 19h36 (abertura corrigida) / 10/12 (texto v4), 15/12 (v5 + Oral Unic e Viva).

### 5.4 Janela do "antes"

Bot = MQL nos **90 dias antes do `fimBot` da marca**. *Chamada minha:* 90 dias dão volume
para o veredito sair mais cedo e cobrem set–nov; mais que isso pega funis e LPs muito diferentes.
**Exceção Eletrovias:** o "antes" começa no início da R1 em LIVE (início de novembro; data exata
pela 1ª sessão em `vw_reuniao_live`), porque a LIVE mudou a forma de agendar e de registrar o
Diagnóstico e continua valendo no período da Clara. Novembro tem ~1.000 MQL da Eletrovias, volume
de sobra.
Períodos sem bot (Lisô 27/10–05/11) caem sozinhos, porque ninguém abriu pelo bot.

### 5.5 As réguas

- **Principal — SQL em até 7 dias:** o negócio teve "Reunião Agendada SQL" (com a trava do
  funil do Closer, 3) em até 7 dias corridos depois do `data_novo_mql`.
- **Trava — reunião realizada em até 21 dias:** teve Diagnóstico (`data_reuniao_realizada`) em
  até 21 dias do MQL.
- **Maturação:** só entra no denominador de cada régua o lead cujo MQL tem pelo menos 7 (ou 21)
  dias. Os mais novos aparecem como "ainda amadurecendo", com quantos são.
- **Apoio (sem peso no veredito):** no-show sobre SQL, tempo mediano MQL → SQL.

*Chamadas minhas:* 7 dias porque a ligação de 5 min e o agendamento acontecem nos primeiros
dias (mediana MQL → SQL ~1 dia); 21 dias para a reunião porque o Closer agenda para a semana
seguinte ou a outra.

### 5.6 O veredito

1. **Diferença ajustada pelo mix de marca e canal:** o grupo de comparação é marca × canal de
   entrada (formulário nativo da Meta, página/LP, outro — derivado de `utm_source`/`utm_medium`,
   que existem nos dois períodos). Em cada grupo, taxa Clara − taxa bot; o total é a média dessas
   diferenças **ponderada pelo nº de leads da Clara em cada grupo**. Assim, se a Clara pegou mais
   Eletrovias (que converte mais) ou mais LP do que o bot pegava, isso não vira mérito dela.
   Grupo sem lead da Clara amadurecido não entra no total. *Chamada minha.*
2. **Confiança contando a variação semanal** (*chamada minha*): a Clara tem poucas semanas, então
   sortear semanas dela não mede nada. Em vez disso, mede-se no bot o quanto as taxas semanais
   oscilam além do acaso de sorteio (fator de sobredispersão por marca, sobre as semanas do
   "antes") e aplica-se esse mesmo fator à incerteza dos dois lados. Assim a oscilação de 7% a
   20% que o bot teve semana a semana entra na faixa de confiança da Clara também.
   **Nenhum veredito antes de 4 semanas de MQL da Clara amadurecidas** (somando as marcas): até
   lá, a tela diz "ainda não dá para dizer" e mostra a data em que as 4 semanas fecham.
3. **Leitura:**
   - **Melhor:** limite inferior do intervalo unilateral de 90% da diferença de SQL > 0
     (chance de ser acaso menor que 1 em 10) **e** a reunião realizada não é claramente pior
     (limite superior da diferença de reunião ≥ 0).
   - **Pior:** limite superior do intervalo unilateral de 90% da diferença de SQL < 0.
   - **Atenção:** SQL claramente melhor, mas reunião realizada claramente pior.
   - **Ainda não dá para dizer:** o resto.
4. **Quanto falta:** dias até a data da decisão (5.11) e, se a diferença observada é positiva,
   se ela bastaria na data mantendo a diferença, a variação e o ritmo de leads atuais ("no ritmo
   atual, dá para concluir em 16/02" ou "no ritmo atual, nem em 16/02 vai dar para afirmar").
   Se a diferença é zero ou negativa, "a Clara ainda não está à frente".

*Chamadas minhas:* 90% unilateral cumpre o "menos que 1 em 10" combinado na conversa. A
variação semanal deixa o veredito mais lento do que a conta de 17/12 sugeriu (6 semanas na
Eletrovias), e é o certo para a régua "claramente melhor".

**Limite que o relatório não resolve (escrito em "Como ler"):** a LP nova da Eletrovias entrou no
mesmo dia da Clara (02/12). O ajuste por canal separa LP de formulário nativo, mas não separa LP
velha de LP nova. Na tela, o detalhe por canal mostra a diferença só no formulário nativo, que não
mudou, para servir de conferência.

### 5.7 Termômetro do mês (Odonto Legacy)

Odonto Legacy não tem Clara. Mostrar a taxa de SQL em 7 dias dela antes e depois de 04/12
(mesmas regras de 5.1, 5.4 e 5.5, abertura pelo bot) como **contexto**: se ela também subiu
ou caiu, parte do movimento é dezembro. Não entra no veredito. Avisar na tela que é um
termômetro fraco (funil diferente, conversão de 2% a 6%, pouco volume).

### 5.8 A página (de cima para baixo)

Rota `/relatorios/clara` (guia própria, sem menu, mesma permissão `aba.relatorios`), cartão
"Clara × bot" na seção "Relatórios do dashboard" de `Relatorios.tsx`. Visual do relatório da
marca. Esboço:

```
Clara × bot · atualizado 17/12 14h32
┌──────────────────────────────────────────────────────────┐
│ PARCIAL · faltam 61 dias para a decisão (16/02)          │
│ SQL em 7 dias: Clara 16,8% × bot 12,9%  (+3,9 pontos)    │
│ faixa de confiança: −2,1 a +9,6 pontos                   │
│ 212 leads da Clara · 3.140 do bot · faltam ~180 (≈6 sem) │
└──────────────────────────────────────────────────────────┘
[ SQL em 7 dias | reunião realizada em 21 dias | no-show | tempo até o SQL ]   bot × Clara

Por marca        corte   leads bot/Clara   SQL 7d bot/Clara   diferença   situação
Eletrovias       02/12   1.980 / 140       13,7% / 19,3%      +5,6        ok
Lisô Laser       04/12     280 / 6          2,1% / —           —          pouco dado
…

Semana a semana (SQL em 7 dias, por semana do MQL)   — linha bot | linha Clara | marcas das versões

O caminho da Clara
  abriu 212 → hand-off 33 (por motivo) · ligação marcada 33 → SQL 28
  depois do corte, não passaram pela Clara: 31 (bot 22 · sem abertura 9)

Termômetro do mês: Odonto Legacy 3,1% → 4,0% (sem Clara)

Como ler · regras
```

Números do esboço são ilustrativos.

1. **Veredito** (cartão grande): palavra do veredito, taxas dos dois lados, diferença e faixa,
   leads de cada lado, quanto falta.
2. **Réguas lado a lado:** SQL 7d, reunião 21d (com selo "trava"), no-show e tempo até o SQL.
3. **Por marca:** corte, leads, taxas, diferença; "pouco dado" quando a marca tem menos de 30
   leads amadurecidos da Clara (*chamada minha*). Sem veredito por marca.
4. **Semana a semana:** taxa de SQL 7d por semana de MQL, bot e Clara, com linha vertical em
   cada versão da Clara. Semanas não amadurecidas tracejadas.
5. **O caminho da Clara:** leads que ela abriu → hand-off (com motivo, do título da tarefa) e
   ligação marcada por IA → SQL; e a linha dos leads depois do corte que não passaram por ela.
6. **Termômetro** (5.7).
7. **Como ler:** as regras desta seção em português simples (quem entra, réguas, o que é
   "claramente melhor", por que Contato Efetivo não aparece).

Cada número de contagem abre a lista dos negócios (padrão dos pop-ups de deal do dashboard).

### 5.9 Dados

- **View nova `public.vw_clara_lead`** (Supabase de Expansão), 1 linha por negócio que tem
  disparo de cadência ou tarefa da Clara:
  `id_deal, marca, aberto_por ('clara' | 'bot' | 'nenhum'), aberto_em, motivo_sem_abertura,
  tinha_negocio_antes, handoff_em, handoff_motivo, ligacao_ia_em`.
  Só metadado: nada de telefone, nome, texto de conversa ou anotação. Lida como role anon, igual
  às outras `vw_*`. Script em `docs/sql/2026-12-17-vw-clara-lead.sql`.
- **Bases ao vivo já existentes:** `useFunilVendas` (negócios) e `useFunilEventos` (eventos, para a
  trava do SQL).
- A view não entra no `dash_sincronizar` (é pequena e o relatório não precisa de ao vivo por
  minuto): o hook lê inteira com `buscarTodasPaginas` (ordem total) e cache em memória
  (`cacheConsulta`).

### 5.10 Código

- `src/constants/claraCortes.ts` — cortes, transições e versões (5.3).
- `src/lib/relatorioClara.ts` — puro e testado: grupos, réguas, maturação, diferença ajustada,
  bootstrap semeado, veredito, quanto falta, caminho da Clara, termômetro.
- `src/hooks/useClaraLeads.ts` — lê `vw_clara_lead`.
- `src/pages/RelatorioClara.tsx` — a página.
- `src/App.tsx` — rota estática `/relatorios/clara` antes de `/relatorios/:slug`.
- `src/pages/Relatorios.tsx` — cartão.
- CLAUDE.md — entrada no histórico e mapa de arquivos.

### 5.11 Versão de referência e data da decisão (decididos pelo Junior em 17/12)

- **Só conta a Clara da versão de 15/12** (a "repaginada" v5, que também trouxe Oral Unic e Viva).
  Em todas as marcas, `inicioClara` = 15/12 (hora exata da publicação da v5 a confirmar com o
  Maicon; até lá, 15/12 00h00). MQL entre o `fimBot` da marca e 15/12 fica fora do veredito
  (aparece só no gráfico semanal, com as versões antigas marcadas). Mudança futura no texto da
  Clara **não** zera a contagem; só o Junior pede isso (troca a data de referência na constante).
- **Data marcada para decidir:** a régua "1 em 10" vale para uma olhada só, na data. A decisão usa
  os MQL da Clara de **15/12/2026 a 08/02/2027 (8 semanas)**; com 7 dias de maturação, o veredito
  oficial sai em **16/02/2027**. Para a trava da reunião (21 dias), nessa data entram os MQL até
  26/01 (os amadurecidos).
- **Antes da data**, o cartão do veredito mostra **"Parcial"** em destaque, os números do momento
  e quantos dias faltam para 16/02. A palavra provisória (melhor/pior/não dá para dizer) só
  aparece depois de 4 semanas de MQL amadurecidas, em tamanho menor e sempre com "parcial".
- **A partir de 16/02**, o cartão mostra o veredito oficial calculado só com a janela fixa
  (15/12–08/02), congelado; os números correntes continuam logo abaixo, como acompanhamento.

## 6. Decidido pelo Junior

- Relatório fixo na aba Relatórios, comparando bot × Clara por data de corte de cada marca.
- Serve para decidir se a Clara fica. Uma decisão só para todas as marcas.
- Régua: a Clara tem que ser **claramente melhor**.
- Construir como página no dashboard (abordagem A).
- Só conta a Clara de 15/12 em diante; decisão em data marcada (5.11).
- As datas exatas vêm do Maicon (TI).

## 7. Deixado para quem constrói

- Biblioteca e estilo do gráfico semanal (seguir o que o dashboard já usa).
- Detalhes do bootstrap (desde que por blocos de semana, semeado e com 2.000 sorteios ou mais).
- Como identificar o "template de abertura" do bot por marca (códigos `d0`, `d0b`, `evd0`,
  `m1`, `oud0`, `vvd0`…); critério mínimo: 1º disparo do negócio, enviado nas primeiras 24 h.
- Layout fino da página e do celular.

## 8. Perguntas da revisão independente (17/12)

Resolvidas por mim (marcadas no texto como *chamada minha*): incerteza com poucas semanas de Clara
(fator de sobredispersão do bot + mínimo de 4 semanas, prazo em semanas); canal de entrada no
ajuste; transição que cobre o bug do Ingresso (resolvida de vez pela referência em 15/12); "antes" da
Eletrovias desde a LIVE; janela
de 12 meses para "lead novo".

Para o Junior (respondidas em 17/12, ver 5.11):
1. Quais versões da Clara contam no veredito → só a de 15/12.
2. Olhadas diárias → data marcada (16/02/2027).
