"""Conciliação privada da prévia RD. Apenas agregados saem na rota de resumo."""

from collections import Counter
import json
from pathlib import Path
import re
import unicodedata

if __package__:
    from .relatorios_rd import CID, DEFAULT, Leitura, guardar
else:
    from relatorios_rd import CID, DEFAULT, Leitura, guardar


def categoria(nome):
    texto = unicodedata.normalize("NFKD", nome).encode("ascii", "ignore").decode().lower()
    texto = " ".join(re.findall("[a-z0-9]+", texto))
    marcas = {
        "Odonto Legacy": "legacy[a-z0-9]*",
        "Scale Partner": "scale partner",
        "Inpot": "inpot?|live0311 in",
        "Eletrovias": "elet(rovias)?|live0311 ev",
        "Lisô Laser": "liso|beauty|live0311 ll",
        "Oral Unic": "oral( ?unic)?|live0311 (inscritos )?ou",
        "B2Case": "b2c(a(se?r?)?)?",
        "Viva": "viva|live0311 vi",
        "IDA": "live0311 ida",
        "Rotas": "live0311 rotas",
    }
    matches = [m for m, r in marcas.items() if re.search(r"\b(" + r + r")\b", texto)]
    marca = matches[0] if len(matches) == 1 else "A confirmar"
    if re.search(r"\b(teste?\d*|aprovacao|evidencia)\b", texto):
        tipo = "Teste"
    elif texto in ("teams", "remarcacao", "legacy black 18112026") or marca == "A confirmar":
        tipo = "A confirmar"
    else:
        tipo = "Disparo"
    grupos = [
        ("Black", "black"),
        ("Lives e webinars", "live|webinar"),
        ("Comunidade", "comunidade"),
        ("Eventos e visitas", "feira|beauty|visita"),
        ("Sequência D1/D2", r"\bd[12]\b"),
    ]
    grupo = next((g for g, p in grupos if re.search(p, texto)), "Outros disparos")
    return marca, tipo, grupo


def carregar(inventario, pasta):
    inv = json.loads(Path(inventario).read_text())
    if (
        not inv
        or any(not CID.fullmatch(x["id"]) for x in inv)
        or len(set(x["id"] for x in inv)) != len(inv)
    ):
        raise ValueError("inventário inválido")
    for x in inv:
        arq = pasta / (x["id"] + ".json")
        if not arq.exists():
            yield x, None
            continue
        doc = json.loads(arq.read_text())
        if doc["id"] != x["id"]:
            raise ValueError("relatório incorreto")
        yield x, doc


def enriquecer(api, inventario, pasta):
    arquivo = pasta / "privado" / "emails.json"
    emails = json.loads(arquivo.read_text()) if arquivo.exists() else {}
    vistos = set()
    pendencias = Counter()
    for x, r in reversed(list(carregar(inventario, pasta))):
        if not r or categoria(x["nome"])[1] != "Disparo":
            continue
        for c in r["contatos"]:
            fone = c["telefone"]
            # Use o telefone exato do relatório, sem presumir o país nem corrigir DDD.
            if not c["contato"] or not re.fullmatch(r"[0-9]{8,15}", fone):
                continue
            chave = c["contato"] + ":" + fone
            if chave in emails or chave in vistos:
                continue
            vistos.add(chave)
            try:
                d = api.get("/v2/contacts/" + fone + "/exists?channel=whatsapp")
            except ValueError as exc:
                if str(exc) == "HTTP 400":
                    pendencias["consulta recusada (400)"] += 1
                    continue
                if str(exc) == "HTTP 404":
                    pendencias["não localizado"] += 1
                    continue
                raise
            if isinstance(d, dict):
                d = d.get("data", d)
            if isinstance(d, list) and len(d) == 1:
                d = d[0]
            if not isinstance(d, dict):
                pendencias["resposta sem cadastro único"] += 1
                continue
            if (d.get("_id") or d.get("id") or d.get("contact_id")) != c["contato"]:
                pendencias["ID divergente ou ausente"] += 1
                continue
            if re.sub(r"\D", "", str(d.get("cel_phone") or d.get("phone") or "")) != fone:
                pendencias["telefone divergente ou ausente"] += 1
                continue
            email = str(d.get("email") or "").strip()
            emails[chave] = email if email_valido(email) else ""
            if len(emails) % 20 == 0:
                guardar(arquivo, emails)
        guardar(arquivo, emails)
    return {
        "consultas": len(vistos),
        "pares_confirmados": len(emails),
        "com_email": sum(email_valido(v) for v in emails.values()),
        "pendencias": dict(pendencias),
    }


