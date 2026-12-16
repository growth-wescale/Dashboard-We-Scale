# Prévia de gastos de WhatsApp

A página local fica em /gastos-whatsapp, com VITE_PREVIA_WHATSAPP=true no build. O servidor da prévia aceita apenas sessão ativa com acesso total. Os dados agregados ficam fora do repositório e da pasta pública. A fotografia contém datas, marcas/contas, modelos e volumes agregados, sem destinatários ou textos de mensagens.

Gere a fotografia antes de iniciar a prévia. Informe o intervalo desejado e use a mesma localização de arquivo no servidor e no preparo.

    python3 -B server/whatsapp_previa/prepare.py 2026-09-01 2026-11-09 --destino /caminho/privado/resumo.json
    WESCALE_WHATSAPP_SNAPSHOT=/caminho/privado/resumo.json python3 -B server/marketing_mensal_previa/preview.py

## Fontes e atribuição

Consumo e custo medidos na ouro.vw_whatsapp_custo_rd, com o mesmo critério do modelo 228 do Metabase: somente métrica coberta com recibo válido. Enviadas/entregues pertencem à família delivery; preço vem da família pricing. A página exibe o subtotal observado e a cobertura de cada conta. O custo fica indisponível se há volume positivo sem tarifa. Os dias de consumo são de Brasília.

Medições de templates usam o catálogo e os snapshots da Meta. Os produtos são séries de medição, e podem espelhar o mesmo template/dia. A chave canônica é conta, template e dia UTC: cada métrica só é aceita uma vez se as séries concordam. Se divergem, o valor daquela métrica fica desconhecido. Usar a última observação do intervalo, sem somar snapshots, máximos de leitura ou preços de conta com preços de evento. A consulta ampla da visão ouro.vw_whatsapp_template_dia excedeu o tempo disponível. A consulta da prévia restringe as medições da origem aos modelos identificados. O detalhamento do evento apresenta uma **projeção**: entregas × tarifa RD pós-paga Brasil para a categoria do modelo, assumindo que todas essas entregas são tarifáveis no Brasil. País, gratuidade e cobrança do disparo individual não são comprovados por esse cálculo.

A família live_btg identifica chamadas de outubro. Para a edição 03/11, o material operacional no ClickUp (tarefa 1dfdzjeamgx) e os nomes live0311 identificam a edição. O convite passou de BTG a Diretores; o nome do modelo sozinho não determina qual versão do texto recebeu cada destinatário. Modelos genéricos de cadência ou disparo não são classificados como ativações sem vínculo.

## Finalidade dos envios

O total é sempre a soma de envios observados na ouro por conta/dia BRT. A divisão considera modelos de evento explícitos e modelos da régua com o padrão documentado de passo, marca da própria conta e versão (m1, c1, c2, t04–t10). Atribuição pelo modelo não é confirmação de execução individual pelo catálogo de campanhas do RD. Ativações ambíguas continuam a classificar.

Em outubro de 2026, a conciliação aprovada acrescenta 127 vínculos de conta, modelo e dia UTC. A lista em eventos.sql restringe cada vínculo aos dias revisados. As quantidades são lidas dos mesmos recibos que os demais modelos. Inclui as chamadas da live BTG, os webinars B2Case e Lisô, os convites Beauty, os disparos de Partner e Legacy e a régua E1/E3 na conta We Scale.

Para cada filtro, só atribuímos volumes de modelos cuja janela UTC está inteiramente contida no intervalo BRT e cujos dois dias locais têm cobertura de entrega completa. Cada bloco de janelas consecutivas precisa caber no volume observado da mesma conta e marca, respeitando os dois dias de cada janela. Blocos incompatíveis ficam pendentes. O saldo é total observado menos rotina identificada menos eventos identificados. Reagrupar em intervalos separados pode mudar a parte identificada nas bordas, mantendo o mesmo total de envios. Uma conta sem observações apresenta traço. A origem é agregada e não expõe um ID por mensagem.

## Proposta de tabela para o Metabase

Criar futuramente uma leitura dedicada, por exemplo ouro.vw_whatsapp_disparo_campanha. Fonte: GET /v1/campaigns paginado e GET /v1/campaigns/{campaign_id} (detalhe com estatísticas agregadas). O conector atual da We Scale retornou 403 FORBIDDEN na listagem em 09/11. A réplica atual contém employees, reports_chatbots e reports_operators e não expõe a lista de campanhas. Habilitar leitura desse recurso com o TI ou importar uma exportação agregada da operação.

