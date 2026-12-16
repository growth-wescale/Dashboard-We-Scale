#!/usr/bin/env bash
# Exclusivo do deploy revisado da main. O lote privado nunca passa pelo runner.
set -euo pipefail
tar -C server -czf - \
  whatsapp_ouro/{app.py,acesso.py,schema.py,disparos_api.py,compose.disparos.yml} \
  whatsapp_previa/prepare.py | \
  ssh -i ~/.ssh/deploy_key -o StrictHostKeyChecking=yes root@"$VPS_HOST" '
    set -eu
    cd /opt/dashboard-disparos
    test "$(stat -c %a:%u private/base.json)" = 400:16463
    mkdir -p app
    tar -C app -xzf -
    cd app
    chmod 755 whatsapp_ouro whatsapp_previa
    chmod 644 whatsapp_ouro/*.py whatsapp_previa/prepare.py
    DISPAROS_VERSION=$(sha256sum whatsapp_ouro/* whatsapp_previa/prepare.py ../private/base.json | sha256sum | cut -c1-32)
    export DISPAROS_VERSION
    docker compose -p dashboard-disparos -f whatsapp_ouro/compose.disparos.yml up -d --pull never --wait --wait-timeout 60
  '
# Aguarda a descoberta pelo proxy. Sem sessão, as duas rotas devem recusar.
for route in resumo contatos; do
  url="https://dashboard.srv1816822.hstgr.cloud/api/disparos-whatsapp/v1/$route"
  for tentativa in {1..6}; do
    status=$(curl -sS --max-time 10 -o /dev/null -w '%{http_code}' -X POST "$url" || true)
    if [[ "$status" == 401 ]]; then break; fi
    sleep 2
  done
  test "$status" = 401
done
