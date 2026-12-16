# Leitura de Gastos de WhatsApp

`POST /api/whatsapp-ouro/v1/resumo` recebe um objeto vazio e a sessão de Marketing. O gateway revalida sessão, registro ativo e permissão de leitura. Administradores têm acesso automático. Os demais precisam de `aba.gastos-whatsapp` e acesso a todas as marcas. A regra é reavaliada em cada leitura. O contrato versão 2 é o mesmo da prévia. As linhas de cobertura sem medição mantêm os campos nulos.

A cada hora o serviço lê, por mês desde setembro de 2026, as funções `ouro.dashboard_whatsapp_contas` e `ouro.dashboard_whatsapp_eventos` numa única transação somente leitura. A fotografia é substituída após a leitura completa. Uma falha provoca nova tentativa após um minuto. O serviço recusa fotografias com mais de duas horas. A data da consulta e a última observação válida de cada marca têm significados distintos.

`schema.py` gera a instalação inicial em transação usando os SELECTs versionados de `whatsapp_previa`. O proprietário das funções é uma role sem login. A credencial do serviço tem EXECUTE nas duas funções. O provisionamento do login e da senha é externo ao repositório. Guarde a configuração e o certificado em diretório privado do servidor. A conexão exige TLS com verificação do nome do servidor. A configuração usa as chaves `supabase_url`, `supabase_anon_key` e `postgres` seguindo o gateway mensal.

O compose usa a imagem Python/psycopg homologada, a rede interna do dashboard e o proxy HTTPS. A opção `VITE_WHATSAPP_OURO_ENABLED=true` habilita o menu e a rota no build de produção. O modo de prévia continua disponível em localhost. Para retirar a página, desative a opção de build e publique pelo fluxo do repositório.

## Aberturas e cliques por evento

Aberturas usam a última contagem de mensagens lidas da janela UTC. Cliques somam os contadores de botões de URL e resposta rápida. O contador de cliques únicos em URL sobrepõe o de URL e é excluído. A unidade de consolidação é conta, modelo e dia; produtos espelhados precisam concordar. Campo ausente, tipo desconhecido ou conflito fica indisponível. Quando apenas parte dos modelos tem medição, a linha do evento informa o subtotal observado e sua cobertura.

Na instalação existente, `python3 -B server/whatsapp_ouro/schema.py --atualizar-eventos` emite a substituição restrita à função de eventos, preservando seu proprietário e grants. O gateway deve usar o `whatsapp_previa/prepare.py` da mesma revisão. Clientes aceitam fotografias anteriores que ainda não tenham cliques.

## Disparos por campanha

A flag VITE_DISPAROS_WHATSAPP_ENABLED seleciona o histórico por campanha. A prévia explícita em localhost continua independente. O serviço de consumo da ouro continua intacto. As duas bases têm escopos distintos e seus custos não devem ser somados.

A pipeline da main instala o serviço separado com deploy-disparos.sh antes de publicar a interface. Usa a imagem Python já homologada e a rede dashboard_default, sem portas no host. O lote fica fora do repositório, do runner e da raiz web em /opt/dashboard-disparos/private/base.json, modo 0400, UID 16463. A pasta privada tem modo 0500. O serviço não recebe chave do RD nem conexão ao DW.

O lote é uma atualização manual. Para renová-lo, gerar em ambiente restrito o resumo completo com resumo_rd e os contatos de IDs de tipo Disparo com cliques por contatos_rd, preservando a ordem do inventário. Validar com disparos_api.validar. A estrutura contém resumo, contatos e settings (supabase_url, supabase_anon_key pública e operador como SHA-256 hexadecimal do e-mail confirmado em minúsculas). Substituir o lote de forma atômica com as mesmas permissões e executar a pipeline revisada. O identificador da versão muda com o conteúdo. A data na tela é a última coleta do lote. Novos IDs ainda exigem conferência do inventário.

O resumo exige acesso ao consolidado. Contatos exigem ainda acesso total e o operador verificado em cada pedido. O CSV é gerado no navegador e exclui linhas em revisão. Após o deploy conferir as duas recusas HTTP 401 sem sessão, os totais na sessão autorizada e o CSV contra a prévia. Para voltar à página da ouro, reverter por PR a flag e a etapa de ativação, e interromper o serviço separado via pipeline se necessário.
