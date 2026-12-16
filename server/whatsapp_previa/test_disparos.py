import json
import unittest
from tempfile import TemporaryDirectory
from pathlib import Path
from relatorios_rd import agrupar, baixar, guardar
from disparos import categoria, contatos_rd, resumo_rd, operador, enriquecer


class TestRD(unittest.TestCase):
    def test_email_requer_correspondencia_de_id_e_telefone(self):
        class Fake:
            def get(self, rota):
                telefone = rota.split("/")[3]
                if telefone.endswith("5"):
                    raise ValueError("HTTP 400")
                return dict(
                    data=dict(
                        _id="errado" if telefone.endswith("2") else telefone,
                        cel_phone="0" if telefone.endswith("3") else "+" + telefone,
                        email="erro" if telefone.endswith("4") else "teste@example.org",
                    )
                )

        with TemporaryDirectory() as tmp:
            path = Path(tmp)
            cid = "a" * 24
            inv = path / "inventario"
            inv.write_text(json.dumps([dict(id=cid, nome="Eletrovias D1")]))
            rows = []
            for tel in ("12025550101", "5511999999902", "5511999999903", "12025550105", "5511999999904"):
                rows.append(
                    dict(
                        contact_id=tel,
                        contact_phone=tel,
                        status="delivered",
                        processed_at="2026-12-11T12:00:00Z",
                        clicks=[dict(url="link")],
                    )
                )
            resumo, contatos = agrupar(rows)
            guardar(
                path / (cid + ".json"),
                dict(id=cid, resumo=resumo, contatos=contatos, observado="2026-12-16"),
            )
            controle = enriquecer(Fake(), inv, path)
            self.assertEqual(controle["com_email"], 1)
            self.assertEqual(controle["pares_confirmados"], 2)
            self.assertEqual(sum(controle["pendencias"].values()), 3)
            self.assertEqual(controle["pendencias"]["consulta recusada (400)"], 1)
            resultado = contatos_rd(inv, path, [cid])
            self.assertEqual([c["email"] for c in resultado], ["teste@example.org", "", "", "", ""])
            self.assertEqual([c["cadastroConfirmado"] for c in resultado], [True, False, False, False, True])
            teste = "b" * 24
            inv.write_text(
                json.dumps([dict(id=cid, nome="Eletrovias D1"), dict(id=teste, nome="Teste Eletrovias")])
            )
            guardar(
                path / (teste + ".json"),
                dict(id=teste, resumo=resumo, contatos=contatos[:1], observado="2026-12-16"),
            )
            self.assertTrue(contatos_rd(inv, path, [cid])[0]["revisar"])
            with self.assertRaises(ValueError):
                contatos_rd(inv, path, [cid, teste])

    def test_rejeita_pagina_de_outra_campanha(self):
        class Fake:
            def get(self, path):
                return dict(page=1, total=1, pages=1, docs=[dict(id="1", campaign_id="b" * 24)])

        with self.assertRaises(ValueError):
            baixar(Fake(), "a" * 24)

    def test_separa_contatos_e_status(self):
        dados = [
            dict(
                status=s,
                processed_at="2026-12-10T01:00:00Z",
                contact_name="sigiloso",
                contact_phone="5500000000000",
                contact_id="1",
                clicks=[dict(url="link"), dict(url="link"), dict(button={})],
            )
            for s in ("read", "delivered", "sent", "failed")
        ]
        with TemporaryDirectory() as tmp:
            path = Path(tmp)
            inv = path / "inv"
            cid = "e" * 24
            inv.write_text(json.dumps([dict(id=cid, nome="Inpot D1")]))
            r, c = agrupar(dados)
            guardar(path / (cid + ".json"), dict(id=cid, resumo=r, contatos=c, observado="2026-12-16"))
            result = resumo_rd(inv, path)
            self.assertNotIn("sigiloso", json.dumps(result))
            x = result["campanhas"][0]
            self.assertEqual(
                (x["dia"], x["total"], x["enviados"], x["entregues"], x["lidos"], x["falhas"]),
                ("2026-12-09", 4, 3, 2, 1, 1),
            )
            self.assertEqual((x["cliques"], x["comClique"], x["revisar"], x["outros"]), (8, 4, 2, 4))
            self.assertEqual(len(contatos_rd(inv, path, [cid])), 4)
            for invalido in [[], ["../env"], [cid, cid], ["b" * 24]]:
                with self.assertRaises(ValueError):
                    contatos_rd(inv, path, invalido)
            inv.write_text(json.dumps([dict(id=cid, nome="Teste Inpot D1")]))
            with self.assertRaises(ValueError):
                contatos_rd(inv, path, [cid])

    def test_operador(self):
        acesso = dict(ativo=True, registrado=True, acesso_total=True)
        perfil = dict(email="a@example.org", email_confirmed_at="1")
        self.assertTrue(operador(acesso, perfil, perfil["email"]))
        self.assertFalse(operador(acesso, perfil, None))
        self.assertFalse(operador(acesso, perfil, "b@example.org"))
        self.assertFalse(operador(dict(acesso, ativo=False), perfil, perfil["email"]))
        self.assertFalse(operador(dict(acesso, acesso_total=False), perfil, perfil["email"]))

    def test_classificacao(self):
        self.assertEqual(categoria("Teste 2 Inpot")[1], "Teste")
        self.assertEqual(categoria("APROVAÇÃO Lisô")[1], "Teste")
        self.assertEqual(categoria("EVIDÊNCIA")[1], "Teste")
        self.assertEqual(categoria("sem marca")[1], "A confirmar")
        self.assertEqual(categoria("oral_unic_start_d1_202612")[:2], ("Oral Unic", "Disparo"))