| Campo | Contrato proposto |
|---|---|
| conta_rd, campanha_id, nome_campanha | Chave original por conta + ID. Nomes podem se repetir ou mudar. |
| evento_id, evento_nome, regra_atribuicao | Relacionar o nome confirmado e/ou ID do disparo à edição da live ou ativação. Manter casos ambíguos pendentes. |
| waba_id, marca, template_id, produto | Vínculo comprovado com integração/modelo no detalhe. Preservar registros sem vínculo. |
| disparado_em, dia_brt, status | Data real de envio. Agendado, cancelado e enviado são situações distintas. |
| enviados, entregues, lidos, erros | Totais do detalhe daquela campanha. Campos ausentes ficam nulos. Guardar medição e cobertura. |
| observado_em, recibo_id, cobertura | Guardar histórico de recibos na bronze e última observação por ID na prata. Uma linha por campanha na ouro. |
| custo_projetado_brl, base_calculo, tarifa_id | Disponível com evidência da tarifa, categoria e quantidade aplicável. Receita de cobrança real/fatura separada. |

Indicadores por evento devem agregar campanhas únicas. A evolucão de contadores cumulativos da mesma campanha não é um novo disparo. Se a fonte só informar totais cumulativos, não distribuí-los em dias fictícios. Não multiplicar custo diário por um join de várias campanhas na mesma conta/dia. Validar a soma de campanhas, cobertura e saldo sem atribuição independentemente do custo total da conta.

Referências: https://developers.rdstation.com/reference/conversas-v2-list-v1-campaigns e https://developers.rdstation.com/reference/conversas-v2-get-v1-campaign-by-id.

## Prévia somente de campanhas — 27/11/2026 (não publicada)

`VITE_PREVIA_WHATSAPP_CAMPANHAS=true` seleciona a nova tela somente em localhost/127.0.0.1. A rota autenticada `/api/previa-whatsapp-campanhas/v1/resumo` lê uma fotografia privada indicada por `WESCALE_WHATSAPP_CAMPANHAS_SNAPSHOT`. Ausência da fotografia é erro de fonte, nunca retorno vazio/zero. O gateway e a página de produção continuam inalterados.

Na prévia v3, as métricas vêm da **ouro**; RD Conversas no navegador serve somente para confirmar identificação. Testes têm custo e entram no total de campanhas, com subtotal e lista separados. Mensagens de rotina e modelos sem vínculo não entram como campanhas. Contadores cumulativos são substituídos pela última observação por conta/ID; produtos de medição sobrepostos nunca são somados.

`campanhas.py` prepara a leitura direta de `ouro.vw_whatsapp_template_dia` e a marca por `ouro.vw_whatsapp_custo_rd`. Não lê fichas do navegador. A ouro consultada ainda não expõe conta/ID de campanha RD e o vínculo com modelo/data. Portanto o adaptador **não transforma modelos em campanhas**: deixa as medições em pendências e o catálogo incompleto. A tela e o contrato estão preparados; preenchimento integral e QA com métricas reais de campanhas ainda dependem dessa relação na ouro. Não importar o inventário de confirmação como fonte alternativa.

Na confirmação da interface, 156 opções e 156 fichas/IDs distintos foram lidos, incluindo 31 nomes com teste. Há 37 fichas com envio/conclusão em novembro, sete com teste no nome. O nome sozinho não classifica os demais automaticamente como não testes. “Envio concluído em” não comprova o início do disparo. Evidências privadas agregadas em `outputs/audits/whatsapp-campanhas-20261127.local/`; sem destinatários. O inventário do RD permanece separado dos dados da prévia.

### Leitura paginada de modelos em 14/12/2026

    export WESCALE_WHATSAPP_CAMPANHAS_SNAPSHOT="$HOME/.cache/wescale/previa-whatsapp/campanhas-20261101-20261214.json"
    python3 -B server/whatsapp_previa/campanhas.py 2026-11-01 2026-12-14 --destino "$WESCALE_WHATSAPP_CAMPANHAS_SNAPSHOT"

O preparo lê até 1.500 linhas por página, em ordem de dia UTC, conta, modelo e produto. Confere o total calculado antes do limite e a última observação entre páginas. Páginas incompletas, chaves repetidas e JSON inválido interrompem a geração antes da troca da fotografia.

