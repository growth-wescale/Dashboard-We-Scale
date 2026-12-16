import unittest
from campanhas import preparar_pendencias, consulta, ler_modelos

class CampanhasOuroTest(unittest.TestCase):
    def row(self, **kwargs):
        return dict(dict(marca='Inpot',waba_id='1',template_id='2',day_utc='2026-11-25',product_type='A',
            sent=10,delivered=9,read_latest=3,clicked_latest_by_type=None,source_status='loaded',data_stale=False),**kwargs)
    def test_produtos_sobrepostos_nao_duplicam_campanha(self):
        r=preparar_pendencias([self.row(),self.row(product_type='B')],'2026-11-01','2026-11-26')
        self.assertEqual(r['pendencias'][0]['enviados'],10)
        self.assertEqual(r['campanhas'],[])
        self.assertFalse(r['catalogoCompleto'])
        self.assertEqual(r['fonteMetricas'],'ouro')
    def test_divergencia_nao_vira_soma_ou_maximo(self):
        r=preparar_pendencias([self.row(),self.row(product_type='B',sent=11)],'2026-11-01','2026-11-26')
        self.assertIsNone(r['pendencias'][0]['enviados'])
    def test_serie_repetida_e_dado_vencido(self):
        with self.assertRaises(ValueError):
            preparar_pendencias([self.row(),self.row()],'2026-11-01','2026-11-26')
        r=preparar_pendencias([self.row(data_stale=True)],'2026-11-01','2026-11-26')
        self.assertIsNone(r['pendencias'][0]['entregues'])
    def test_marca_vem_da_ouro_sem_inferir_pelo_nome_da_campanha(self):
        row=self.row();row.pop('marca')
        r=preparar_pendencias([row],'2026-11-01','2026-11-26',marcas=[{'waba_id':'1','marca':'Inpot'}])
        self.assertEqual(r['pendencias'][0]['marca'],'Inpot')
    def test_periodo_invalido_nao_gera_sql(self):
        with self.assertRaises(ValueError):consulta('2026-11-01; SELECT 1','2026-11-26')
        with self.assertRaises(ValueError):consulta('2026-11-27','2026-11-01')

    def test_catalogo_por_conta_sem_promover_modelos_a_campanhas(self):
        def nome(*labels):
            catalogo = [dict(waba_id='1',modelo_id='2',modelo=x) for x in labels]
            catalogo.append(dict(waba_id='3',modelo_id='2',modelo='outra_conta'))
            return preparar_pendencias([self.row()],'2026-11-01','2026-11-30',catalogo)['pendencias'][0]['nome']
        self.assertEqual(nome('modelo_ativo'), 'modelo_ativo')
        self.assertEqual(nome('modelo_ativo','outro'), 'Modelo 2')

    def test_pagina_dentro_do_mesmo_dia_e_reune_produtos(self):
        consultas = []
        def executar(sql):
            consultas.append(sql)
            self.assertIn('ORDER BY day_utc, waba_id, template_id, product_type', sql)
            self.assertIn(f'LIMIT 1 OFFSET {len(consultas)-1}', sql)
            return [self.row(total_linhas=2, ultima_leitura='v1', product_type=str(len(consultas)))]
        rows = ler_modelos('2026-11-01','2026-11-30',executar,1)
        self.assertEqual(len(consultas),2)
        self.assertEqual(preparar_pendencias(rows,'2026-11-01','2026-11-30')['pendencias'][0]['enviados'],10)
        self.assertEqual(ler_modelos('2026-11-01','2026-11-30',lambda _: []),[])

    def test_bloqueia_paginas_cortadas_repetidas_ou_de_outra_carga(self):
        r = self.row(total_linhas=2,ultima_leitura='v1')
        for segunda in ([],[r],[dict(r,product_type='B',total_linhas=3)],[dict(r,product_type='B',ultima_leitura='v2')]):
            paginas = iter([[r],segunda])
            with self.assertRaises((RuntimeError,ValueError)):
                ler_modelos('2026-11-01','2026-11-30',lambda _:next(paginas),1)
        with self.assertRaises(RuntimeError):
            ler_modelos('2026-11-01','2026-11-30',lambda _:[r],2)

    def test_json_e_objeto_nao_somam_produtos_ou_cliques_unicos(self):
        a=self.row(clicked_latest_by_type='{"url_button":7,"unique_url_button":3,"quick_reply_button":2}')
        b=self.row(product_type='B',clicked_latest_by_type={'url_button':7,'quick_reply_button':2})
        def ler(*rows):
            return preparar_pendencias(rows,'2026-11-01','2026-11-30')['pendencias'][0]
        self.assertEqual(ler(a,b)['cliques'],9)
        dia = ler(a,b)['dias'][0]
        self.assertEqual((dia['links'],dia['respostas']), (7,2))
        self.assertIsNone(ler(dict(a,data_stale=True))['dias'][0]['links'])
        self.assertIsNone(ler(a,self.row(product_type='B',clicked_latest_by_type='{"url_button":9}'))['cliques'])
        self.assertIsNone(ler(dict(a,data_stale=True))['cliques'])
        modelo=ler(a,self.row(day_utc='2026-11-26'))
        self.assertIsNone(modelo['cliques'])
        self.assertEqual([d['cliques'] for d in modelo['dias']],[9,None])

    def test_cliques_sem_envios_zero_ausente_e_invalido(self):
        def ler(valor):
            return preparar_pendencias([self.row(clicked_latest_by_type=valor)],'2026-11-01','2026-11-30')['pendencias'][0]['cliques']
        for invalido in ('{','[]','{"url_button":true}',{'url_button':-1}):
            with self.assertRaises(ValueError):ler(invalido)
        for desconhecido in ('null',None,'{}','{"unique_url_button":1}',{'outro':2}):
            self.assertIsNone(ler(desconhecido))
        self.assertEqual(ler('{"url_button":0}'),0)
        r=self.row(sent=None,delivered=None,read_latest=None,clicked_latest_by_type='{"quick_reply_button":5}')
        d=preparar_pendencias([r],'2026-11-01','2026-11-30')['pendencias'][0]
        self.assertEqual((d['enviados'],d['entregues'],d['cliques']),(None,None,5))

if __name__=='__main__':unittest.main()
