/**
 * Relatório Clara × bot (Vendas › Relatórios): decide se a Clara (IA que abre a conversa
 * no WhatsApp) fica, comparando com o bot que fazia isso antes.
 * Desenho: docs/superpowers/specs/2026-12-17-relatorio-clara-vs-bot-design.md
 *
 * Abre fora do menu, numa guia própria (como o relatório da marca). Os números saem de
 * `montarRelatorioClara`, sobre as bases ao vivo da Visão Macro + `vw_clara_lead`.
 */

import { useEffect, useMemo, useState } from 'react'
import { useFunilVendas } from '@/hooks/useFunilVendas'
import { useFunilEventos } from '@/hooks/useFunilEventos'
import { useClaraLeads } from '@/hooks/useClaraLeads'
import { todayLocal } from '@/lib/dateUtils'
import { montarRelatorioClara, textoVeredito, type LinhaSemana, type RelatorioClaraDados } from '@/lib/relatorioClara/montar'
import type { Diferenca } from '@/lib/relatorioClara/estatistica'
import type { LeadClara } from '@/lib/relatorioClara/leads'
import { CORTE_TERMOMETRO, DATA_DECISAO, DIAS_REUNIAO, DIAS_SQL, HORAS_ABERTURA, JANELA_DECISAO, MIN_LEADS_MARCA, MIN_SEMANAS } from '@/constants/claraCortes'
import { SimpleDealsDrawer } from '@/components/ui/SimpleDealsDrawer'
import type { FunnelRow } from '@/lib/funnelTypes'

const FONTES = 'https://fonts.googleapis.com/css2?family=Bricolage+Grotesque:opsz,wght@12..96,500;12..96,700&family=IBM+Plex+Sans:wght@400;500;600&family=IBM+Plex+Mono:wght@500&display=swap'
const COR_CLARA = '#1d6fa5'
/** No gráfico semanal, menos que isso é ruído. */
const MIN_LEADS_SEMANA = 20

const fmtInt = (n: number) => n.toLocaleString('pt-BR')
const fmtPct = (p: number | null) =>
  p === null ? '—' : `${(p * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })}%`
const fmtPontos = (p: number) => {
  const v = (p * 100).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })
  return `${p > 0 ? '+' : p < 0 ? '−' : ''}${v.replace('-', '')}`
}
const fmtDia = (dia: string) => `${dia.slice(8, 10)}/${dia.slice(5, 7)}`
const fmtDiaAno = (dia: string) => `${fmtDia(dia)}/${dia.slice(0, 4)}`
const fmtDias = (d: number | null) =>
  d === null ? '—' : `${d.toLocaleString('pt-BR', { maximumFractionDigits: 1 })} ${d === 1 ? 'dia' : 'dias'}`

function agoraLegivel(): string {
  const d = new Date()
  return `${fmtDia(todayLocal())}, ${String(d.getHours()).padStart(2, '0')}h${String(d.getMinutes()).padStart(2, '0')}`
}

interface Lista { titulo: string; subtitulo: string; leads: LeadClara[] }

export function RelatorioClara() {
  const hoje = todayLocal()
  const { data: rows, loading: lr, error: er } = useFunilVendas('Inbound')
  const { data: eventos, loading: le, error: ee } = useFunilEventos({ enabled: true, origem: 'Inbound' })
  const { data: clara, loading: lc, error: ec } = useClaraLeads()
  const carregando = (lr && rows.length === 0) || (le && eventos.length === 0) || (lc && clara.length === 0)
  const erro = er ?? ee ?? ec

  const [foto, setFoto] = useState(agoraLegivel)
  useEffect(() => { setFoto(agoraLegivel()) }, [rows, eventos, clara])
  const [lista, setLista] = useState<Lista | null>(null)

  const dados = useMemo<RelatorioClaraDados | null>(
    () => (carregando ? null : montarRelatorioClara({ rows, eventos, clara, hoje })),
    [carregando, rows, eventos, clara, hoje],
  )

  useEffect(() => { document.title = 'Clara × bot' }, [])
  useEffect(() => {
    if (document.querySelector(`link[href="${FONTES}"]`)) return
    const link = document.createElement('link')
    link.rel = 'stylesheet'
    link.href = FONTES
    document.head.appendChild(link)
  }, [])

  const abrir = (titulo: string, subtitulo: string, leads: LeadClara[]) => setLista({ titulo, subtitulo, leads })

  return (
    <>
    <div className="rc">
      <style>{CSS}</style>
      <div className="wrap">
        {erro ? (
          <p className="note">Não foi possível carregar os dados: {erro}. Tente recarregar a página.</p>
        ) : !dados ? (
          <p className="note">Carregando os dados…</p>
        ) : (
          <Relatorio d={dados} foto={foto} abrir={abrir} />
        )}
      </div>
    </div>
      {/* Fora do .rc: a gaveta usa o tema do dashboard, não as cores do relatório. */}
      <SimpleDealsDrawer
        open={lista !== null}
        onClose={() => setLista(null)}
        title={lista?.titulo ?? ''}
        subtitle={lista?.subtitulo ?? ''}
        deals={(lista?.leads ?? []).map(l => l.row) as FunnelRow[]}
        accent={COR_CLARA}
      />
    </>
  )
}