A lista de pendências usa os dias do filtro. Os cliques observados somam links e respostas rápidas, excluindo a repetição de cliques únicos. Produtos sobrepostos devem concordar por tipo de botão. Dias sem medição confiável permanecem sem valor e a tabela informa a cobertura parcial. Envios e entregas com divergência ficam indisponíveis no recorte afetado. Os cartões continuam exclusivos de campanhas identificadas.

### Interações por modelo em 15/12/2026

Use o mesmo comando com a nova data final e um novo arquivo. A prévia resolve os nomes pelo histórico de catálogos da ouro desde o início da janela, por conta e ID. Nomes ambíguos mantêm o ID. Os subtotais de links e respostas rápidas indicam a cobertura em dias por modelo e conta. Não representam pessoas únicas. A tela não recebe telefones ou relatórios individuais.

Para atribuir um clique ao disparo, a ouro precisa relacionar a conta, campanha, modelo, mensagem e data efetiva. Separar o total de cliques por contato de um histórico de eventos. Quando a fonte só oferece o total cumulativo por contato e campanha, usar a última leitura dessa chave, sem inventar horário de clique. Restringir a identificação individual a um fluxo autorizado separado da página agregada.

### Disparos de WhatsApp · alternativa local RD por ID conhecido · 16/12/2026

A prévia de validação da API v4 fica separada do contrato v3 da ouro. Nunca misturar as duas bases. A flag de campanhas exige localhost e o servidor só seleciona o RD quando ambas as variáveis privadas de inventário e relatórios estão definidas. O gateway de produção continua na ouro. Não publicar o cache, o inventário ou contatos. Não ligar os endpoints de contatos em produção sem autorização específica.

- Inventário externo por conta, lista JSON de pares id e nome obtida na consulta de campanhas. A coleta limita a rede ao host oficial e aos dois GETs de relatório por ID e cadastro por telefone. O token RD_CONVERSAS_TOKEN pertence apenas ao processo de coleta. Preservar perfis, pastas e IDs separados por conta. A API de lista e detalhe v1 retornou 403.
- Rodar `python3 -B server/whatsapp_previa/relatorios_rd.py "$WESCALE_RD_INVENTARIO" --pasta "$WESCALE_RD_RELATORIOS"`. Usar uma pasta privada nova por coleta fora de Git e da pasta servida. Usar --retomar só para continuar a mesma leitura, sem atualizar registros já coletados.
- Totais e complementação opcional dos e-mails via `python3 -B server/whatsapp_previa/disparos.py "$WESCALE_RD_INVENTARIO" --pasta "$WESCALE_RD_RELATORIOS" --emails`. Sem --emails, apenas sumariza os arquivos. E-mail só com ID e telefone idênticos. Renovar com nova pasta para refletir cliques e alterações de status.
- Compilar com VITE_PREVIA_WHATSAPP_CAMPANHAS=true. Iniciar `python3 -B server/marketing_mensal_previa/preview.py` com as duas variáveis de caminhos acima e WESCALE_PREVIA_DIST apontando para a saída do build. WESCALE_RD_OPERADOR no servidor identifica um único e-mail confirmado com acesso total para o detalhe nominal. Sem operador, contato bloqueado. A rota de resumo nunca envia cadastros. A consulta individual e o CSV exigem seleção de disparos. Dados protegidos devem permanecer no ambiente restrito. Não usar o relatório como autorização para contato.
- A base é a quantidade de registros processados no relatório v4. Enviadas somam sent, delivered e read. Entregues somam delivered e read. Falhas ficam à parte mesmo quando têm ID de mensagem. Custo estimado = enviadas × R$ 0,45, incluindo testes. Não representa a fatura do RD. Taxas de envio, entrega e leitura dividem por base, enviadas e entregues, respectivamente. CTR usa registros entregues com clique em URL sobre entregues. Cliques totais incluem ocorrências com status divergente. Avaliar separadamente respostas sem URL.
- Data de processamento em Brasília, sem inferir hora do clique. Relatórios sem data ou com mais de um dia vão para pendências para evitar atribuição arbitrária. Nome de campanha orienta marca, tema e identificação de testes e aprovações. Classificação provisória até o vínculo oficial. A revisão retém cliques sem entrega, telefones incompletos e telefones que também clicaram em teste. O CSV deduplica por telefone dentro da seleção e mantém o nome do contato informado na campanha elegível mais recente. Quando faltam ID ou telefone coincidentes, o e-mail fica em branco. O total de cliques e a quantidade de registros por campanha precisam coincidir com os do resumo antes de exibir a lista. Revalidar permissões, bloqueios e descadastros antes de qualquer reuso.