def email_valido(email):
    return isinstance(email, str) and bool(re.fullmatch(r"[^\s@;,<>]+@[^\s@;,<>]+\.[^\s@;,<>]+", email))


def resumir(x, doc):
    r = doc["resumo"]
    s = Counter(r["status"])
    if sum(s.values()) != r["total"] or sum(r["dias"].values()) != r["total"]:
        raise ValueError("contagem divergente")
    if len(r["dias"]) != 1 or "pendente" in r["dias"]:
        return None
    marca, tipo, grupo = categoria(x["nome"])
    return dict(
        id=x["id"],
        nome=x["nome"],
        marca=marca,
        tipo=tipo,
        grupo=grupo,
        dia=next(iter(r["dias"])),
        total=r["total"],
        enviados=s["read"] + s["delivered"] + s["sent"],
        entregues=s["read"] + s["delivered"],
        lidos=s["read"],
        falhas=s["failed"],
        cliques=r["links"],
        comClique=r["comClique"],
        revisar=r["revisar"],
        outros=r["outros"],
    )


def resumo_rd(inventario, pasta):
    lista = []
    pendentes = []
    datas = []
    for x, r in carregar(inventario, pasta):
        item = resumir(x, r) if r else None
        if not item:
            pendentes.append(x["nome"])
            continue
        lista.append(item)
        datas.append(r["observado"])
    return dict(
        versao=4, fonte="rd-v4", gerado=max(datas) if datas else None, campanhas=lista, pendentes=pendentes
    )


def contatos_rd(inventario, pasta, ids):
    if (
        not isinstance(ids, list)
        or not 1 <= len(ids) <= 200
        or any(not isinstance(cid, str) or not CID.fullmatch(cid) for cid in ids)
        or len(set(ids)) != len(ids)
    ):
        raise ValueError("seleção inválida")
    arquivo = pasta / "privado" / "emails.json"
    emails = json.loads(arquivo.read_text()) if arquivo.exists() else {}
    lista = []
    faltam = set(ids)
    dados = list(carregar(inventario, pasta))
    testes = {
        c["telefone"]
        for x, r in dados
        if r and categoria(x["nome"])[1] == "Teste"
        for c in r["contatos"]
        if c["telefone"]
    }
    for x, r in dados:
        if x["id"] not in faltam:
            continue
        item = resumir(x, r) if r else None
        if not item or item["tipo"] != "Disparo":
            raise ValueError("campanha fora do escopo")
        faltam.remove(x["id"])
        for c in r["contatos"]:
            fone = c["telefone"]
            chave = (c["contato"] or "") + ":" + fone
            motivo = ""
            if c["revisar"]:
                motivo = "Entrega não confirmada"
            elif not c["contato"] or not re.fullmatch(r"\d{8,15}", fone):
                motivo = "Cadastro incompleto"
            elif fone in testes:
                motivo = "Também clicou em teste"
            email = emails.get(chave)
            lista.append(
                dict(
                    id=x["id"],
                    nome=c["nome"],
                    telefone=fone,
                    email=email if email_valido(email) else "",
                    cadastroConfirmado=chave in emails,
                    cliques=c["cliques"],
                    status=c["status"],
                    revisar=bool(motivo),
                    motivo=motivo,
                )
            )
    if faltam:
        raise ValueError("campanha ausente")
    return lista


def operador(access, perfil, email):
    return bool(
        email
        and access.get("ativo") is True
        and access.get("registrado") is True
        and access.get("acesso_total") is True
        and perfil.get("email_confirmed_at")
        and (perfil.get("email") or "").casefold() == email.strip().casefold()
    )


if __name__ == "__main__":
    from argparse import ArgumentParser
    import os

    parser = ArgumentParser(description="Prévia privada de disparos por ID conhecido.")
    parser.add_argument("inventario", type=Path)
    parser.add_argument("--pasta", type=Path, default=DEFAULT)
    parser.add_argument("--emails", action="store_true", help="Consultar cadastros com clique via GET")
    args = parser.parse_args()
    if args.emails:
        print(enriquecer(Leitura(os.environ.get("RD_CONVERSAS_TOKEN")), args.inventario, args.pasta))
    snapshot = resumo_rd(args.inventario, args.pasta)
    print("relatórios", len(snapshot["campanhas"]), "pendentes", len(snapshot["pendentes"]))
    for tipo in ("Disparo", "Teste", "A confirmar"):
        rows = [x for x in snapshot["campanhas"] if x["tipo"] == tipo]
        print(
            tipo,
            len(rows),
            {
                k: sum(x[k] for x in rows)
                for k in ("total", "enviados", "entregues", "lidos", "cliques", "falhas", "revisar")
            },
        )
