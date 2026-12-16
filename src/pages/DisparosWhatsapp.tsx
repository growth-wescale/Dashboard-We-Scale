import { campanhasApi, disparosAtivos } from '@/lib/previaWhatsapp'
import { useEffect, useRef, useState } from 'react'
import { supabase } from '@/lib/supabase'
import { num, brl } from '@/lib/consumoWhatsapp'
import { GraficosWhatsapp } from '@/components/GraficosWhatsapp'
import {
  graficoRD,
  medirRD,
  planilhaRD,
  publicoRD,
  validarContatosRD,
  type CampanhaRD,
  type ContatoRD,
  type ResumoRD,
} from '@/lib/disparosWhatsapp'

const dataBR = (s: string) => s.split('-').reverse().join('/')
const opcoes = (rows: CampanhaRD[], k: 'marca' | 'tipo' | 'grupo') => [...new Set(rows.map((r) => r[k]))].sort()
const oficiais = (rows: CampanhaRD[]) => rows.filter((x) => x.tipo === 'Disparo' && x.cliques > 0)

function Detalhes({ rows, fechar }: { rows: CampanhaRD[]; fechar: () => void }) {
  const modal = useRef<HTMLDialogElement>(null)
  const [lista, setLista] = useState<ContatoRD[] | null>(null)
  const [erro, setErro] = useState('')
  const [rever, setRever] = useState(false)
  useEffect(() => {
    const ac = new AbortController()
    modal.current?.showModal()
    void (async () => {
      const {
        data: { session },
      } = await supabase.auth.getSession()
      if (!session) throw Error()
      const r = await fetch(campanhasApi + '/contatos', {
        method: 'POST',
        cache: 'no-store',
        signal: ac.signal,
        headers: { Authorization: 'Bearer ' + session.access_token, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ids: rows.map((x) => x.id) }),
      })
      if (r.status === 403) return setErro('A consulta nominal é exclusiva do operador autorizado.')
      if (!r.ok) throw Error()
      const dados = validarContatosRD(await r.json(), rows)
      if (!ac.signal.aborted) setLista(dados)
    })().catch(() => {
      if (!ac.signal.aborted)
        setErro('Não foi possível conferir os contatos. Atualize a página antes de tentar de novo.')
    })
    return () => ac.abort()
  }, [rows])
  const publico = publicoRD(lista ?? [], rows)
  const revisar = (lista ?? []).filter((c) => c.revisar)
  function baixar() {
    const link = document.createElement('a')
    link.href = URL.createObjectURL(new Blob([planilhaRD(publico)], { type: 'text/csv;charset=utf-8' }))
    link.download = 'cliques-whatsapp.csv'
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 1000)
  }
  return (
    <dialog ref={modal} className="rd-dialog" onClose={fechar} aria-labelledby="rd-titulo">
      <header>
        <h2 id="rd-titulo">Cliques · {rows.length === 1 ? rows[0].nome : rows.length + ' campanhas'}</h2>
        <button onClick={() => modal.current?.close()}>Fechar</button>
      </header>
      {erro ? (
        <p role="alert">{erro}</p>
      ) : lista === null ? (
        <p role="status">Conferindo contatos…</p>
      ) : (
        <>
          <p>
            Somente disparos. A planilha reúne um registro por telefone com entrega e clique em link
            confirmados. Telefones com clique em teste ficam em revisão. O e-mail exige correspondência de ID e
            telefone. Confira as permissões de contato antes de reutilizar a lista.
          </p>
          <p role="status">
            <strong>{num(publico.filter((c) => !!c.email).length)}</strong> com e-mail confirmado ·{' '}
            {num(publico.filter((c) => !c.email).length)} sem e-mail confirmado. Os campos sem confirmação ficam
            em branco na planilha.
          </p>
          <div className="wa-toolbar">
            <div className="wa-toggle">
              <button aria-pressed={!rever} onClick={() => setRever(false)}>
                Telefones únicos ({publico.length})
              </button>
              <button aria-pressed={rever} onClick={() => setRever(true)}>
                Revisar ({revisar.length})
              </button>
            </div>
            {!rever && (
              <button disabled={!publico.length} onClick={baixar}>
                Baixar planilha CSV
              </button>
            )}
          </div>
          <div className="wa-scroll">
            <table>
              <thead>
                <tr>
                  <th>Nome</th>
                  <th>E-mail</th>
                  <th>Telefone</th>
                  <th>Campanhas</th>
                  <th>Cliques</th>
                  {rever && <th>Motivo da revisão</th>}
                </tr>
              </thead>
              <tbody>
                {(rever ? revisar : publico).map((c, i) => (
                  <tr key={i}>
                    <td>{c.nome || '—'}</td>
                    <td>{c.email || '—'}</td>
                    <td>{c.telefone || '—'}</td>
                    <td>{'campanhas' in c ? c.campanhas : rows.find((x) => x.id === c.id)?.nome}</td>
                    <td>{c.cliques}</td>
                    {'status' in c && (
                      <td>
                        {c.motivo} · {c.status}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </>
      )}
    </dialog>
  )
}

function Tabela({
  rows,
  por,
  abrir,
  permitido = false,
}: {
  permitido?: boolean
  rows: CampanhaRD[]
  por: 'marca' | 'grupo' | 'id'
  abrir: (r: CampanhaRD[]) => void
}) {
  const grupos =
    por === 'id' ? rows.map((x) => [x]) : opcoes(rows, por).map((v) => rows.filter((x) => x[por] === v))
  const titulo = { marca: 'Resumo por marca', grupo: 'Envios por finalidade', id: 'Campanhas' }[por]
  return (
    <section className="wa-section rd-tabela">
      <h2>{titulo}</h2>
      <div className="wa-scroll">
        <table aria-label={titulo}>
          <thead>
            <tr>
              <th>{por === 'id' ? 'Campanha · processamento' : por === 'marca' ? 'Marca' : 'Finalidade'}</th>
              <th>Base</th>
              <th>Enviadas</th>
              <th>Entregues</th>
              <th>Lidas</th>
              <th>Cliques</th>
              <th>Taxa de cliques</th>
              <th>Falhas</th>
              <th>Custo est.</th>
            </tr>
          </thead>
          <tbody>
            {grupos.map((grupo) => {
              const t = medirRD(grupo),
                x = grupo[0]
              const ver = permitido && por === 'id' && oficiais(grupo).length > 0
              return (
                <tr key={x[por]}>
                  <th scope="row">
                    {por === 'id' ? x.nome : x[por]}
                    {por === 'id' && (
                      <small>
                        {dataBR(x.dia)} · {x.marca} · {x.tipo}
                      </small>
                    )}
                  </th>
                  <td>{num(t.total)}</td>
                  <td>
                    {num(t.enviados)}
                    <small>{t.envio}</small>
                  </td>
                  <td>
                    {num(t.entregues)}
                    <small>{t.entrega}</small>
                  </td>
                  <td>
                    {num(t.lidos)}
                    <small>{t.leitura}</small>
                  </td>
                  <td>
                    {ver ? (
                      <button aria-label={'Ver cliques de ' + x.nome} onClick={() => abrir(grupo)}>
                        {num(t.cliques)}
                      </button>
                    ) : (
                      num(t.cliques)
                    )}
                    {!!t.revisar && <small>{t.revisar} a revisar</small>}
                  </td>
                  <td>{t.ctr}</td>
                  <td>{num(t.falhas)}</td>
                  <td>{brl(t.custo)}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

export function DisparosWhatsapp({ dados }: { dados: ResumoRD }) {
  const todos = dados.campanhas
  const datas = todos.map((x) => x.dia).sort()
  const ultimo = datas.at(-1) ?? ''
  const [inicio, setInicio] = useState(ultimo.slice(0, 7) + '-01'),
    [fim, setFim] = useState(ultimo)
  const [marca, setMarca] = useState(''),
    [tipo, setTipo] = useState(''),
    [grupo, setGrupo] = useState(''),
    [busca, setBusca] = useState('')
  const [metricas, setMetricas] = useState(false)
  const [selecao, abrir] = useState<CampanhaRD[] | null>(null)
  const rows = todos
    .filter(
      (x) =>
        x.dia >= inicio &&
        x.dia <= fim &&
        (!marca || x.marca === marca) &&
        (!tipo || x.tipo === tipo) &&
        (!grupo || x.grupo === grupo) &&
        x.nome.toLowerCase().includes(busca.trim().toLowerCase()),
    )
    .reverse()
    .sort((a, b) => b.dia.localeCompare(a.dia))
  const t = medirRD(rows),
    testes = medirRD(rows.filter((x) => x.tipo === 'Teste'))
  const permitido = !disparosAtivos || dados.podeExportar === true
  const campanhas = oficiais(rows)
  const cards = metricas
    ? [
        ['Destinatários processados', num(t.total), num(t.falhas) + ' falhas'],
        ['Enviadas', num(t.enviados), t.envio + ' da base'],
        ['Entregues', num(t.entregues), t.entrega + ' das enviadas'],
        ['Lidas', num(t.lidos), t.leitura + ' das entregues'],
        ['Cliques em links', num(t.cliques), num(t.comClique) + ' registros com clique'],
        ['Taxa de cliques', t.ctr, num(t.comClique - t.revisar) + ' entregas com clique'],
      ]
    : [
        ['Enviadas', num(t.enviados), num(rows.length) + ' campanhas no filtro'],
        ['Entregues', num(t.entregues), t.entrega + ' das enviadas'],
        ['Custo RD estimado', brl(t.custo), 'Inclui ' + brl(testes.custo) + ' em testes'],
      ]
  const finalidade = rows.map((x) => ({ ...x, grupo: x.tipo === 'Disparo' ? x.grupo : x.tipo }))
  return (
    <>
      <div className="wa-toggle rd-abas" role="group" aria-label="Análise">
        <button aria-pressed={!metricas} onClick={() => setMetricas(false)}>
          Gastos
        </button>
        <button aria-pressed={metricas} onClick={() => setMetricas(true)}>
          Métricas
        </button>
      </div>
      <p className="wa-note">
        RD Conversas · {todos.length} relatórios conhecidos · Processamento em Brasília, de{' '}
        {dataBR(datas[0] ?? '')} a {dataBR(ultimo)}. Inventário de IDs conhecido, sem mensagens de rotina.
      </p>
      {!!dados.pendentes.length && (
        <details>
          <summary>{dados.pendentes.length} relatórios fora dos totais</summary>
          {dados.pendentes.join(' · ')}
        </details>
      )}
      <div className="wa-toolbar">
        <label>
          De
          <input
            type="date"
            value={inicio}
            min={datas[0]}
            max={fim}
            onChange={(e) => setInicio(e.target.value)}
          />
        </label>
        <label>
          Até
          <input type="date" value={fim} min={inicio} max={ultimo} onChange={(e) => setFim(e.target.value)} />
        </label>
        <label>
          Marca
          <select value={marca} onChange={(e) => setMarca(e.target.value)}>
            <option value="">Todas as marcas</option>
            {opcoes(todos, 'marca').map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Tipo
          <select value={tipo} onChange={(e) => setTipo(e.target.value)}>
            <option value="">Todos os tipos</option>
            {opcoes(todos, 'tipo').map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Tema
          <select value={grupo} onChange={(e) => setGrupo(e.target.value)}>
            <option value="">Todas</option>
            {opcoes(todos, 'grupo').map((x) => (
              <option key={x}>{x}</option>
            ))}
          </select>
        </label>
        <label>
          Campanha
          <input
            type="search"
            value={busca}
            placeholder="Buscar por nome"
            onChange={(e) => setBusca(e.target.value)}
          />
        </label>
        <button
          onClick={() => {
            setInicio(datas[0])
            setFim(ultimo)
            setMarca('')
            setTipo('')
            setGrupo('')
            setBusca('')
          }}
        >
          Todo o histórico
        </button>
      </div>
      {!inicio || !fim || fim < inicio || inicio < datas[0] || fim > ultimo ? (
        <p>Selecione datas dentro do período disponível.</p>
      ) : !rows.length ? (
        <p>Sem campanhas conhecidas neste filtro.</p>
      ) : (
        <>
          <div className="wa-kpis">
            {cards.map(([titulo, n, legenda]) => (
              <article key={titulo}>
                <h2>{titulo}</h2>
                <strong>{n}</strong>
                <small>{legenda}</small>
              </article>
            ))}
          </div>
          <p className="wa-note">
            Estimativa de R$ 0,45 por envio com status enviada, entregue ou lida. Testes e aprovações entram no
            custo. Marca e finalidade são classificadas pelo nome da campanha.
          </p>
          {metricas && (
            <>
              <p className="wa-note">
                Taxa de cliques = entregas com pelo menos um clique em link ÷ entregas. {num(t.revisar)}{' '}
                registros com clique sem entrega confirmada ficam fora da taxa. Outras interações registradas à
                parte ({num(t.outros)}).
              </p>
              {!permitido && <p className="wa-note">Contatos e exportação restritos ao operador autorizado.</p>}
              {permitido && !!campanhas.length && (
                <button onClick={() => abrir(campanhas)}>Ver contatos com clique · somente disparos</button>
              )}
              <Tabela rows={rows} por="id" permitido={permitido} abrir={abrir} />
              <Tabela rows={rows} por="marca" abrir={abrir} />
              <Tabela rows={finalidade} por="grupo" abrir={abrir} />
            </>
          )}
          <GraficosWhatsapp consumo={graficoRD(rows, inicio, fim)} soMensagens={metricas} />
        </>
      )}
      {permitido && selecao && <Detalhes rows={selecao} fechar={() => abrir(null)} />}
    </>
  )
}
