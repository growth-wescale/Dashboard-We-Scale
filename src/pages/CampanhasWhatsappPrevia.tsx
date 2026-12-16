import { campanhasApi, disparosAtivos } from '@/lib/previaWhatsapp'
import { useEffect, useMemo, useState } from 'react'
import { useAcesso } from '@/contexts/AcessoContext'
import { supabase } from '@/lib/supabase'
import { PERM_GASTOS_WHATSAPP } from '@/lib/permissoes'
import { brl, num } from '@/lib/consumoWhatsapp'
import { GraficosWhatsapp } from '@/components/GraficosWhatsapp'
import { camposCampanha, diaCampanha, graficosCampanhas, medirCampanhas, recortarCampanhas, recortarModelos, resumirCliques, validarCampanhas, type CampanhaWhatsapp, type FotografiaCampanhas, type MetricaCampanha } from '@/lib/campanhasWhatsapp'
import { DisparosWhatsapp } from './DisparosWhatsapp'
import { validarRD, type ResumoRD } from '@/lib/disparosWhatsapp'
import './GastosWhatsapp.css'

const titulos: Record<MetricaCampanha, string> = { enviados: 'Enviadas', entregues: 'Entregues', lidos: 'Aberturas', cliques: 'Cliques', custo: 'Custo estimado' }
const formatar = (campo: MetricaCampanha, valor: number | null) => campo === 'custo' ? brl(valor) : num(valor)
const diaBr = (d: string | null) => d ? d.split('-').reverse().join('/') : 'Data pendente'

function Tabela({ rows }: { rows: CampanhaWhatsapp[] }) {
  return rows.length ? <div className="wa-scroll"><table><thead><tr>{['Disparo · Brasília','Campanha','Marca','Status',...camposCampanha.map(k => titulos[k])].map(t => <th key={t}>{t}</th>)}</tr></thead>
    <tbody>{rows.map(r => <tr key={JSON.stringify([r.conta,r.id])}><td>{diaBr(diaCampanha(r))}</td><th scope="row">{r.nome}<small>Campanha {r.id} · conta {r.conta}</small>{r.modelo && <small>Modelo: {r.modelo}</small>}</th><td>{r.marca ?? 'Marca pendente'}</td><td>{r.status}</td>{camposCampanha.map(k => <td key={k}>{formatar(k,r[k])}{k === 'custo' && r.origemCusto && <small>{r.origemCusto}</small>}</td>)}</tr>)}</tbody>
  </table></div> : <p>Nenhuma campanha identificada neste recorte.</p>
}

