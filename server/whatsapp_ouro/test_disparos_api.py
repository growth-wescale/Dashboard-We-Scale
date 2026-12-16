from hashlib import sha256
from io import BytesIO
import json
from types import SimpleNamespace
from unittest import TestCase
from unittest.mock import patch

from disparos_api import BASE, FIELDS, ORIGIN, Disparos, validar


class DisparosTest(TestCase):
    def setUp(self):
        self.email = 'operator@example.org'
        self.profile = dict(id='test', email=self.email, email_confirmed_at='ok')
        self.access = dict(ativo=True, registrado=True, acesso_total=True, marcas=None)
        settings = dict(supabase_url='https://example.org', supabase_anon_key='public',
                        operador=sha256(self.email.encode()).hexdigest())
        item = dict.fromkeys(FIELDS, 0)
        item.update(id='a', tipo='Disparo', cliques=2, comClique=1)
        self.summary = dict(versao=4, fonte='rd-v4', gerado='now', pendentes=[],
                            campanhas=[item, dict(item, id='b', tipo='Teste')])
        self.base = validar(dict(settings=settings, resumo=self.summary,
                                 contatos=[dict(id='a', nome='Exemplo', cliques=2)]))

    def call(self, ids=None, token='Bearer test', origin=ORIGIN):
        handler = object.__new__(Disparos)
        handler.path = BASE + ('resumo' if ids is None else 'contatos')
        handler.server = SimpleNamespace(base=self.base)
        body = json.dumps({} if ids is None else {'ids': ids}).encode()
        handler.rfile = BytesIO(body)
        handler.headers = {'Content-Length': str(len(body)), 'Content-Type': 'application/json',
                           'Origin': origin, 'Authorization': token}
        handler.reply = lambda code, payload: (code, payload)
        with patch('app.urlopen', side_effect=[BytesIO(json.dumps(x).encode())
                                               for x in (self.profile, self.access)]):
            return handler.do_POST()

    def test_revalidar_perfil_e_origem(self):
        self.assertEqual(self.call(token='')[0], 401)
        self.assertEqual(self.call(['a'], origin='https://example.org')[0], 403)
        self.assertEqual(self.call(), (200, dict(self.summary, podeExportar=True)))
        self.assertEqual(self.call(['a']), (200, self.base['contatos']))
        self.profile.pop('email_confirmed_at')
        self.assertEqual(self.call(['a'])[0], 403)
        self.profile.update(email='other@example.org', email_confirmed_at='ok')
        self.assertEqual(self.call(), (200, dict(self.summary, podeExportar=False)))
        self.assertEqual(self.call(['a'])[0], 403)
        self.profile.update(email=self.email)
        self.access.update(acesso_total=False, permissoes=['aba.gastos-whatsapp'])
        self.assertEqual(self.call()[0], 200)
        self.assertEqual(self.call(['a'])[0], 403)
        self.access.update(ativo=False)
        self.assertEqual(self.call()[0], 403)

    def test_recusar_selecao_mista_e_invalida(self):
        for ids in ([], ['a', 'a'], ['a', 'b'], ['a', 'c'], [1], 'a'):
            self.assertEqual(self.call(ids)[0], 400)

    def test_recusar_lote_incompleto_ou_nominal_no_resumo(self):
        with self.assertRaises(ValueError):
            validar(dict(self.base, contatos=[]))
        with self.assertRaises(ValueError):
            validar(dict(self.base, contatos=[dict(id='b', cliques=2)]))
        self.summary['campanhas'][0]['telefone'] = ''
        with self.assertRaises(ValueError):
            validar(self.base)
