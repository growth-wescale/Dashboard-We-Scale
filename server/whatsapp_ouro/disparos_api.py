"""Leitura de lote fechado. Sem credenciais do RD nem conexão com o DW."""
from collections import Counter
import hashlib
import hmac
from http.server import ThreadingHTTPServer
import json
from pathlib import Path

from app import Error, Handler, autorizar

BASE = '/api/disparos-whatsapp/v1/'
ORIGIN = 'https://dashboard.srv1816822.hstgr.cloud'
FIELDS = set('id nome marca tipo grupo dia total enviados entregues lidos falhas cliques comClique revisar outros'.split())


def validar(base):
    resumo = base['resumo']
    rows = resumo['campanhas']
    if (set(resumo) != {'versao', 'fonte', 'gerado', 'campanhas', 'pendentes'}
            or resumo['versao'] != 4 or resumo['fonte'] != 'rd-v4' or resumo['pendentes']
            or not rows or any(set(r) != FIELDS for r in rows)
            or len({r['id'] for r in rows}) != len(rows)):
        raise ValueError('invalid_summary')
    oficiais = {r['id']: r for r in rows if r['tipo'] == 'Disparo' and r['cliques'] > 0}
    contagem, cliques = Counter(), Counter()
    for contato in base['contatos']:
        cid = contato['id']
        if cid not in oficiais or contato['cliques'] < 1:
            raise ValueError('invalid_audience')
        contagem[cid] += 1
        cliques[cid] += contato['cliques']
    if any((contagem[k], cliques[k]) != (r['comClique'], r['cliques']) for k, r in oficiais.items()):
        raise ValueError('incomplete_audience')
    return base


def consultar(base, recurso, body, token):
    settings = base['settings']
    user, access = autorizar(settings, token)
    email = (user.get('email') or '').strip().casefold()
    permitido = bool(access.get('acesso_total') is True and user.get('email_confirmed_at') and email
                     and hmac.compare_digest(hashlib.sha256(email.encode()).hexdigest(), settings['operador']))
    if recurso == 'resumo' and body == {}:
        return dict(base['resumo'], podeExportar=permitido)
    if recurso != 'contatos':
        raise Error(400, 'invalid_request')
    if not permitido:
        raise Error(403, 'access_denied')
    ids = body.get('ids') if isinstance(body, dict) else None
    if (not isinstance(ids, list) or not 1 <= len(ids) <= 200 or len(body) != 1
            or not all(isinstance(i, str) for i in ids) or len(set(ids)) != len(ids)):
        raise Error(400, 'invalid_selection')
    selecao = set(ids)
    contatos = [c for c in base['contatos'] if c['id'] in selecao]
    if {c['id'] for c in contatos} != selecao:
        raise Error(400, 'invalid_selection')
    return contatos


class Disparos(Handler):
    def do_GET(self):
        if self.path == '/health':
            return self.reply(200, {'ok': True})
        return self.reply(404, {'code': 'not_found'})

    def do_POST(self):
        if self.path not in (BASE + 'resumo', BASE + 'contatos'):
            return self.reply(404, {'code': 'not_found'})
        try:
            auth = self.headers.get('Authorization', '')
            if not auth.startswith('Bearer '):
                raise Error(401, 'session_required')
            if self.headers.get('Origin') != ORIGIN:
                raise Error(403, 'invalid_origin')
            size = int(self.headers.get('Content-Length', '0'))
            if self.headers.get('Content-Type', '').split(';')[0] != 'application/json' or not 0 < size <= 8192:
                raise Error(400, 'invalid_request')
            body = json.loads(self.rfile.read(size))
            data = consultar(self.server.base, self.path[len(BASE):], body, auth[7:])
        except Error as exc:
            return self.reply(exc.status, {'code': exc.code})
        except (ValueError, RecursionError):
            return self.reply(400, {'code': 'invalid_request'})
        except Exception:
            return self.reply(503, {'code': 'unavailable'})
        return self.reply(200, data)


if __name__ == '__main__':
    base = validar(json.loads(Path('/run/disparos/base.json').read_text()))
    server = ThreadingHTTPServer(('0.0.0.0', 8080), Disparos)
    server.base = base
    server.serve_forever()