export function ResumoCampanhas({ dados }: { dados: FotografiaCampanhas }) {
  const [inicio,setInicio] = useState(dados.fim.slice(0,7)+'-01'), [fim,setFim] = useState(dados.fim)
  const [marca,setMarca] = useState(''), [evento,setEvento] = useState('')
  const [somenteLinks,setSomenteLinks] = useState(false)
  const [busca,setBusca] = useState('')
  const marcas = [...new Set([...dados.campanhas.map(r=>r.marca ?? 'Marca pendente'),...dados.pendencias.map(r=>r.marca)])].sort()
  const eventos = [...new Set(dados.campanhas.map(r=>r.evento).filter((r): r is string=>r!==null))].sort()
  const valido = inicio >= dados.inicio && fim <= dados.fim && inicio <= fim && !!inicio && !!fim
  const recorte = useMemo(()=>valido ? recortarCampanhas(dados,inicio,fim,marca,evento) : null,[dados,inicio,fim,marca,evento,valido])
  if (!recorte) return <><p role="alert">Período inválido.</p><button onClick={()=>{setInicio(dados.inicio);setFim(dados.fim)}}>Restaurar período</button></>
  const { campanhas,disparos,rotina,testes,pendentes,semData } = recorte
  const grupos = [...new Set(disparos.map(r=>r.evento ?? 'Sem evento associado'))].sort()
  const modelos = recortarModelos(dados.pendencias,inicio,fim,marca)
  const resumo = resumirCliques(modelos)
  const termo = busca.trim().toLowerCase()
  const exibidos = modelos.filter(r => (!somenteLinks || (r.links ?? 0) > 0)
      && (!termo || r.nome.toLowerCase().includes(termo) || r.id.includes(termo)))
    .sort((a,b) => (b.links ?? -1) - (a.links ?? -1) || b.fim.localeCompare(a.fim))
  const aguardaCatalogo = !dados.catalogoCompleto && dados.campanhas.length === 0
  return <>
    <div className="wa-toolbar"><label>De<input type="date" value={inicio} min={dados.inicio} max={dados.fim} onChange={e=>setInicio(e.target.value)}/></label><label>Até<input type="date" value={fim} min={dados.inicio} max={dados.fim} onChange={e=>setFim(e.target.value)}/></label>
      <label>Marca<select value={marca} onChange={e=>setMarca(e.target.value)}><option value="">Todas as marcas</option>{marcas.map(m=><option key={m}>{m}</option>)}</select></label>
      {!!eventos.length && <label>Evento<select value={evento} onChange={e=>setEvento(e.target.value)}><option value="">Todos os eventos</option>{eventos.map(e=><option key={e}>{e}</option>)}</select></label>}
    </div>
    {aguardaCatalogo && <p role="status" className="wa-note">O catálogo de campanhas ainda não está disponível na ouro. Os volumes abaixo são por modelo de mensagem.</p>}
    {!aguardaCatalogo && <>
    <p className="wa-note">Métricas da ouro · campanhas de disparo e testes identificados. Rotina e pendências ficam fora dos indicadores.</p>
    {!dados.catalogoCompleto && <p role="status" className="wa-note">Os totais representam somente as campanhas identificadas na ouro. “—” indica informação ainda indisponível.</p>}
    <div className="wa-kpis">{camposCampanha.map(k=>{
      const m=medirCampanhas(campanhas,k,dados.catalogoCompleto)
      return <article key={k}><h2>{titulos[k]}</h2><strong>{formatar(k,m.valor)}</strong>{m.parcial&&<small>{m.total ? `${m.medidos} de ${m.total} campanhas com medição · cobertura parcial` : 'Medição por campanha ainda indisponível'}</small>}</article>
    })}</div>
    <p className="wa-note">{campanhas.length} campanhas identificadas na ouro neste recorte: {disparos.length} disparos e {testes.length} testes. Os testes estão incluídos no custo total. Aberturas são mensagens lidas; cliques dependem da medição da campanha. O custo não inclui o consumo geral das contas.</p>
    <GraficosWhatsapp consumo={graficosCampanhas(campanhas,inicio,fim,dados.catalogoCompleto)}/>
    <p className="wa-note">Os gráficos agrupam os totais de cada campanha pela data do disparo em Brasília. Aberturas e cliques podem ocorrer depois do envio.</p>
    <section className="wa-section"><h2>Disparos e testes</h2><div className="wa-scroll"><table><thead><tr><th>Finalidade</th><th>Campanhas</th>{camposCampanha.map(k=><th key={k}>{titulos[k]}</th>)}</tr></thead><tbody>{([{nome:'Disparos',rows:disparos},{nome:'Testes',rows:testes}]).map(({nome,rows})=><tr key={nome}><th scope="row">{nome}</th><td>{rows.length}</td>{camposCampanha.map(k=>{const m=medirCampanhas(rows,k,dados.catalogoCompleto);return <td key={k}>{formatar(k,m.valor)}{m.parcial&&<small>Cobertura parcial</small>}</td>})}</tr>)}</tbody></table></div></section>
    <section className="wa-section"><h2>Disparos por evento</h2>{grupos.length ? grupos.map(g=>{
      const rows=disparos.filter(r=>(r.evento??'Sem evento associado')===g)
      return <details className="wa-event" key={g}><summary><span><strong>{g}</strong><small>{rows.length} campanhas</small></span>{(['entregues','lidos','cliques','custo'] as const).map(k=>{const m=medirCampanhas(rows,k,dados.catalogoCompleto);return <span className="wa-event-metrica" key={k}><small>{titulos[k]}</small><b>{formatar(k,m.valor)}</b>{m.parcial&&<small>Parcial · {m.medidos}/{m.total}</small>}</span>})}</summary><Tabela rows={rows}/></details>
    }):<p>Aguardando identificação das campanhas para montar os eventos.</p>}</section>
    <section className="wa-section"><h2>Campanhas de disparo</h2><Tabela rows={disparos}/></section>
    <section className="wa-section"><h2>Campanhas de teste · incluídas no total</h2><Tabela rows={testes}/></section>
    <section className="wa-section"><h2>Fora dos totais de campanhas</h2>{[
      ['Rotina',rotina],['Classificação pendente',pendentes],['Sem data de disparo confirmada',semData],
    ].map(([nome,rows])=><details key={String(nome)}><summary>{String(nome)} · {(rows as CampanhaWhatsapp[]).length} campanhas</summary><Tabela rows={rows as CampanhaWhatsapp[]}/></details>)}</section>
    </>}
    {!evento && <section className="wa-section"><h2>Interações por modelo · vínculo com campanha pendente</h2>
      <p>Estes dados incluem rotina, disparos e testes. A ouro ainda não permite identificar os contatos que clicaram nem atribuir estas interações às campanhas.</p>
      {resumo.total > 0 ? <>
        <div className="wa-kpis">
          <article><h2>Cliques em links</h2><strong>{num(resumo.links)}</strong></article>
          <article><h2>Respostas rápidas</h2><strong>{num(resumo.respostas)}</strong></article>
          <article><h2>Modelos com atividade</h2><strong>{num(modelos.length)}</strong></article>
        </div>
        <p>Última atividade em {diaBr(resumo.ultimo)} UTC. Medição por tipo em {num(resumo.medidos)} de {num(resumo.total)} combinações de conta, modelo e dia. Cada contato pode clicar várias vezes.</p>
      </> : <p>Sem detalhamento diário no recorte.</p>}
      <details open={aguardaCatalogo}>
        <summary>Detalhar modelos por conta</summary>
        <div className="wa-toolbar">
          <label>Buscar na tabela<input type="search" value={busca} onChange={e=>setBusca(e.target.value)} placeholder="Nome ou ID do modelo"/></label>
          <label style={{display:'flex',alignItems:'center'}}><input type="checkbox" checked={somenteLinks} onChange={e=>setSomenteLinks(e.target.checked)}/> Somente modelos com cliques em links</label>
        </div>
        <p className="wa-note">{exibidos.length} de {modelos.length} modelos. “Parcial” indica dias sem medição confiável. “—” indica dado indisponível ou divergente. As interações somam cliques em links e respostas rápidas.</p>
        <div className="wa-scroll"><table>
          <thead><tr>{['Marca da conta','Modelo','Janela medida · UTC','Enviadas','Entregues','Cliques em links','Respostas rápidas','Interações'].map(t=><th key={t}>{t}</th>)}</tr></thead>
          <tbody>{exibidos.map(r=><tr key={JSON.stringify([r.conta,r.id])}>
            <td>{r.marca}</td><th scope="row">{r.nome}<small>{r.id} · conta {r.conta}</small></th>
            <td>{diaBr(r.inicio)} a {diaBr(r.fim)}</td><td>{num(r.enviados)}</td><td>{num(r.entregues)}</td>
            <td>{num(r.links)}</td><td>{num(r.respostas)}</td><td>{num(r.cliques)}{r.parcial && <small>{r.parcial}</small>}</td>
          </tr>)}</tbody>
        </table></div>
      </details>
    </section>}
  </>
}

