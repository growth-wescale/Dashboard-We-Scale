"""Prévia exclusiva de campanhas: métricas da ouro; navegador nunca é fonte de números.

Enquanto a ouro não expõe campanha_id/vínculo, medidas por modelo permanecem
pendentes. Não atribuir a mesma medição a campanha real e teste por aproximação.
"""
from collections import defaultdict
from datetime import datetime, timezone
import json
from pathlib import Path
from tempfile import NamedTemporaryFile

from prepare import cliques_modelo, consultar


TAMANHO_PAGINA = 1500  # margem abaixo do corte de 2.000 linhas do Metabase

# O catálogo de modelos não contém o ID das campanhas que os reutilizaram.
CATALOGO = """WITH ult AS (
 SELECT DISTINCT waba_id,coalesce(content_snapshot_id,snapshot_id) AS origem
 FROM ouro.fato_whatsapp_recurso_snapshot
 WHERE resource='message_templates' AND status='loaded'
 AND observed_at >= DATE '{inicio}'
)
SELECT DISTINCT u.waba_id,t->>'id' AS modelo_id,t->>'name' AS modelo
FROM ult u JOIN ouro.fato_whatsapp_recurso_snapshot s ON s.snapshot_id=u.origem AND s.waba_id=u.waba_id
CROSS JOIN LATERAL jsonb_array_elements(s.raw_snapshot->'templates') t
WHERE t->>'id' IS NOT NULL AND t->>'name' IS NOT NULL ORDER BY 1,2"""


def consulta(inicio, fim):
    from datetime import date
    inicio, fim = date.fromisoformat(inicio), date.fromisoformat(fim)
    if inicio > fim:
        raise ValueError('Período inválido')
    return f"""SELECT waba_id,product_type,template_id,day_utc::text,
 sent,delivered,read_latest,clicked_latest_by_type,data_observed_at::text,
 source_status,data_stale FROM ouro.vw_whatsapp_template_dia
 WHERE day_utc >= DATE '{inicio}' AND day_utc <= DATE '{fim}'
 AND (sent>0 OR delivered>0 OR read_latest>0 OR clicked_latest_by_type IS NOT NULL)"""


def ler_modelos(inicio, fim, executar=consultar, tamanho=TAMANHO_PAGINA):
    """O total da janela é calculado na ouro antes de aplicar o LIMIT."""
    if type(tamanho) is not int or not 1 <= tamanho <= TAMANHO_PAGINA:
        raise ValueError('Tamanho de página inválido')
    base = consulta(inicio, fim)
    rows, chaves = [], set()
    referencia = None
    while True:
        pagina = executar(f"""SELECT m.*, count(*) OVER () AS total_linhas,
            max(data_observed_at) OVER () AS ultima_leitura
            FROM ({base}) m
            ORDER BY day_utc, waba_id, template_id, product_type
            LIMIT {tamanho} OFFSET {len(rows)}""")
        if not pagina and not rows:
            return []
        if referencia is None:
            referencia = pagina[0]['total_linhas'], pagina[0]['ultima_leitura']
        total = referencia[0]
        if type(total) is not int or total < 1 or len(pagina) != min(tamanho, total - len(rows)):
            raise RuntimeError('Página de modelos incompleta')
        for r in pagina:
            if (r['total_linhas'], r['ultima_leitura']) != referencia:
                raise RuntimeError('A leitura da ouro mudou entre páginas')
            chave = r['day_utc'], r['waba_id'], r['template_id'], r['product_type']
            if chave in chaves:
                raise ValueError('Série repetida na paginação')
            chaves.add(chave)
        rows.extend(pagina)
        if len(rows) == total:
            return rows


def ler_cliques(valor):
    """JSON pode chegar serializado pelo Metabase. Ausência não significa zero."""
    if isinstance(valor, str):
        valor = json.loads(valor)
    if valor is None:
        return None
    if not isinstance(valor, dict) or any(
        v is not None and (type(v) is not int or v < 0) for v in valor.values()
    ):
        raise ValueError('Medição de cliques inválida')
    return valor


