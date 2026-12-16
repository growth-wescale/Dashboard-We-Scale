"""Somente leitura. Um inventário de uma conta, um relatório por ID. Cache fora do site."""

import argparse
from collections import Counter
from datetime import datetime, timezone, timedelta
from http.client import HTTPSConnection, HTTPException
import json
import os
from pathlib import Path
import re
from tempfile import NamedTemporaryFile
import time

BRT = timezone(timedelta(hours=-3))
CID = re.compile("[a-f0-9]{24}")
DEFAULT = Path.home() / ".cache/wescale/previa-whatsapp/rd-v4"
ENVIOS = ("read", "delivered", "sent")


def guardar(dest, data):
    dest.parent.mkdir(mode=0o700, parents=True, exist_ok=True)
    if dest.parent.is_symlink() or dest.parent.stat().st_mode & 0o077:
        raise PermissionError("O diretório deve ser privado")
    with NamedTemporaryFile(mode="w", dir=dest.parent, delete=False) as f:
        json.dump(data, f, ensure_ascii=False)
    os.replace(f.name, dest)


class Leitura:
    def __init__(self, token):
        if not token or any(c.isspace() for c in token):
            raise ValueError("token ausente ou inválido")
        self.headers = {"Authorization": "Bearer " + token, "Accept": "application/json"}
        self.conn = HTTPSConnection("api.tallos.com.br", timeout=25)
        self.next = 0

    def get(self, path):
        if not re.fullmatch(
            r"/v4/reports/campaign/[a-f0-9]{24}\?page=\d+&limit=50|/v2/contacts/[0-9]{8,15}/exists\?channel=whatsapp",
            path,
        ):
            raise ValueError("rota não autorizada")
        for attempt in range(4):
            time.sleep(max(0, self.next - time.monotonic()))
            self.next = time.monotonic() + 0.55
            try:
                self.conn.request("GET", path, headers=self.headers)
                r = self.conn.getresponse()
                data = r.read()
                if r.status == 200:
                    return json.loads(data)
                if r.status == 429:
                    time.sleep(max(60, int(r.getheader("Retry-After", "60"))))
                elif r.status < 500:
                    raise ValueError("HTTP " + str(r.status))
            except (OSError, HTTPException):
                self.conn.close()
            time.sleep(2**attempt)
        raise RuntimeError("leitura indisponível")


def baixar(api, cid):
    if not CID.fullmatch(cid):
        raise ValueError("campanha inválida")
    rows = []
    for page in range(1, 1001):
        r = api.get("/v4/reports/campaign/" + cid + "?page=" + str(page) + "&limit=50")
        if page == 1:
            total, pages = r["total"], r["pages"]
        if (r["page"], r["total"], r["pages"]) != (page, total, pages):
            raise ValueError("páginas instáveis")
        rows.extend(r["docs"])
        if page >= pages:
            break
    if (
        len(rows) != total
        or len({x["id"] for x in rows}) != total
        or any(not x["id"] or x["campaign_id"] != cid for x in rows)
    ):
        raise ValueError("relatório inconsistente")
    return rows


def dia(valor):
    if not valor:
        return None
    try:
        ts = datetime.fromisoformat(re.sub(r"\.\d+", "", valor.replace("Z", "+00:00")))
        return ts.astimezone(BRT).date().isoformat() if ts.tzinfo else None
    except (ValueError, TypeError):
        return None


def agrupar(rows):
    status = Counter()
    modelos = set()
    dias = Counter()
    mensagens = set()
    cliques = []
    links = outros = 0
    for r in rows:
        if r.get("template_id"):
            modelos.add(str(r["template_id"]))
        mid = r.get("message_id")
        if mid and mid in mensagens:
            raise ValueError("mensagem duplicada")
        if mid:
            mensagens.add(mid)
        st = r.get("status") or "unknown"
        status[st] += 1
        dias[dia(r.get("processed_at")) or "pendente"] += 1
        clicks = r.get("clicks") or []
        if not clicks:
            continue
        urls = [c for c in clicks if c.get("url")]
        outros += len(clicks) - len(urls)
        if not urls:
            continue
        links += len(urls)
        cliques.append(
            dict(
                nome=r.get("contact_name") or "",
                telefone=re.sub(r"\D", "", "" + (r.get("contact_phone") or "")),
                contato=r.get("contact_id"),
                status=st,
                botoes=sorted({str((c.get("button") or {}).get("label") or "") for c in urls}),
                cliques=len(urls),
                revisar=st not in ("read", "delivered"),
            )
        )
    return dict(
        status=dict(status),
        modelos=sorted(modelos),
        dias=dict(dias),
        total=len(rows),
        links=links,
        outros=outros,
        comClique=len(cliques),
        revisar=sum(c["revisar"] for c in cliques),
    ), cliques


def coletar(api, inv, pasta, retomar=False):
    if len({x["id"] for x in inv}) != len(inv) or any(not CID.fullmatch(x["id"]) for x in inv):
        raise ValueError("inventário inválido")
    falhas = Counter()
    for i, base in enumerate(reversed(inv)):
        cid = base["id"]
        arq = pasta / (cid + ".json")
        if retomar and arq.is_file():
            continue
        try:
            resumo, contatos = agrupar(baixar(api, cid))
            guardar(
                arq,
                dict(
                    id=cid,
                    observado=datetime.now(timezone.utc).isoformat(),
                    resumo=resumo,
                    contatos=contatos,
                ),
            )
        except ValueError as e:
            erro = (
                str(e)
                if str(e)
                in (
                    "HTTP 401",
                    "HTTP 403",
                    "HTTP 404",
                    "mensagem duplicada",
                    "páginas instáveis",
                    "relatório inconsistente",
                )
                else "resposta inválida"
            )
            falhas[erro] += 1
            print("pendência", len(inv) - i - 1, erro, flush=True)
            if erro in ("HTTP 401", "HTTP 403"):
                break
        if i % 10 == 0:
            print(i + 1, "de", len(inv), flush=True)
    print("concluído", len(list(pasta.glob("*.json"))), "pendências", dict(falhas), flush=True)


if __name__ == "__main__":
    p = argparse.ArgumentParser()
    p.add_argument("inventario", type=Path)
    p.add_argument("--retomar", action="store_true")
    p.add_argument("--pasta", type=Path, default=DEFAULT)
    args = p.parse_args()
    coletar(
        Leitura(os.environ.get("RD_CONVERSAS_TOKEN")),
        json.loads(args.inventario.read_text()),
        args.pasta,
        args.retomar,
    )