type Abrir = (titulo: string, subtitulo: string, leads: LeadClara[]) => void

/** Número que abre a lista dos negócios. */
function Conta({ n, leads, titulo, subtitulo, abrir }: { n: number; leads: LeadClara[]; titulo: string; subtitulo: string; abrir: Abrir }) {
  if (n === 0) return <span className="num">0</span>
  return <button type="button" className="conta num" onClick={() => abrir(titulo, subtitulo, leads)}>{fmtInt(n)}</button>
}

function Relatorio({ d, foto, abrir }: { d: RelatorioClaraDados; foto: string; abrir: Abrir }) {
  const maduros = (ls: LeadClara[]) => ls.filter(l => l.sql7 !== null)
  return (
    <>
      <header>
        <span className="eyebrow">Expansão · Clara × bot</span>
        <h1>A Clara agenda mais que o bot?</h1>
        <div className="meta">
          <span>Atualizado: {foto}</span>
          <span>Origem: Inbound · lead novo, 1º negócio</span>
          <span>Data de corte: {d.corteUnico ? `${fmtDiaAno(d.corteUnico)}, todas as marcas` : `por marca, de ${fmtDia(primeiroCorte(d))} a ${fmtDia(ultimoCorte(d))}`}</span>
          <span>Decisão: {fmtDiaAno(DATA_DECISAO)}</span>
        </div>
      </header>

      <DatasCorte d={d} />

      <Veredito d={d} abrir={abrir} maduros={maduros} />
      <Reguas d={d} />
      <PorMarca d={d} abrir={abrir} />
      <Semanal d={d} />
      <Caminho d={d} abrir={abrir} />
      <Extras d={d} />
      <ComoLer />
    </>
  )
}

const primeiroCorte = (d: RelatorioClaraDados) => d.cortes.reduce((m, c) => (c.dia < m ? c.dia : m), d.cortes[0]?.dia ?? '')
const ultimoCorte = (d: RelatorioClaraDados) => d.cortes.reduce((m, c) => (c.dia > m ? c.dia : m), d.cortes[0]?.dia ?? '')

function DatasCorte({ d }: { d: RelatorioClaraDados }) {
  return (
    <section className="cortes">
      <div className="cortes-txt">
        <span className="eyebrow">Data de corte · entrada da Clara em produção</span>
        <p>
          Lead que virou MQL <b>antes</b> da data de corte da marca entra no lado do <b>bot</b>; a partir dela, no lado da <b>Clara</b>.
          {d.corteUnico
            ? ` Hoje a data é a mesma em todas as marcas: ${fmtDiaAno(d.corteUnico)}.`
            : ' Cada marca tem a sua: o dia em que a Clara entrou em produção nela.'}
        </p>
      </div>
      <ul>
        {d.cortes.map(c => (
          <li key={c.marca}><span>{c.marca}</span><b className="num">{fmtDiaAno(c.dia)}</b></li>
        ))}
      </ul>
    </section>
  )
}