export function CampanhasWhatsappPrevia() {
  const { pode }=useAcesso(), autorizado=pode(PERM_GASTOS_WHATSAPP)
  const [dados,setDados]=useState<FotografiaCampanhas|ResumoRD|null>(null),[erro,setErro]=useState(false),[tentativa,repetir]=useState(0)
  useEffect(()=>{
    if (!autorizado) return
    const controller=new AbortController();setErro(false)
    void (async()=>{
      const {data:{session}}=await supabase.auth.getSession()
      if(!session) throw new Error()
      const r=await fetch(campanhasApi + '/resumo',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+session.access_token},body:'{}',signal:controller.signal})
      if(!r.ok) throw new Error()
      const raw=await r.json()
      const snapshot=disparosAtivos||raw?.versao===4?validarRD(raw):validarCampanhas(raw)
      if(!controller.signal.aborted)setDados(snapshot)
    })().catch(()=>{if(!controller.signal.aborted)setErro(true)})
    return()=>controller.abort()
  },[autorizado,tentativa])
  return <main className="wa-page"><header><h1>Disparos de WhatsApp</h1><p>{disparosAtivos?'Histórico de campanhas · Atualização por lote':'Prévia local'}{dados&&` · Conferência de ${new Date(dados.gerado).toLocaleString('pt-BR',{timeZone:'America/Sao_Paulo'})} (Brasília)`}</p></header>
    {!autorizado?<p>Acesso restrito.</p>:erro?<div role="alert">Não foi possível carregar as campanhas. <button onClick={()=>repetir(v=>v+1)}>Tentar novamente</button></div>:dados?dados.versao===4?<DisparosWhatsapp dados={dados}/>:<ResumoCampanhas dados={dados}/>:<p role="status">Carregando campanhas…</p>}
  </main>
}
