import { describe, expect, it } from 'vitest'
import { diaCampanha, graficosCampanhas, medirCampanhas, recortarCampanhas, recortarModelos, resumirCliques, validarCampanhas, type CampanhaWhatsapp, type FotografiaCampanhas } from './campanhasWhatsapp'

const campanha = (changes: Partial<CampanhaWhatsapp> = {}): CampanhaWhatsapp => ({
  conta:'conta-a',id:'campanha-1',nome:'Live',marca:'Inpot',evento:'Visita',tipo:'disparo',status:'Concluída',
  disparadoEm:'2026-11-25T13:00:00-03:00',observadoEm:'2026-11-27T13:00:00-03:00',
  enviados:100,entregues:90,lidos:40,cliques:3,custo:40.5,origemCusto:'90 entregas × R$ 0,45',modelo:'modelo-compartilhado',...changes,
})
const snapshot = (campanhas: CampanhaWhatsapp[] = []): FotografiaCampanhas => ({versao:3,fonteMetricas:'ouro',gerado:'2026-11-27T13:00:00-03:00',inicio:'2026-09-01',fim:'2026-11-27',catalogoCompleto:true,campanhas,pendencias:[]})

describe('Campanhas WhatsApp: população exclusiva de disparos',()=>{
  const modelo = { conta:'a', id:'m', nome:'Exemplo', marca:'Inpot', inicio:'2026-10-31', fim:'2026-11-12',
    enviados: null, entregues: null, cliques:null, motivo:'Vínculo pendente', dias:[
      {dia:'2026-10-31',enviados:10,entregues:8,cliques:4},
      {dia:'2026-11-01',enviados:20,entregues:19,cliques:0},
      {dia:'2026-11-12',enviados:null,entregues:null,cliques:null},
    ] }
  it('recorta os dias UTC, indica cobertura parcial e não atribui cliques de outro mês',()=>{
    const d=validarCampanhas({...snapshot(),pendencias:[modelo]})
    const recorte=(de:string,ate:string,marca='')=>recortarModelos(d.pendencias,de,ate,marca)
    expect(recorte('2026-10-01','2026-10-31')[0]).toMatchObject({enviados:10,entregues:8,cliques:4,parcial:null})
    expect(recorte('2026-11-01','2026-11-30')[0]).toMatchObject({enviados:null,cliques:0,parcial:'Parcial · 1 de 2 dias com atividade'})
    expect(recorte('2026-11-12','2026-11-12')[0].cliques).toBeNull()
    expect(recorte('2026-11-02','2026-11-11')).toEqual([])
    expect(recorte('2026-11-01','2026-11-12','Viva')).toEqual([])
  })
  it('separa links e respostas apenas no período medido e rejeita somas inconsistentes',()=>{
    const montar = (links:number) => validarCampanhas({...snapshot(),pendencias:[{...modelo,dias:[
      {...modelo.dias[0],links:4,respostas:0},{...modelo.dias[1],cliques:7,links,respostas:2},modelo.dias[2]
    ]}]})
    const r = recortarModelos(montar(5).pendencias,'2026-11-01','2026-11-12')
    expect(resumirCliques(r)).toEqual({links:5,respostas:2,medidos:1,total:2,ultimo:'2026-11-12'})
    expect(r[0]).toMatchObject({links:5,respostas:2,cliques:7})
    expect(()=>montar(6)).toThrow()
    expect(resumirCliques([]).links).toBeNull()
  })
  it('rejeita duplicação de modelos, dias repetidos e cliques inválidos',()=>{
    expect(()=>validarCampanhas({...snapshot(),pendencias:[modelo,modelo]})).toThrow()
    for(const dia of [modelo.dias[0],{...modelo.dias[2],cliques:-1}]){
      expect(()=>validarCampanhas({...snapshot(),pendencias:[{...modelo,dias:[modelo.dias[0],dia]}]})).toThrow()
    }
  })
  it('aceita somente fotografias de métricas da ouro',()=>{
    expect(()=>validarCampanhas({...snapshot(),fonteMetricas:'rd-browser'})).toThrow()
    expect(()=>validarCampanhas({...snapshot(),inicio:'2026-99-99'})).toThrow()
  })
  it('inclui testes no total de campanhas e separa seus subtotais; rotina fica fora',()=>{
    const rows=[campanha(),campanha({id:'rotina',tipo:'rotina',enviados:800}),campanha({id:'teste',tipo:'teste',enviados:2}),campanha({id:'pendente',tipo:'pendente',enviados:500})]
    const r=recortarCampanhas(validarCampanhas(snapshot([...rows,rows[0]])),'2026-11-01','2026-11-27')
    expect(r.disparos).toHaveLength(1);expect(r.rotina).toHaveLength(1);expect(r.testes).toHaveLength(1);expect(r.pendentes).toHaveLength(1)
    expect(medirCampanhas(r.disparos,'enviados',true).valor).toBe(100)
    expect(medirCampanhas(r.campanhas,'enviados',true).valor).toBe(102)
    expect(medirCampanhas(r.campanhas,'custo',true).valor).toBe(81)
    expect(graficosCampanhas(r.campanhas,'2026-11-25','2026-11-25',true).series[0].pontos[0].enviados).toBe(102)
    expect(graficosCampanhas(r.disparos,'2026-11-25','2026-11-25',true).series[0].pontos[0].enviados).toBe(100)
  })
  it('substitui contadores cumulativos pelo último snapshot, sem somar nem usar máximo',()=>{
    const old=campanha({observadoEm:'2026-11-26T12:00:00-03:00',enviados:120}),latest=campanha()
    expect(validarCampanhas(snapshot([latest,old])).campanhas).toEqual([latest])
  })
  it('distingue mesmo ID em contas diferentes e campanhas diferentes com o mesmo nome/modelo',()=>{
    const d=validarCampanhas(snapshot([campanha(),campanha({conta:'conta-b'}),campanha({id:'campanha-2'})]))
    expect(d.campanhas).toHaveLength(3);expect(medirCampanhas(d.campanhas,'enviados',true).valor).toBe(300)
  })
  it('rejeita medidas conflitantes do mesmo instante',()=>{
    expect(()=>validarCampanhas(snapshot([campanha(),campanha({enviados:105})]))).toThrow('conflitantes')
  })
  it('filtra pela data de disparo em Brasília, não pela criação ou última medição',()=>{
    const c=campanha({disparadoEm:'2026-11-01T01:00:00Z'})
    expect(diaCampanha(c)).toBe('2026-10-31')
    const d=snapshot([c]);expect(recortarCampanhas(d,'2026-11-01','2026-11-27').disparos).toHaveLength(0)
    expect(recortarCampanhas(d,'2026-10-01','2026-10-31').disparos).toHaveLength(1)
  })
  it('não inventa data de disparo para agendadas, rascunhos ou registros sem data',()=>{
    const d=snapshot([campanha({disparadoEm:null,status:'Agendada'})]);const r=recortarCampanhas(d,'2026-11-01','2026-11-27')
    expect(r.disparos).toHaveLength(0);expect(r.semData).toHaveLength(1)
  })
  it('preserva campanhas sem marca no consolidado e respeita filtros de marca/evento',()=>{
    const d=snapshot([campanha(),campanha({id:'2',marca:null,evento:null}),campanha({id:'3',marca:'Eletrovias',evento:'Black'})])
    expect(recortarCampanhas(d,'2026-11-01','2026-11-27').disparos).toHaveLength(3)
    expect(recortarCampanhas(d,'2026-11-01','2026-11-27','Inpot','Visita').disparos).toHaveLength(1)
  })
  it('não converte ausência de medição nem catálogo incompleto em zero',()=>{
    expect(medirCampanhas([],'enviados',false).valor).toBeNull()
    expect(medirCampanhas([],'enviados',true).valor).toBe(0)
    expect(medirCampanhas([campanha({cliques:null})],'cliques',true)).toEqual({valor:null,medidos:0,total:1,parcial:true})
    expect(medirCampanhas([campanha(),campanha({id:'2',custo:null,origemCusto:null})],'custo',true)).toEqual({valor:40.5,medidos:1,total:2,parcial:true})
  })
  it('não inclui métricas de modelos pendentes nos cartões ou gráficos de campanhas',()=>{
    const d=snapshot();d.catalogoCompleto=false;d.pendencias=[{conta:'a',id:'modelo',nome:'Black',marca:'Inpot',inicio:'2026-11-14',fim:'2026-11-26',enviados:999,entregues:998,motivo:'ID da campanha pendente'}]
    const r=recortarCampanhas(validarCampanhas(d),'2026-11-01','2026-11-27')
    expect(medirCampanhas(r.disparos,'enviados',false).valor).toBeNull();expect(graficosCampanhas(r.disparos,'2026-11-01','2026-11-27',false).series).toEqual([])
  })
  it.each([{id:''},{enviados:-1},{cliques:1.5},{custo:10,origemCusto:null},{disparadoEm:'2026-11-25T13:00:00'}])('rejeita identidade, métrica ou fuso inválido %j',changes=>{
    expect(()=>validarCampanhas(snapshot([campanha(changes)]))).toThrow()
  })
  it('soma valores monetários em centavos e os gráficos usam a mesma população',()=>{
    const rows=[campanha({custo:0.1}),campanha({id:'2',custo:0.2})]
    expect(medirCampanhas(rows,'custo',true).valor).toBe(0.3)
    expect(graficosCampanhas(rows,'2026-11-25','2026-11-25',true).series[0].custo).toBe(0.3)
  })
})