function Veredito({ d, abrir, maduros }: { d: RelatorioClaraDados; abrir: Abrir; maduros: (ls: LeadClara[]) => LeadClara[] }) {
  const s = d.sql
  const t = textoVeredito(d)
  const leadsClara = maduros(d.leads.clara)
  const leadsBot = maduros(d.leads.bot)
  return (
    <section className={`veredito ${t.classe}`}>
      <span className="fase">
        {d.fase === 'oficial'
          ? `Veredito oficial · MQL da Clara da data de corte de cada marca até ${fmtDiaAno(JANELA_DECISAO.ate)}`
          : `Parcial · faltam ${fmtInt(d.diasParaDecisao)} ${d.diasParaDecisao === 1 ? 'dia' : 'dias'} para a decisão (${fmtDia(DATA_DECISAO)})`}
      </span>
      <h2>{t.titulo}</h2>
      {t.linha && <p className="linha">{t.linha}</p>}
      {s ? (
        <>
          <p className="taxas">
            SQL em {DIAS_SQL} dias: <b style={{ color: 'var(--accent)' }}>Clara {fmtPct(s.taxaClara)}</b> × <b>bot {fmtPct(s.taxaBot)}</b>
            {' '}<span className="dif">({fmtPontos(s.diferenca)} pontos)</span>
          </p>
          <p className="sub">
            Faixa de confiança: de {fmtPontos(s.inferior)} a {fmtPontos(s.superior)} pontos.
            {' '}<Conta n={leadsClara.length} leads={leadsClara} titulo="Leads da Clara na conta" subtitulo={`MQL com ${DIAS_SQL} dias completos`} abrir={abrir} /> leads da Clara
            {' '}· <Conta n={leadsBot.length} leads={leadsBot} titulo="Leads do bot na conta" subtitulo={`MQL com ${DIAS_SQL} dias completos`} abrir={abrir} /> do bot.
            {' '}A taxa do bot está pesada pelo mix de marcas e canais da Clara.
          </p>
          {d.projecao && (
            <p className="sub">
              {d.projecao === 'conclui' && `No ritmo atual de leads, mantida a diferença, dá para concluir em ${fmtDia(DATA_DECISAO)}.`}
              {d.projecao === 'nao_conclui' && `No ritmo atual de leads, mesmo mantida a diferença, nem em ${fmtDia(DATA_DECISAO)} vai dar para afirmar.`}
              {d.projecao === 'nao_esta_a_frente' && 'A Clara ainda não está à frente do bot.'}
            </p>
          )}
          {d.acompanhamento && (
            <p className="note">
              Acompanhamento (todos os leads da Clara até hoje, fora da decisão): Clara {fmtPct(d.acompanhamento.taxaClara)} × bot {fmtPct(d.acompanhamento.taxaBot)} ({fmtPontos(d.acompanhamento.diferenca)} pontos).
            </p>
          )}
          {s.semComparacao.leadsClara > 0 && (
            <p className="note">{fmtInt(s.semComparacao.leadsClara)} leads da Clara vieram de marca e canal que o bot não tinha: ficam fora da diferença.</p>
          )}
        </>
      ) : (
        <p className="sub">Nenhum lead da Clara (MQL a partir da data de corte da marca) completou {DIAS_SQL} dias ainda.</p>
      )}
    </section>
  )
}

function Reguas({ d }: { d: RelatorioClaraDados }) {
  const r = d.reguas
  const itens: { titulo: string; selo?: string; bot: string; clara: string; nota: string }[] = [
    { titulo: `SQL em ${DIAS_SQL} dias`, selo: 'principal', bot: fmtPct(r.sql7.bot), clara: fmtPct(r.sql7.clara), nota: 'reunião agendada no funil do Closer' },
    { titulo: `Reunião realizada em ${DIAS_REUNIAO} dias`, selo: 'trava', bot: fmtPct(r.reuniao21.bot), clara: fmtPct(r.reuniao21.clara), nota: 'Diagnóstico; se cair claramente, o veredito vira "atenção"' },
    { titulo: 'No-show', bot: fmtPct(r.noShow.bot), clara: fmtPct(r.noShow.clara), nota: 'entre quem agendou em 7 dias' },
    { titulo: 'Tempo até o SQL', bot: fmtDias(r.medianaDiasSql.bot), clara: fmtDias(r.medianaDiasSql.clara), nota: 'mediana, entre quem agendou em 7 dias' },
  ]
  return (
    <section>
      <div className="reguas">
        {itens.map(i => (
          <div key={i.titulo} className="regua">
            <span className="rt">{i.titulo}{i.selo && <span className={`chip ${i.selo === 'trava' ? 'trava' : ''}`}>{i.selo}</span>}</span>
            <div className="lado"><span>bot</span><b className="num">{i.bot}</b></div>
            <div className="lado clara"><span>Clara</span><b className="num">{i.clara}</b></div>
            <span className="rn">{i.nota}</span>
          </div>
        ))}
      </div>
      {(d.amadurecendo.clara > 0 || d.amadurecendo.bot > 0) && (
        <p className="note">
          Ainda amadurecendo (MQL há menos de {DIAS_SQL} dias, fora das taxas): {fmtInt(d.amadurecendo.clara)} da Clara
          {d.amadurecendo.bot > 0 ? ` e ${fmtInt(d.amadurecendo.bot)} do bot` : ''}.
        </p>
      )}
    </section>
  )
}