def preparar_pendencias(rows, inicio, fim, catalogo=(), marcas=()):
    """Nunca soma produtos que medem a mesma conta/modelo/dia.

    Nomes de modelos são apenas rótulos de catálogo consultado no Metabase.
    Nenhum contador ou classificação de campanha é importado do RD.
    """
    marca_conta = {}
    for r in marcas:
        if r['waba_id'] in marca_conta and marca_conta[r['waba_id']] != r['marca']:
            raise ValueError('Marca da conta ambígua na ouro')
        marca_conta[r['waba_id']] = r['marca']
    nomes = defaultdict(set)
    for r in catalogo:
        if r['modelo']:
            nomes[r['waba_id'], r['modelo_id']].add(r['modelo'])
    labels = {k: next(iter(v)) for k,v in nomes.items() if len(v) == 1}
    dias = defaultdict(list)
    for row in rows:
        if not inicio <= row['day_utc'] <= fim:
            raise ValueError('Medição fora do período')
        dias[row['waba_id'], row['template_id'], row['day_utc']].append(row)
    modelos = defaultdict(list)
    for (conta, modelo, dia), series in dias.items():
        if len({r['product_type'] for r in series}) != len(series):
            raise ValueError('Série repetida na ouro')
        ativas = [r for r in series if any((r.get(k) or 0) > 0 for k in ('sent', 'delivered', 'read_latest'))]
        botoes = [dict(cliques_por_tipo=ler_cliques(r.get('clicked_latest_by_type')),
                       desatualizado=r['data_stale'] or r['source_status'] != 'loaded') for r in series]
        if not ativas and not any((v or 0) > 0 for b in botoes for v in (b['cliques_por_tipo'] or {}).values()):
            continue
        marcas_dia = {r.get('marca') or marca_conta.get(conta) for r in series}
        if len(marcas_dia) != 1:
            raise ValueError('Marcas conflitantes na ouro')
        def medir(campo):
            amostras = ativas or series
            if any(r['data_stale'] or r['source_status'] != 'loaded' for r in amostras):
                return None
            values = {r.get(campo) for r in amostras}
            if len(values) != 1:
                return None
            value = values.pop()
            if value is not None and (type(value) is not int or value < 0):
                raise ValueError('Métrica inválida')
            return value
        cliques = cliques_modelo(botoes)
        # cliques_modelo já exige concordância por tipo entre os produtos.
        tipos = botoes[0]['cliques_por_tipo'] if cliques is not None else None
        modelos[conta, modelo, next(iter(marcas_dia))].append(
            dict(dia=dia, enviados=medir('sent'), entregues=medir('delivered'), cliques=cliques,
                 links=tipos.get('url_button', 0) if tipos else None,
                 respostas=tipos.get('quick_reply_button', 0) if tipos else None))
    pending = []
    for (conta, modelo, marca), medidas in sorted(modelos.items()):
        def total(i):
            vals = [r[i] for r in medidas]
            return sum(vals) if all(v is not None for v in vals) else None
        medidas.sort(key=lambda r: r['dia'])
        pending.append(dict(conta=conta,id=modelo,nome=labels.get((conta, modelo), 'Modelo '+modelo),
            marca=marca or 'Marca pendente',inicio=medidas[0]['dia'],fim=medidas[-1]['dia'],
            enviados=total('enviados'),entregues=total('entregues'),cliques=total('cliques'),dias=medidas,
            motivo='Vínculo com a campanha e separação de testes ainda não expostos na ouro.'))
    return dict(versao=3,fonteMetricas='ouro',gerado=datetime.now(timezone.utc).isoformat(),inicio=inicio,fim=fim,
                catalogoCompleto=False,campanhas=[],pendencias=pending)


if __name__ == '__main__':
    import argparse
    p=argparse.ArgumentParser(description=__doc__)
    p.add_argument('inicio');p.add_argument('fim');p.add_argument('--destino',type=Path,required=True)
    args=p.parse_args()
    rows=ler_modelos(args.inicio,args.fim)
    marcas=consultar(f"SELECT DISTINCT waba_id,marca FROM ouro.vw_whatsapp_custo_rd WHERE day_local BETWEEN DATE '{args.inicio}' AND DATE '{args.fim}'")
    # As datas são validadas por consulta() antes de qualquer interpolação.
    catalogo=consultar(CATALOGO.format(inicio=args.inicio))
    if len(catalogo) >= 2000:
        raise RuntimeError('Catálogo possivelmente truncado pelo Metabase')
    result=preparar_pendencias(rows,args.inicio,args.fim,catalogo=catalogo,marcas=marcas)
    args.destino.parent.mkdir(mode=0o700,parents=True,exist_ok=True)
    with NamedTemporaryFile('w', dir=args.destino.parent, delete=False) as temp:
        json.dump(result, temp, ensure_ascii=False, allow_nan=False)
    Path(temp.name).replace(args.destino)
    print(len(result['pendencias']),'modelos pendentes; nenhuma métrica de campanha inferida')
