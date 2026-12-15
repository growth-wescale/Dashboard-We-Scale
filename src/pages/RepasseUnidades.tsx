import { useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { PageTop } from '@/components/ui/PageTop'
import { MultiSelect, ordenarOpcoes } from '@/components/ui/MultiSelect'
import { CardTitle, KTile, SCard } from '@/components/ui/v2'
import { BarrasHorizontais, CampoFiltro, EstadoTela } from '@/components/repasse/repasseUi'
import { corOrdinal, fmtData, fmtHora, fmtInt, fmtReais, inputStyle, linkStyle, tdStyle, thStyle } from '@/components/repasse/repasseFormato'
import { useRepasseUnidades } from '@/hooks/useRepasseUnidades'
import { HistoricoUnidadeDrawer } from '@/components/repasse/Historico'
import { STATUS_ORDEM, cadastroAConferir, type UnidadeRepasse, diasDesde, esteiraPorStatus, filtrarUnidades, kpisUnidades } from '@/lib/repasseUnidades'

const COR_SEM_STATUS = 'var(--ws-text-tertiary, #9ca3af)'

export function RepasseUnidades() {
  const { linhas, sincronizadoEm, loading, erro, semAcesso } = useRepasseUnidades()
  const [status, setStatus] = useState<string[]>([])
  const [uf, setUf] = useState<string[]>([])
  const [busca, setBusca] = useState('')
  const [historico, setHistorico] = useState<UnidadeRepasse | null>(null)
  const hoje = useMemo(() => new Date(), [])

  const kpis = useMemo(() => kpisUnidades(linhas, hoje), [linhas, hoje])
  const esteira = useMemo(() => esteiraPorStatus(linhas), [linhas])
  const conferir = useMemo(() => cadastroAConferir(linhas), [linhas])
  const visiveis = useMemo(() => filtrarUnidades(linhas, { status, uf, busca }), [linhas, status, uf, busca])
  const opcoesStatus = esteira.map(e => ({ value: e.status, label: e.status }))
  const opcoesUf = ordenarOpcoes([...new Set(linhas.map(l => l.uf).filter((x): x is string => !!x))]).map(v => ({ value: v, label: v }))
  const atualizado = fmtHora(sincronizadoEm)
  const nStatus = STATUS_ORDEM.length

  const alternarStatus = (s: string) => setStatus(prev => (prev.includes(s) ? prev.filter(x => x !== s) : [...prev, s]))

  return (
    <div style={{ padding: '24px var(--page-pad-x, 24px)', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <PageTop
        title="Repasse · Unidades"
        subtitle={`Unidades da Oral Unic à venda ou em transferência, lidas das empresas "Repasse OU" do RD.${atualizado ? ` Atualizado em ${atualizado}.` : ''}`}
      />

      <EstadoTela loading={loading} erro={erro} semAcesso={semAcesso} vazio={linhas.length === 0}>
        <div className="rs-grid rs-cols-4">
          <KTile label="Em repasse" value={fmtInt(kpis.emRepasse)} />
          <KTile label="Entraram no mês" value={fmtInt(kpis.entraramNoMes)} />
          <KTile
            label="Concluídas no ano"
            value={<>{fmtInt(kpis.concluidasNoAno)}{kpis.concluidasSemData > 0 && <span style={{ fontSize: 12, color: 'var(--ws-text-secondary)', marginLeft: 8 }}>+{kpis.concluidasSemData} sem data</span>}</>}
          />
          <KTile label="Sem status" value={fmtInt(kpis.semStatus)} />
        </div>

        <SCard>
          <CardTitle title="Unidades por Status" sub="Campo Status da empresa no RD. Clique para filtrar a tabela." />
          <BarrasHorizontais
            itens={esteira.map(e => ({ chave: e.status, rotulo: e.status, total: e.total }))}
            ativos={status}
            onAlternar={alternarStatus}
            cor={(i, chave) => (chave === 'Sem status' ? COR_SEM_STATUS : corOrdinal(i - 1, nStatus - 1))}
          />
        </SCard>

        <SCard pad={0}>
          <div style={{ padding: '16px 20px 8px', display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'flex-end' }}>
            <div style={{ flex: '1 1 200px' }}>
              <CardTitle title={`Unidades (${fmtInt(visiveis.length)})`} sub="Clique no nome para ver o histórico da unidade." />
            </div>
            <CampoFiltro label="Status"><MultiSelect label="Status" options={opcoesStatus} selected={status} onChange={setStatus} /></CampoFiltro>
            <CampoFiltro label="UF"><MultiSelect label="UF" options={opcoesUf} selected={uf} onChange={setUf} /></CampoFiltro>
            <CampoFiltro label="Busca"><input
              type="search" placeholder="Buscar unidade" value={busca} onChange={e => setBusca(e.target.value)}
              aria-label="Buscar unidade" style={{ ...inputStyle, minWidth: 180 }}
            /></CampoFiltro>
          </div>
          <div className="rs-scroll-x" style={{ maxHeight: 560, overflowY: 'auto' }}>
            <table style={{ width: '100%', minWidth: 1500, borderCollapse: 'collapse' }}>
              <thead>
                <tr>
                  {['Unidade', 'UF', 'Status', 'Entrada', 'Dias no Status', 'Interessados', 'Tipologia', 'Valuation', 'Passivo', 'Recebíveis', 'Lucro/Prejuízo mensal', '% em repasse', 'Links'].map(h => (
                    <th key={h} style={thStyle}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {visiveis.map(u => {
                  const dias = diasDesde(u.status_desde, hoje)
                  return (
                    <tr key={u.id_empresa}>
                      <td style={{ ...tdStyle, fontWeight: 500 }} title={u.nome}>
                        <button type="button" onClick={() => setHistorico(u)} title="Ver o histórico da unidade"
                          style={{ background: 'none', border: 0, padding: 0, cursor: 'pointer', font: 'inherit', fontWeight: 500, color: 'var(--brand-accent)', textAlign: 'left' }}>
                          {u.unidade ?? u.nome}
                        </button>
                      </td>
                      <td style={tdStyle}>{u.uf ?? '—'}</td>
                      <td style={tdStyle}>{u.status_exibicao}</td>
                      <td style={tdStyle} title={u.entrada_estimada ? 'Data de entrada vazia no RD: usada a data de criação da empresa' : undefined}>
                        {fmtData(u.data_entrada_efetiva)}{u.entrada_estimada && <span style={{ color: 'var(--ws-text-secondary)', fontSize: 11 }}> · estimada</span>}
                      </td>
                      <td style={tdStyle}>
                        {dias === null ? '—' : u.status_desde_exato ? `${fmtInt(dias)} dias` : `desde pelo menos ${fmtData(u.status_desde)}`}
                      </td>
                      <td style={tdStyle}>
                        {u.negocios_total > 0
                          ? <Link to={`/repasse/negociacoes?unidade=${encodeURIComponent(u.id_empresa)}`} style={linkStyle}>{fmtInt(u.negocios_abertos)} abertos · {fmtInt(u.negocios_total)} no total</Link>
                          : '—'}
                      </td>
                      <td style={tdStyle}>{u.tipologia ?? '—'}</td>
                      <td style={tdStyle}>{fmtReais(u.valuation)}</td>
                      <td style={tdStyle}>{fmtReais(u.passivo)}</td>
                      <td style={tdStyle}>{fmtReais(u.recebiveis)}</td>
                      <td style={tdStyle}>{fmtReais(u.lucro_mensal)}</td>
                      <td style={tdStyle}>{u.pct_repasse ?? '—'}</td>
                      <td style={{ ...tdStyle, display: 'flex', gap: 10 }}>
                        <a href={u.link_rd} target="_blank" rel="noreferrer" style={linkStyle}>RD</a>
                        {u.link_sistema ? <a href={u.link_sistema} target="_blank" rel="noreferrer" style={linkStyle}>Sistema</a> : null}
                        {u.nome_pasta ? <span title="Nome da pasta" style={{ color: 'var(--ws-text-secondary)' }}>Pasta: {u.nome_pasta}</span> : null}
                      </td>
                    </tr>
                  )
                })}
                {visiveis.length === 0 && (
                  <tr><td colSpan={13} style={{ ...tdStyle, color: 'var(--ws-text-secondary)' }}>Nenhuma unidade com esses filtros.</td></tr>
                )}
              </tbody>
            </table>
          </div>
        </SCard>

        <SCard>
          <CardTitle
            title={`Cadastro a conferir (${fmtInt(conferir.length)})`}
            sub="Unidades com algo faltando ou repetido no RD. A correção é feita na empresa, no RD; o dashboard atualiza em até 15 minutos."
          />
          {conferir.length === 0
            ? <div style={{ fontSize: 13, color: 'var(--ws-text-secondary)' }}>Tudo certo.</div>
            : (
              <div className="rs-scroll-x">
                <table style={{ width: '100%', minWidth: 520, borderCollapse: 'collapse' }}>
                  <thead><tr><th style={thStyle}>Unidade</th><th style={thStyle}>O que falta</th><th style={thStyle} /></tr></thead>
                  <tbody>
                    {conferir.map(c => (
                      <tr key={c.id_empresa}>
                        <td style={tdStyle}>{c.unidade}</td>
                        <td style={{ ...tdStyle, whiteSpace: 'normal' }}>{c.motivos.join(' · ')}</td>
                        <td style={tdStyle}><a href={c.link_rd} target="_blank" rel="noreferrer" style={linkStyle}>Abrir no RD</a></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
        </SCard>
      </EstadoTela>
      {historico && (
        <HistoricoUnidadeDrawer idEmpresa={historico.id_empresa} titulo={historico.unidade ?? historico.nome}
          linkRd={historico.link_rd} onFechar={() => setHistorico(null)} />
      )}
    </div>
  )
}