function PorMarca({ d, abrir }: { d: RelatorioClaraDados; abrir: Abrir }) {
  return (
    <section>
      <div className="sec-head">
        <span className="eyebrow">Por marca</span>
        <h2>SQL em {DIAS_SQL} dias, marca a marca</h2>
        <p className="sub">Só para olhar: o veredito é um só, para todas as marcas juntas. Com menos de {MIN_LEADS_MARCA} leads da Clara, a marca aparece como “pouco dado”.</p>
      </div>
      <div className="card scroll">
        <table>
          <thead><tr><th>Marca</th><th>Data de corte</th><th>Leads bot</th><th>Leads Clara</th><th>SQL 7d bot</th><th>SQL 7d Clara</th><th>Diferença</th><th></th></tr></thead>
          <tbody>
            {d.porMarca.map(m => {
              const bot = d.leads.bot.filter(l => l.marca === m.marca && l.sql7 !== null)
              const cl = d.leads.clara.filter(l => l.marca === m.marca && l.sql7 !== null)
              return (
                <tr key={m.marca}>
                  <td className="stage">{m.marca}</td>
                  <td>{fmtDia(d.cortes.find(c => c.marca === m.marca)?.dia ?? m.fimBot.slice(0, 10))}</td>
                  <td><Conta n={m.nBot} leads={bot} titulo={`${m.marca} · leads do bot`} subtitulo="MQL com 7 dias completos" abrir={abrir} /></td>
                  <td><Conta n={m.nClara} leads={cl} titulo={`${m.marca} · leads da Clara`} subtitulo="MQL com 7 dias completos" abrir={abrir} /></td>
                  <td className="num">{fmtPct(m.taxaBot)}</td>
                  <td className="num">{fmtPct(m.taxaClara)}</td>
                  <td className="num">{m.diferenca === null ? '—' : fmtPontos(m.diferenca)}</td>
                  <td>{m.poucoDado ? <span className="chip ign">pouco dado</span> : ''}</td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </section>
  )
}

function Semanal({ d }: { d: RelatorioClaraDados }) {
  const semanas = d.semanal
  if (semanas.length < 2) return null
  const W = 820, H = 240, P = { l: 44, r: 30, t: 14, b: 34 }
  /** Taxa da semana, ou null com poucos leads amadurecidos (ruído). */
  const tx = (s: LinhaSemana, lado: Lado) => (s[lado].maduros >= MIN_LEADS_SEMANA ? s[lado].taxa : null)
  const max = Math.max(0.05, ...semanas.flatMap(s => [tx(s, 'bot') ?? 0, tx(s, 'clara') ?? 0, tx(s, 'transicao') ?? 0])) * 1.15
  const x = (i: number) => P.l + (i * (W - P.l - P.r)) / (semanas.length - 1)
  const y = (t: number) => H - P.b - (t / max) * (H - P.t - P.b)
  const idx = new Map(semanas.map((s, i) => [s.semana, i]))
  const temTransicao = semanas.some(s => s.transicao.n > 0)
  const trechos = (lado: Lado, maduro: boolean) => {
    const segs: string[] = []
    let atual: string[] = []
    semanas.forEach((s, i) => {
      const t = tx(s, lado)
      const ok = t !== null && s.amadurecida === maduro
      if (ok) atual.push(`${x(i).toFixed(1)},${y(t).toFixed(1)}`)
      else if (atual.length) { segs.push(atual.join(' ')); atual = [] }
    })
    if (atual.length) segs.push(atual.join(' '))
    return segs
  }
  const ticks = [0, max / 2, max].map(t => Math.round(t * 100))
  const rotulos = semanas.filter((_, i) => i % Math.ceil(semanas.length / 8) === 0)
  const linha = (lado: Lado, cor: string, opacidade = 1) => (
    <g opacity={opacidade}>
      {trechos(lado, true).map((p, i) => <polyline key={`m${i}`} points={p} fill="none" stroke={cor} strokeWidth={2.2} />)}
      {trechos(lado, false).map((p, i) => <polyline key={`n${i}`} points={p} fill="none" stroke={cor} strokeWidth={2} strokeDasharray="4 4" />)}
      {semanas.map((s: LinhaSemana, i) => tx(s, lado) !== null
        ? <circle key={i} cx={x(i)} cy={y(tx(s, lado)!)} r={2.6} fill={cor}><title>{`${fmtDia(s.semana)}: ${fmtPct(tx(s, lado))} de ${s[lado].maduros} leads com 7 dias`}</title></circle>
        : null)}
    </g>
  )
  return (
    <section>
      <div className="sec-head">
        <span className="eyebrow">Semana a semana</span>
        <h2>SQL em {DIAS_SQL} dias, por semana do MQL</h2>
        <p className="sub">Tracejado: semana que ainda não completou os {DIAS_SQL} dias (o número vai subir). Linhas verticais: versões da Clara. Semana com menos de {MIN_LEADS_SEMANA} leads com {DIAS_SQL} dias completos fica sem ponto. A linha do bot junta as marcas: a subida de novembro é a Eletrovias entrando na conta (04/11), e ela converte mais que as outras.</p>
      </div>
      <div className="card scroll">
        <svg viewBox={`0 0 ${W} ${H}`} width="100%" style={{ minWidth: 560, display: 'block' }} role="img" aria-label="Taxa de SQL em 7 dias por semana, bot e Clara">
          {ticks.map(t => (
            <g key={t}>
              <line x1={P.l} x2={W - P.r} y1={y(t / 100)} y2={y(t / 100)} stroke="var(--line)" />
              <text x={P.l - 6} y={y(t / 100) + 4} textAnchor="end" className="eixo">{t}%</text>
            </g>
          ))}
          {d.versoes.map(v => {
            const i = idx.get(semanaSeg(v.dia))
            if (i === undefined) return null
            return (
              <g key={v.dia}>
                <line x1={x(i)} x2={x(i)} y1={P.t} y2={H - P.b} stroke="var(--accent)" strokeOpacity={0.35} strokeDasharray="2 3" />
                <title>{`${fmtDia(v.dia)}: ${v.rotulo}`}</title>
              </g>
            )
          })}
          {linha('bot', 'var(--muted)')}
          {linha('transicao', 'var(--accent)', 0.4)}
          {linha('clara', 'var(--accent)')}
          {rotulos.map(s => (
            <text key={s.semana} x={x(idx.get(s.semana)!)} y={H - 12} textAnchor="middle" className="eixo">{fmtDia(s.semana)}</text>
          ))}
        </svg>
        <div className="legend">
          <span><i style={{ background: 'var(--muted)' }} />bot</span>
          <span><i style={{ background: 'var(--accent)' }} />Clara (depois do corte)</span>
          {temTransicao && <span><i style={{ background: 'var(--accent)', opacity: 0.4 }} />Clara antes do corte (transição, fora da conta)</span>}
          {d.versoes.map(v => <span key={v.dia}>{fmtDia(v.dia)}: {v.rotulo}</span>)}
        </div>
      </div>
    </section>
  )
}

type Lado = 'bot' | 'clara' | 'transicao'

/** Segunda-feira da semana (mesma regra de `semanaDe`). */
function semanaSeg(dia: string): string {
  const t = Date.parse(`${dia}T00:00:00Z`)
  const wd = new Date(t).getUTCDay()
  return new Date(t - ((wd + 6) % 7) * 86_400_000).toISOString().slice(0, 10)
}

function Caminho({ d, abrir }: { d: RelatorioClaraDados; abrir: Abrir }) {
  const c = d.caminho
  const todos = d.leads.claraTodos
  const handoff = todos.filter(l => l.handoffMotivo)
  const ligacao = todos.filter(l => l.ligacaoIa)
  const sql = todos.filter(l => l.sqlDia !== null)
  const fora = d.leads.foraDepois
  const f = d.fora
  return (
    <section>
      <div className="sec-head">
        <span className="eyebrow">O caminho da Clara</span>
        <h2>O que acontece com quem ela atende</h2>
        <p className="sub">Leads novos que a Clara abriu a partir da data de corte de cada marca, inclusive os que ainda não completaram 7 dias.</p>
      </div>
      <div className="fluxo">
        <div><b><Conta n={c.abertos} leads={todos} titulo="Clara abriu a conversa" subtitulo="leads novos" abrir={abrir} /></b><span>conversas abertas</span></div>
        <div><b><Conta n={c.ligacaoIa} leads={ligacao} titulo="Ligação marcada pela Clara" subtitulo="tarefa “agendada por IA”" abrir={abrir} /></b><span>ligações marcadas pela Clara</span></div>
        <div><b><Conta n={c.handoff} leads={handoff} titulo="Passados a um humano" subtitulo="tarefa de hand-off" abrir={abrir} /></b><span>passados a um humano</span></div>
        <div><b><Conta n={c.sql} leads={sql} titulo="Viraram SQL" subtitulo="reunião agendada no funil do Closer, qualquer prazo" abrir={abrir} /></b><span>viraram SQL (qualquer prazo)</span></div>
      </div>
      {c.handoffPorMotivo.length > 0 && (
        <div className="card scroll">
          <table>
            <thead><tr><th>Motivo do hand-off</th><th>Leads</th></tr></thead>
            <tbody>
              {c.handoffPorMotivo.map(m => {
                const ls = handoff.filter(l => l.handoffMotivo!.trim().toLowerCase() === m.motivo.toLowerCase())
                return (
                  <tr key={m.motivo}>
                    <td className="stage quebra">{m.motivo}</td>
                    <td><Conta n={m.n} leads={ls} titulo={`Hand-off: ${m.motivo}`} subtitulo="leads da Clara" abrir={abrir} /></td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      )}
      <p className="note">
        Depois da data de corte, não passaram pela Clara (fora do veredito):{' '}
        <Conta n={f.botDepoisDoCorte} leads={fora.filter(l => l.motivoFora === 'bot_depois_do_corte')} titulo="Abertos pelo bot depois do corte" subtitulo="fora do veredito" abrir={abrir} /> abertos pelo bot,{' '}
        <Conta n={f.semAbertura} leads={fora.filter(l => l.motivoFora === 'sem_abertura')} titulo="Ninguém abriu a conversa" subtitulo="fora do veredito" abrir={abrir} /> sem nenhuma abertura,{' '}
        <Conta n={f.aberturaTardia} leads={fora.filter(l => l.motivoFora === 'abertura_tardia')} titulo="Conversa aberta mais de 24 h depois" subtitulo="fora do veredito" abrir={abrir} /> com a conversa aberta mais de {HORAS_ABERTURA} h depois e{' '}
        <Conta n={f.naoNovo} leads={fora.filter(l => l.motivoFora === 'nao_novo')} titulo="Lead que já tinha negócio" subtitulo="mesmo e-mail ou telefone nos 365 dias anteriores" abrir={abrir} /> que já tinham negócio antes.
        {f.transicao > 0 ? ` ${fmtInt(f.transicao)} leads da transição (entre o fim do bot e o início da Clara) também ficam fora.` : ''}
      </p>
    </section>
  )
}

function Extras({ d }: { d: RelatorioClaraDados }) {
  const t = d.termometro
  const form: Diferenca | null = d.conferenciaFormulario
  return (
    <section className="split">
      <div className="card pad">
        <h3>Termômetro do mês: Odonto Legacy</h3>
        <p className="sub">Marca sem Clara. Se ela também mudou de dezembro para cá, parte da diferença é do mês, não da Clara.</p>
        <p className="taxas">SQL em {DIAS_SQL} dias: <b>{fmtPct(t.antes)}</b> antes de {fmtDia(CORTE_TERMOMETRO.fimBot.slice(0, 10))} → <b>{fmtPct(t.depois)}</b> depois</p>
        <p className="note">{fmtInt(t.nAntes)} leads antes · {fmtInt(t.nDepois)} depois</p>
      </div>
      <div className="card pad">
        <h3>Conferência: Eletrovias só formulário da Meta</h3>
        <p className="sub">A LP nova da Eletrovias entrou junto com a Clara. O formulário nativo da Meta não mudou: se a Clara também ganha aqui, não é só a LP.</p>
        {form
          ? <p className="taxas">Clara <b style={{ color: 'var(--accent)' }}>{fmtPct(form.taxaClara)}</b> × bot <b>{fmtPct(form.taxaBot)}</b> <span className="dif">({fmtPontos(form.diferenca)} pontos)</span></p>
          : <p className="note">Ainda sem lead da Clara amadurecido nesse canal.</p>}
        {form && <p className="note">{fmtInt(form.nClara)} leads da Clara · {fmtInt(form.nBot)} do bot</p>}
      </div>
    </section>
  )
}

function ComoLer() {
  return (
    <footer>
      <span>Como ler · regras</span>
      <ul>
        <li>Entra o lead novo: Inbound, 1º negócio, sem outro negócio com o mesmo e-mail ou telefone nos 365 dias antes. Duplicados e testes ficam fora.</li>
        <li>Bot: MQL dos 90 dias antes da data de corte da marca (Eletrovias desde a 1ª LIVE, 04/11), com a conversa aberta pelo bot. Clara: MQL a partir da data de corte, com a conversa aberta pela Clara. Lead antes do corte que já foi atendido pela Clara fica fora dos dois lados. Bot e Clara só contam se abriram a conversa em até {HORAS_ABERTURA} h da criação do negócio (em setembro, metade das aberturas do bot saiu dias depois, com a cadência entrando no ar).</li>
        <li>Régua principal: virou SQL (reunião agendada no funil do Closer) em até {DIAS_SQL} dias do MQL. Lead com menos de {DIAS_SQL} dias ainda não conta. Trava: reunião realizada em até {DIAS_REUNIAO} dias.</li>
        <li>A diferença compara marca com marca e canal com canal (formulário da Meta, anúncio, Google, outros), pesando pelos leads da Clara. Assim, mais leads de uma marca que converte mais não vira mérito da Clara.</li>
        <li>“Claramente melhor”: a faixa de confiança (90%, contando o quanto o bot oscilava de uma semana para outra) fica toda acima de zero. Antes de {MIN_SEMANAS} semanas fechadas da Clara, nenhuma palavra.</li>
        <li>Veredito oficial em {fmtDiaAno(DATA_DECISAO)}, com os MQL da Clara da data de corte de cada marca até {fmtDiaAno(JANELA_DECISAO.ate)}. Até lá, a leitura é parcial.</li>
        <li>Contato Efetivo e Interesse Reunião não aparecem: o bot movia essas etapas a qualquer resposta do lead e a Clara move por outra regra. Só do funil do Closer em diante a medida é igual nos dois casos.</li>
        <li>Fonte: espelho do RD Station no banco de Expansão (as mesmas bases da Visão Macro) e o registro da cadência de WhatsApp (quem abriu a conversa).</li>
      </ul>
    </footer>
  )
}

const CSS = `
.rc {
  --bg: #f9fafb; --surface: #ffffff; --fg: #16202a; --muted: #66717d; --line: #e3e7ec;
  --accent: ${COR_CLARA}; --accent-soft: #e3eff8; --good: #1f7a4d; --good-soft: #e3f3ea;
  --bad: #b3261e; --bad-soft: #fbe7e5; --warn: #9a6400; --warn-soft: #fbf0dc;
  --display: "Bricolage Grotesque", "Avenir Next", system-ui, sans-serif;
  --body: "IBM Plex Sans", system-ui, -apple-system, sans-serif;
  --mono: "IBM Plex Mono", ui-monospace, Menlo, monospace;
  min-height: 100vh; background: var(--bg); color: var(--fg); font: 15px/1.55 var(--body);
}
@media (prefers-color-scheme: dark) {
  .rc {
    --bg: #11161b; --surface: #1a2027; --fg: #eef2f5; --muted: #9aa5b0; --line: #2c343d;
    --accent: #6cb4ea; --accent-soft: #16304a; --good: #6fcf9b; --good-soft: #17322a; --bad: #f08a80; --bad-soft: #3a1e1c;
    --warn: #e3b766; --warn-soft: #3a2f1c; color-scheme: dark;
  }
}
.rc * { box-sizing: border-box; }
.rc .wrap { max-width: 880px; margin: 0 auto; padding: 40px max(16px, env(safe-area-inset-left, 0px)) 56px; display: flex; flex-direction: column; gap: 40px; }
.rc h1, .rc h2, .rc h3 { font-family: var(--display); text-wrap: balance; margin: 0; letter-spacing: -0.01em; color: var(--fg); }
.rc h1 { font-size: clamp(28px, 5vw, 40px); font-weight: 700; line-height: 1.1; }
.rc h2 { font-size: 22px; font-weight: 700; }
.rc h3 { font-size: 16px; font-weight: 700; }
.rc p { margin: 0; }
.rc .eyebrow { font-size: 12px; letter-spacing: 0.08em; text-transform: uppercase; color: var(--accent); font-weight: 600; }
.rc .sub { color: var(--muted); max-width: 66ch; }
.rc .num { font-family: var(--mono); font-variant-numeric: tabular-nums; }
.rc header { display: flex; flex-direction: column; gap: 10px; border-bottom: 2px solid var(--accent); padding-bottom: 22px; }
.rc .meta { display: flex; flex-wrap: wrap; gap: 6px 18px; font-size: 13px; color: var(--muted); }
.rc section { display: flex; flex-direction: column; gap: 14px; }
.rc .sec-head { display: flex; flex-direction: column; gap: 6px; }
.rc .cortes { display: flex; flex-direction: column; gap: 12px; background: var(--surface); border: 1px solid var(--line); border-radius: 12px; padding: 16px 20px; }
.rc .cortes-txt { display: flex; flex-direction: column; gap: 6px; font-size: 14px; }
.rc .cortes ul { list-style: none; margin: 0; padding: 0; display: grid; grid-template-columns: repeat(3, minmax(0, 1fr)); gap: 6px 10px; }
.rc .cortes li { display: flex; justify-content: space-between; gap: 8px; font-size: 13px; padding: 6px 10px; border-radius: 8px; background: var(--bg); }
.rc .cortes li span { color: var(--muted); white-space: nowrap; }
.rc .cortes li b { font-weight: 500; white-space: nowrap; }
@media (max-width: 720px) { .rc .cortes ul { grid-template-columns: repeat(2, minmax(0, 1fr)); } }
@media (max-width: 400px) { .rc .cortes ul { grid-template-columns: 1fr; } }
.rc .veredito { background: var(--surface); border: 1px solid var(--line); border-left: 6px solid var(--muted); border-radius: 12px; padding: 22px 24px; gap: 10px; }
.rc .veredito.bom { border-left-color: var(--good); background: linear-gradient(90deg, var(--good-soft), var(--surface) 60%); }
.rc .veredito.ruim { border-left-color: var(--bad); background: linear-gradient(90deg, var(--bad-soft), var(--surface) 60%); }
.rc .veredito.aviso { border-left-color: var(--warn); background: linear-gradient(90deg, var(--warn-soft), var(--surface) 60%); }
.rc .veredito h2 { font-size: clamp(22px, 3.4vw, 28px); }
.rc .linha { font-size: 17px; font-weight: 500; }
.rc .fase { font-size: 12px; letter-spacing: 0.06em; text-transform: uppercase; font-weight: 600; color: var(--muted); }
.rc .taxas { font-size: 17px; }
.rc .taxas b { font-family: var(--mono); font-weight: 500; }
.rc .dif { color: var(--muted); font-family: var(--mono); font-size: 15px; }
.rc .reguas { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1px; background: var(--line); border: 1px solid var(--line); border-radius: 10px; overflow: hidden; }
.rc .regua { background: var(--surface); padding: 14px 16px; display: flex; flex-direction: column; gap: 6px; min-width: 0; }
.rc .regua .rt { font-weight: 600; font-size: 13.5px; }
.rc .regua .lado { display: flex; justify-content: space-between; align-items: baseline; gap: 8px; font-size: 13px; color: var(--muted); }
.rc .regua .lado b { font-size: 20px; color: var(--fg); font-weight: 500; }
.rc .regua .lado.clara b { color: var(--accent); }
.rc .regua .rn { font-size: 12px; color: var(--muted); }
@media (max-width: 720px) { .rc .reguas { grid-template-columns: repeat(2, 1fr); } }
.rc .card { background: var(--surface); border: 1px solid var(--line); border-radius: 10px; padding: 8px 0; }
.rc .card.pad { padding: 16px 18px; display: flex; flex-direction: column; gap: 8px; }
.rc .scroll { overflow-x: auto; }
.rc table { width: 100%; border-collapse: collapse; font-size: 14px; }
.rc th { font-size: 11.5px; letter-spacing: 0.06em; text-transform: uppercase; color: var(--muted); font-weight: 600; text-align: right; padding: 8px 16px; white-space: nowrap; }
.rc th:first-child, .rc td:first-child { text-align: left; }
.rc td { padding: 8px 16px; border-top: 1px solid var(--line); text-align: right; white-space: nowrap; font-variant-numeric: tabular-nums; }
.rc td.stage { font-weight: 500; }
.rc td.quebra { white-space: normal; }
.rc .chip { display: inline-block; font-size: 11px; font-weight: 600; letter-spacing: 0.04em; padding: 1px 7px; border-radius: 999px; margin-left: 6px; vertical-align: 1px; background: var(--accent-soft); color: var(--accent); }
.rc .chip.trava { background: var(--warn-soft); color: var(--warn); }
.rc .chip.ign { background: var(--line); color: var(--muted); margin-left: 0; }
.rc .conta { font: inherit; font-family: var(--mono); color: var(--accent); background: none; border: 0; padding: 0; cursor: pointer; text-decoration: underline; text-decoration-style: dotted; text-underline-offset: 3px; }
.rc .conta:hover { text-decoration-style: solid; }
.rc .fluxo { display: grid; grid-template-columns: repeat(4, 1fr); gap: 1px; background: var(--line); border: 1px solid var(--line); border-radius: 10px; overflow: hidden; }
.rc .fluxo > div { background: var(--surface); padding: 14px 16px; display: flex; flex-direction: column; gap: 2px; }
.rc .fluxo b { font-size: 26px; font-family: var(--display); }
.rc .fluxo .conta { font-family: var(--display); font-weight: 700; }
.rc .fluxo span { font-size: 12.5px; color: var(--muted); }
@media (max-width: 720px) { .rc .fluxo { grid-template-columns: repeat(2, 1fr); } }
.rc .split { display: grid; grid-template-columns: 1fr 1fr; gap: 16px; }
.rc .split > * { min-width: 0; }
@media (max-width: 720px) { .rc .split { grid-template-columns: 1fr; } }
.rc .eixo { font: 11px var(--body); fill: var(--muted); }
.rc .legend { display: flex; gap: 6px 14px; flex-wrap: wrap; font-size: 12.5px; color: var(--muted); padding: 4px 16px 8px; }
.rc .legend i { display: inline-block; width: 10px; height: 10px; border-radius: 2px; margin-right: 5px; vertical-align: -1px; }
.rc .note { font-size: 13px; color: var(--muted); }
.rc footer { border-top: 1px solid var(--line); padding-top: 16px; font-size: 13px; color: var(--muted); display: flex; flex-direction: column; gap: 6px; }
.rc footer > span { font-weight: 600; color: var(--fg); }
.rc footer ul { margin: 0; padding-left: 18px; display: flex; flex-direction: column; gap: 4px; }
@media print { .rc { min-height: 0; } .rc .wrap { padding-top: 0; } }
`
