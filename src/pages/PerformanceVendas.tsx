import { useMemo, useState } from 'react'
import { Download, Users, UserX, Handshake, Timer, Info } from 'lucide-react'
import { PageTop } from '@/components/ui/PageTop'
import { FotoPessoa } from '@/components/ui/FotoPessoa'
import { FilterBar } from '@/components/ui/FilterBar'
import { OrigemToggle } from '@/components/ui/OrigemToggle'
import { AoVivoIndicador } from '@/components/ui/AoVivoIndicador'
import { QueryErrorBanner } from '@/components/ui/QueryErrorBanner'
import { FiltrosObrigatoriosAviso } from '@/components/ui/FiltrosObrigatoriosAviso'
import { MetaRitmoCard } from '@/components/ui/MetaRitmoCard'
import { ComparativoMtdChart, type MetricaOpcao } from '@/components/ui/ComparativoMtdChart'
import { referenciaMtd, type ContextoMtd } from '@/lib/mtdSeries'
import { DivisaoReceitaLinha } from '@/components/ui/DivisaoReceita'
import { useRepasseTaxas } from '@/hooks/useRepasseTaxas'
import { dividirReceita } from '@/lib/repasse'
import { MetaBreakdownDrawer } from '@/components/ui/MetaBreakdownDrawer'
import { StageDealsDrawer } from '@/components/ui/StageDealsDrawer'
import { TrapFunnel } from '@/components/ui/TrapFunnel'
import { ReunioesMeetroxSection } from '@/components/ui/ReunioesMeetroxSection'
import { ReunioesDrawer } from '@/components/ui/ReunioesDrawer'
import { ReunioesLinha } from '@/components/ui/ReunioesLinha'
import { useReuniaoLive } from '@/hooks/useReuniaoLive'
import { mostrarReunioes, resumirReunioes } from '@/lib/reunioesLive'
import type { FunnelStage } from '@/components/ui/TrapFunnel'
import { SCard } from '@/components/ui/v2'
import { useSharedFilters } from '@/contexts/SharedFiltersContext'
import { useFunilVendas } from '@/hooks/useFunilVendas'
import { useFunilEventos } from '@/hooks/useFunilEventos'
import { useMetasPerformance, findMeta } from '@/hooks/useMetasPerformance'
import { metasConversao, type MetasConversao } from '@/lib/metaConversao'
import { metaDoRecorte } from '@/lib/metaRecorte'
import { useRosterVendas } from '@/hooks/useRosterVendas'
import { DICA_EX_INTEGRANTES, EX_INTEGRANTES, equipeAtiva } from '@/lib/equipe'
import { useReunioesCloser } from '@/hooks/useReunioesCloser'
import { filtrarReunioes, marcarLives } from '@/lib/reunioesCloser'
import { buildSdrRows, buildCloserRows } from '@/lib/performanceRows'
import type { SdrRow, CloserRow, GrupoLinha } from '@/lib/performanceRows'
import { buildPersonMetaRows, buildPersonSimplesRows, buildPersonPeriodoRows, fracaoMetaMensal } from '@/lib/metaBreakdown'
import type { PessoasBreakdown } from '@/components/ui/MetaBreakdownDrawer'
import type { MetaAgregada } from '@/hooks/useMetasPerformance'
import { funilFilterOptions } from '@/lib/funilFilterOptions'
import {
  buildScopeFilter, cohortKeys, countStage, countStageEvents, countSales, noEscopoDoCiclo, recortarCreditoSdr, sumRevenue, toWindow,
  rowsInStage, rowsInLoss, dealsInStage, mqlWord, stageLabel, etapasDaMarca,
} from '@/lib/metrics'
import type { StageKey, StageDeal } from '@/lib/metrics'
import type { FunnelRow } from '@/lib/funnelTypes'
import { businessMinutesBetween, formatBusinessDuration } from '@/lib/businessDuration'
import { BRAND_LIST } from '@/constants/brands'
import type { BrandDef } from '@/constants/brands'
import type { Marca } from '@/lib/types'
import { nf, pct, moneyK, nfCeil } from '@/lib/format'
import { shortMonth, todayLocal } from '@/lib/dateUtils'
import { janelaMtd, metaInteira, variacaoPct } from '@/lib/mtd'
import { downloadCsv } from '@/lib/csv'

/** nome -> valor de uma coluna numérica de SdrRow/CloserRow — base dos Maps
 *  período/hoje que os popups de desdobramento (MetaBreakdownDrawer) usam. */
type CampoSdr = 'mql' | 'sql' | 'rr' | 'sal'
type CampoCloser = 'rr' | 'sal' | 'cof' | 'ganhos' | 'faturamento'

function mapaSdr(rows: SdrRow[], campo: CampoSdr): Map<string, number> {
  return new Map(rows.map(r => [r.nome, r[campo]]))
}
function mapaCloser(rows: CloserRow[], campo: CampoCloser): Map<string, number> {
  return new Map(rows.map(r => [r.nome, r[campo]]))
}

// ─── Popup dos cards (clique em qualquer card, qualquer período) ──────────────
// Toggle "Por pessoa" (meta × realizado) × "Deals" (negócios por trás do número).

type CardKey =
  | 'sdr-mql' | 'sdr-sql' | 'sdr-rr' | 'sdr-sal'
  | 'closer-rr' | 'closer-sal' | 'closer-cof' | 'closer-fechamentos' | 'closer-receita'

type CardDef = {
  titulo: string
  /** Etapa cujos deals o toggle "Deals" lista — mesma contagem do card. */
  stage: StageKey
  /** Meta mensal da pessoa pra essa métrica; ausente = etapa sem meta. */
  metaDe?: (m: MetaAgregada) => number
  /** 'monthly' = meta que não se divide por dia (Fechamentos, Receita). */
  granularity: 'daily' | 'monthly'
  dinheiro?: boolean
} & ({ papel: 'SDR'; campo: CampoSdr } | { papel: 'Closer'; campo: CampoCloser })

const CARD_DEF: Record<CardKey, CardDef> = {
  'sdr-mql': { titulo: 'MQL', papel: 'SDR', campo: 'mql', stage: 'MQL', granularity: 'daily' },
  'sdr-sql': { titulo: 'SQL', papel: 'SDR', campo: 'sql', stage: 'Reunião Agendada SQL', metaDe: m => m.metaSql, granularity: 'daily' },
  'sdr-rr': { titulo: 'Diagnóstico', papel: 'SDR', campo: 'rr', stage: 'Diagnóstico', metaDe: m => m.metaReuniao, granularity: 'daily' },
  'sdr-sal': { titulo: 'SAL', papel: 'SDR', campo: 'sal', stage: 'SAL', metaDe: m => m.metaSal, granularity: 'daily' },
  'closer-rr': { titulo: 'Diagnóstico', papel: 'Closer', campo: 'rr', stage: 'Diagnóstico', granularity: 'daily' },
  'closer-sal': { titulo: 'SAL', papel: 'Closer', campo: 'sal', stage: 'SAL', granularity: 'daily' },
  'closer-cof': { titulo: 'Oportunidades (COF)', papel: 'Closer', campo: 'cof', stage: 'Oportunidade COF', metaDe: m => m.metaCof, granularity: 'daily' },
  'closer-fechamentos': { titulo: 'Fechamentos', papel: 'Closer', campo: 'ganhos', stage: 'Fechamento', metaDe: m => m.metaQtdVendas, granularity: 'monthly' },
  'closer-receita': { titulo: 'Receita gerada', papel: 'Closer', campo: 'faturamento', stage: 'Fechamento', metaDe: m => m.metaFinanceira, granularity: 'monthly', dinheiro: true },
}

/** '2026-09-11' -> '11/09/2026' */
const dataBr = (iso: string) => iso.split('-').reverse().join('/')
/** '2026-09-11' -> '11/09' */
const dataCurta = (iso: string) => `${iso.slice(8, 10)}/${iso.slice(5, 7)}`

// ─── Colors ──────────────────────────────────────────────────────────────

const SDR_ACCENT         = '#EFA94A' // laranja
const SDR_ACCENT_DARK    = '#8A5A1E' // laranja escuro — sombreado do funil (TrapFunnel)
const CLOSER_ACCENT      = '#2ABCB5' // teal
const CLOSER_ACCENT_DARK = '#166F69' // teal escuro — sombreado do funil (TrapFunnel)
// Linha do mês atual no Comparativo MTD: o accent um tom mais escuro, pra
// passar no validador de paleta (faixa de luminosidade e contraste).
const SDR_LINHA_MTD    = '#D9822B'
const CLOSER_LINHA_MTD = '#1A9E97'

/** Funil da aba SDR: só as etapas que o SDR trabalha, de MQL até SAL —
 *  Oportunidade·COF em diante é território do Closer. */
const SDR_STAGES: StageKey[] = [
  'MQL', 'Tentando Contato', 'Contato Efetivo', 'Interesse Reunião', 'Conexão', 'Reunião Agendada SQL', 'Diagnóstico', 'SAL',
]

/** Funil da aba Closer: só as etapas que o Closer trabalha, de Diagnóstico
 *  (fronteira de posse — mesma regra de `stageOwnerRole` em metrics.ts) até
 *  Fechamento. */
const CLOSER_STAGES: StageKey[] = [
  'Diagnóstico', 'SAL', 'Oportunidade COF', 'Comitê', 'Pré-Contrato', 'Fechamento',
]

// ─── Abas SDR / Closer ─────────────────────────────────────────────────────
// Separadas em abas (2026-09-04, pedido do Junior) — antes as duas seções
// ficavam empilhadas na mesma tela, o que ficava longo e desorganizado.

type PerfTab = 'sdr' | 'closer'

const PERF_TABS: { key: PerfTab; label: string; icon: React.ComponentType<{ size?: number }>; accent: string }[] = [
  { key: 'sdr',    label: 'SDR',    icon: Users,      accent: SDR_ACCENT },
  { key: 'closer', label: 'Closer', icon: Handshake,  accent: CLOSER_ACCENT },
]

function TabsBar({ current, onChange }: { current: PerfTab; onChange: (t: PerfTab) => void }) {
  return (
    <div style={{ display: 'flex', gap: 8, marginBottom: 24, flexWrap: 'wrap' }}>
      {PERF_TABS.map(({ key, label, icon: Icon, accent }) => {
        const ativo = key === current
        return (
          <button
            key={key}
            onClick={() => onChange(key)}
            style={{
              display: 'inline-flex', alignItems: 'center', gap: 8,
              padding: '9px 18px',
              border: ativo ? `1px solid ${accent}` : '1px solid var(--ws-border)',
              background: ativo ? accent : 'var(--ws-surface)',
              color: ativo ? '#fff' : 'var(--ws-text-primary)',
              borderRadius: 999, cursor: 'pointer',
              fontSize: 13, fontWeight: 600,
              transition: 'all .15s',
            }}
          >
            <Icon size={15} />
            {label}
          </button>
        )
      })}
    </div>
  )
}

// ─── UI blocks ─────────────────────────────────────────────────────────────

function Avatar({ nome, accent }: { nome: string; accent: string }) {
  const parts = nome.split(' ')
  const initial = parts.length > 1 ? parts[0][0] + parts[1][0] : nome.slice(0, 1)
  return (
    <div style={{
      width: 30, height: 30, borderRadius: '50%',
      border: `1px solid ${accent}55`, color: 'var(--ws-text-primary)',
      display: 'inline-flex', alignItems: 'center', justifyContent: 'center',
      fontSize: 11, fontWeight: 600, fontFamily: 'var(--font-body)',
      background: 'var(--ws-surface)',
      overflow: 'hidden', flexShrink: 0,
    }}><FotoPessoa nome={nome} fallback={initial} /></div>
  )
}

/** Linha de soma (Ex-integrantes / Sem SDR / Sem Closer): sem posição, sem iniciais, em itálico. */
function NomeGrupo({ grupo, nome, accent }: { grupo: GrupoLinha; nome: string; accent: string }) {
  const Icone = grupo === 'ex-integrantes' ? Users : UserX
  const dica = grupo === 'ex-integrantes' ? DICA_EX_INTEGRANTES : 'Soma dos negócios sem responsável atribuído'
  return (
    <span title={dica} style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--ws-text-secondary)', fontStyle: 'italic' }}>
      <span style={{
        width: 30, height: 30, borderRadius: '50%', border: `1px dashed ${accent}88`,
        display: 'inline-flex', alignItems: 'center', justifyContent: 'center', background: 'var(--ws-surface)',
      }}><Icone size={14} style={{ color: accent }} /></span>
      {nome}
    </span>
  )
}

function RankNum({ i, accent }: { i: number; accent: string }) {
  return (
    <span style={{ fontFamily: 'var(--font-display, var(--font-body))', fontWeight: 600, fontSize: 15, color: accent, fontVariantNumeric: 'tabular-nums' }}>
      {i + 1}º
    </span>
  )
}

function SectionHeader({ title, sub }: { title: string; sub: string }) {
  return (
    <div>
      <div style={{ fontFamily: 'var(--font-display, var(--font-body))', fontWeight: 500, fontSize: 22, color: 'var(--ws-text-primary)', lineHeight: 1.1 }}>{title}</div>
      <div style={{ fontSize: 13, color: 'var(--ws-text-secondary)', marginTop: 3 }}>{sub}</div>
    </div>
  )
}

// ─── Leadtime (horário comercial) ───────────────────────────────────────────

interface LeadtimeItem { label: string; info: string; value: string }

function LeadtimeCard({ label, info, value, accent }: LeadtimeItem & { accent: string }) {
  return (
    <SCard style={{ padding: 16, display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, fontSize: 12, color: 'var(--ws-text-secondary)', fontWeight: 600 }}>
        <Timer size={13} style={{ flexShrink: 0, color: accent }} />
        <span>{label}</span>
        <span title={info} style={{ display: 'inline-flex', cursor: 'help' }}>
          <Info size={12} style={{ flexShrink: 0, color: 'var(--ws-text-secondary)', opacity: .7 }} />
        </span>
      </div>
      <div style={{ fontFamily: 'var(--font-display, var(--font-body))', fontWeight: 600, fontSize: 22, color: 'var(--ws-text-primary)', fontVariantNumeric: 'tabular-nums' }}>
        {value}
      </div>
      <div style={{ fontSize: 11.5, color: 'var(--ws-text-secondary)' }}>{info}</div>
    </SCard>
  )
}

function LeadtimeSection({ titulo, itens, accent }: { titulo: string; itens: LeadtimeItem[]; accent: string }) {
  return (
    <div style={{ marginTop: 16 }}>
      <div style={{ fontSize: 11, fontWeight: 700, letterSpacing: '.08em', textTransform: 'uppercase', color: 'var(--ws-text-secondary)', marginBottom: 10 }}>
        {titulo}
      </div>
      <div className={`rs-grid rs-cols-${Math.min(itens.length, 3)}`} style={{ '--rs-gap': '14px' } as React.CSSProperties}>
        {itens.map(it => <LeadtimeCard key={it.label} {...it} accent={accent} />)}
      </div>
    </div>
  )
}

// ─── Tabelas ───────────────────────────────────────────────────────────────

/** Diferença realizado − meta, colorida pelo lado bom (No Show: menos é melhor). */
function DeltaNum({ val, meta, polaridade = 'maior' }: { val: number; meta: number; polaridade?: 'maior' | 'menor' }) {
  if (meta <= 0) return <span style={{ textAlign: 'right', color: 'var(--ws-text-secondary)' }}>—</span>
  const d = val - meta
  const bom = polaridade === 'menor' ? d <= 0 : d >= 0
  return (
    <span style={{ textAlign: 'right', fontWeight: 600, color: bom ? 'var(--status-positivo)' : 'var(--status-risco)' }}>
      {d > 0 ? '+' : d < 0 ? '−' : ''}{nf(Math.abs(d))}
    </span>
  )
}

/** Meta inteira que a tabela mostra: mensal ou "até hoje" (MTD). */
const metaVisao = (meta: number, fator: number) => metaInteira(meta * fator)

function SdrTable({ rows, mqlLbl, fatorMeta, mtd, totalReunioes }: {
  rows: SdrRow[]; mqlLbl: string; fatorMeta: number; mtd: boolean
  /** Total de reuniões do recorte (o do card). Nulo = sem a coluna REUNIÕES. */
  totalReunioes: number | null
}) {
  // # · Nome · MQL · [SQL Real/Meta/Δ] · [DIAG Real/Meta/Δ] · (REUNIÕES) · [SAL Real/Meta/Δ] · No Show · % SQL · MQL→SQL
  const comReunioes = totalReunioes != null
  const cols = `36px minmax(150px, 1fr) 56px 52px 52px 52px 52px 52px 52px ${comReunioes ? '76px ' : ''}52px 52px 52px 64px 64px 72px`
  const grupo = { textAlign: 'center' as const, borderBottom: `2px solid ${SDR_ACCENT}`, paddingBottom: 3, fontWeight: 700, color: 'var(--ws-text-primary)' }
  const sub = { textAlign: 'right' as const }
  const metaLbl = mtd ? 'META*' : 'META'
  const tot = rows.reduce((t, r) => ({
    mql: t.mql + r.mql, sql: t.sql + r.sql, rr: t.rr + r.rr, sal: t.sal + r.sal, noShow: t.noShow + r.noShow,
    metaSql: t.metaSql + r.metaSql, metaRr: t.metaRr + r.metaRr, metaSal: t.metaSal + r.metaSal,
  }), { mql: 0, sql: 0, rr: 0, sal: 0, noShow: 0, metaSql: 0, metaRr: 0, metaSal: 0 })
  // Meta do total = soma crua arredondada uma vez só — o mesmo número dos cards
  // ("Meta do mês" / "Até hoje"). Somar as metas já arredondadas de cada pessoa
  // daria 1 ou 2 a mais.
  tot.metaSql = metaVisao(tot.metaSql, fatorMeta)
  tot.metaRr = metaVisao(tot.metaRr, fatorMeta)
  tot.metaSal = metaVisao(tot.metaSal, fatorMeta)
  return (
    <SCard pad={0} style={{ overflow: 'hidden' }}>
      <div style={{ background: SDR_ACCENT, color: '#fff', textAlign: 'center', padding: '10px 16px', letterSpacing: '.06em', fontSize: 12, fontWeight: 600 }}>
        PRÉ-VENDAS · EXECUTIVOS DE EXPANSÃO
      </div>
      <div className="rs-scroll-x">
      <div style={{ padding: '6px 8px', minWidth: comReunioes ? 1100 : 1020 }}>
        <div style={{ display: 'grid', gridTemplateColumns: cols, columnGap: 6, padding: '10px 12px 2px', fontSize: 11, letterSpacing: '.06em', color: 'var(--ws-text-secondary)', fontWeight: 500, whiteSpace: 'nowrap' }}>
          <span /><span /><span />
          <span style={{ ...grupo, gridColumn: 'span 3' }}>SQL</span>
          <span style={{ ...grupo, gridColumn: 'span 3' }}>DIAGNÓSTICO</span>
          {comReunioes && <span />}
          <span style={{ ...grupo, gridColumn: 'span 3' }}>SAL</span>
          <span /><span /><span />
        </div>
        <div style={{ display: 'grid', gridTemplateColumns: cols, columnGap: 6, padding: '6px 12px 10px', fontSize: 11, letterSpacing: '.06em', color: 'var(--ws-text-secondary)', fontWeight: 500, whiteSpace: 'nowrap' }}>
          <span>#</span><span>NOME</span>
          <span style={sub}>{mqlLbl}</span>
          <span style={sub}>REAL</span><span style={sub}>{metaLbl}</span><span style={sub}>Δ</span>
          <span style={sub}>REAL</span><span style={sub}>{metaLbl}</span><span style={sub}>Δ</span>
          {comReunioes && <span style={sub} title="Reuniões: cada LIVE conta 1 para cada SDR que tinha negócio nela">REUNIÕES</span>}
          <span style={sub}>REAL</span><span style={sub}>{metaLbl}</span><span style={sub}>Δ</span>
          <span style={sub}>NO SHOW</span>
          <span style={sub}>% SQL</span>
          <span style={sub}>{mqlLbl}→SQL</span>
        </div>
        {rows.length === 0 && (
          <div style={{ padding: '16px 12px', fontSize: 13, color: 'var(--ws-text-secondary)' }}>Nenhum SDR com atividade no recorte.</div>
        )}
        {rows.map((r, i) => {
          const mSql = metaVisao(r.metaSql, fatorMeta)
          const mRr = metaVisao(r.metaRr, fatorMeta)
          const mSal = metaVisao(r.metaSal, fatorMeta)
          const metaCel = (m: number) => <span style={{ textAlign: 'right', color: 'var(--ws-text-secondary)' }}>{m > 0 ? nf(m) : '—'}</span>
          return (
            <div key={r.nome} style={{ display: 'grid', gridTemplateColumns: cols, columnGap: 6, padding: '14px 12px', alignItems: 'center', fontSize: 14, borderTop: i === 0 ? 'none' : '1px solid var(--ws-border)', fontVariantNumeric: 'tabular-nums' }}>
              {r.grupo ? <span /> : <RankNum i={i} accent={SDR_ACCENT} />}
              {r.grupo ? <NomeGrupo grupo={r.grupo} nome={r.nome} accent={SDR_ACCENT} /> : (
                <span style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--ws-text-primary)' }}>
                  <Avatar nome={r.nome} accent={SDR_ACCENT} />{r.nome}
                </span>
              )}
              <span style={{ textAlign: 'right' }}>{nf(r.mql)}</span>
              <span style={{ textAlign: 'right', fontWeight: 700 }}>{nf(r.sql)}</span>
              {metaCel(mSql)}
              <DeltaNum val={r.sql} meta={mSql} />
              <span style={{ textAlign: 'right', fontWeight: 700 }}>{nf(r.rr)}</span>
              {metaCel(mRr)}
              <DeltaNum val={r.rr} meta={mRr} />
              {comReunioes && <span style={{ textAlign: 'right', fontWeight: 700 }}>{nf(r.reunioes ?? 0)}</span>}
              <span style={{ textAlign: 'right', fontWeight: 700 }}>{nf(r.sal)}</span>
              {metaCel(mSal)}
              <DeltaNum val={r.sal} meta={mSal} />
              <span style={{ textAlign: 'right' }}>{nf(r.noShow)}</span>
              <span style={{ textAlign: 'right', fontWeight: 700 }}>{mSql > 0 ? pct((r.sql / mSql) * 100) : '—'}</span>
              <span style={{ textAlign: 'right', color: 'var(--ws-text-secondary)' }}>{pct(r.mqlToSql)}</span>
            </div>
          )
        })}
        {rows.length > 0 && (
          <div style={{ display: 'grid', gridTemplateColumns: cols, columnGap: 6, padding: '12px 12px', alignItems: 'center', fontSize: 14, fontWeight: 700, borderTop: '2px solid var(--ws-border)', fontVariantNumeric: 'tabular-nums', background: 'var(--ws-bg)', borderRadius: 6 }}>
            <span /><span>Total</span>
            <span style={{ textAlign: 'right' }}>{nf(tot.mql)}</span>
            <span style={{ textAlign: 'right' }}>{nf(tot.sql)}</span>
            <span style={{ textAlign: 'right', color: 'var(--ws-text-secondary)' }}>{tot.metaSql > 0 ? nf(tot.metaSql) : '—'}</span>
            <DeltaNum val={tot.sql} meta={tot.metaSql} />
            <span style={{ textAlign: 'right' }}>{nf(tot.rr)}</span>
            <span style={{ textAlign: 'right', color: 'var(--ws-text-secondary)' }}>{tot.metaRr > 0 ? nf(tot.metaRr) : '—'}</span>
            <DeltaNum val={tot.rr} meta={tot.metaRr} />
            {comReunioes && <span style={{ textAlign: 'right' }} title="Total de reuniões do recorte: a LIVE com negócio de mais de uma SDR conta 1 vez aqui">{nf(totalReunioes)}</span>}
            <span style={{ textAlign: 'right' }}>{nf(tot.sal)}</span>
            <span style={{ textAlign: 'right', color: 'var(--ws-text-secondary)' }}>{tot.metaSal > 0 ? nf(tot.metaSal) : '—'}</span>
            <DeltaNum val={tot.sal} meta={tot.metaSal} />
            <span style={{ textAlign: 'right' }}>{nf(tot.noShow)}</span>
            <span style={{ textAlign: 'right' }}>{tot.metaSql > 0 ? pct((tot.sql / tot.metaSql) * 100) : '—'}</span>
            <span style={{ textAlign: 'right', color: 'var(--ws-text-secondary)' }}>{tot.mql > 0 ? pct((tot.sql / tot.mql) * 100) : '—'}</span>
          </div>
        )}
      </div>
      </div>
      {mtd && (
        <div style={{ padding: '0 20px 12px', fontSize: 11, color: 'var(--ws-text-secondary)' }}>
          * Meta até hoje: a meta do mês proporcional aos dias corridos (a mesma régua do “esperado até hoje” dos cards), arredondada pra cima.
        </div>
      )}
    </SCard>
  )
}

/** Mês inteiro × MTD. MTD só existe com 1 mês selecionado. */
function VisaoToggle({ visao, onChange, habilitado, rotuloMtd, accent }: {
  visao: 'mes' | 'mtd'; onChange: (v: 'mes' | 'mtd') => void; habilitado: boolean; rotuloMtd: string; accent: string
}) {
  const btn = (v: 'mes' | 'mtd', label: string) => {
    const ativo = visao === v && (v === 'mes' || habilitado)
    return (
      <button key={v} onClick={() => onChange(v)} disabled={v === 'mtd' && !habilitado}
        title={v === 'mtd' && !habilitado ? 'Selecione um mês só no filtro de Período' : undefined}
        style={{
          border: 'none', borderRadius: 999, padding: '6px 14px', fontSize: 12.5, fontWeight: 600,
          cursor: v === 'mtd' && !habilitado ? 'not-allowed' : 'pointer', opacity: v === 'mtd' && !habilitado ? 0.45 : 1,
          background: ativo ? accent : 'transparent', color: ativo ? '#fff' : 'var(--ws-text-secondary)', whiteSpace: 'nowrap',
        }}>{label}</button>
    )
  }
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 10, flexWrap: 'wrap', margin: '0 0 12px' }}>
      <span style={{ fontSize: 11.5, color: 'var(--ws-text-secondary)', textTransform: 'uppercase', letterSpacing: '.04em', fontWeight: 600 }}>Visão</span>
      <div style={{ display: 'inline-flex', gap: 2, padding: 3, borderRadius: 999, border: '1px solid var(--ws-border)', background: 'var(--ws-surface)' }}>
        {btn('mes', 'Mês inteiro')}
        {btn('mtd', `MTD${habilitado ? ` · ${rotuloMtd}` : ''}`)}
      </div>
    </div>
  )
}

interface ItemMtd { label: string; atual: number; anterior: number; fmt: (n: number) => string; polaridade?: 'maior' | 'menor' }

/** Comparativo MTD: o mês até hoje × o mesmo trecho do mês anterior. */
function ComparativoMtd({ titulo, itens, accent }: { titulo: string; itens: ItemMtd[]; accent: string }) {
  return (
    <SCard style={{ marginBottom: 14 }}>
      <div style={{ fontWeight: 500, fontSize: 15, color: 'var(--ws-text-primary)', marginBottom: 12, paddingLeft: 10, borderLeft: `3px solid ${accent}` }}>{titulo}</div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', border: '1px solid var(--ws-border)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
        {itens.map(it => {
          const v = variacaoPct(it.atual, it.anterior)
          const bom = v == null ? null : it.polaridade === 'menor' ? v <= 0 : v >= 0
          return (
            <div key={it.label} style={{ boxShadow: '1px 0 0 var(--ws-border), 0 1px 0 var(--ws-border)', padding: '12px 16px', display: 'flex', flexDirection: 'column', gap: 4 }}>
              <span style={{ fontSize: 11.5, color: 'var(--ws-text-secondary)' }}>{it.label}</span>
              <span style={{ fontFamily: 'var(--font-display, var(--font-body))', fontWeight: 600, fontSize: 22, color: 'var(--ws-text-primary)', fontVariantNumeric: 'tabular-nums' }}>{it.fmt(it.atual)}</span>
              <span style={{ fontSize: 11.5, color: 'var(--ws-text-secondary)', fontVariantNumeric: 'tabular-nums' }}>
                mês anterior {it.fmt(it.anterior)}
                {v != null && (
                  <b style={{ marginLeft: 6, color: bom ? 'var(--status-positivo)' : 'var(--status-risco)' }}>
                    {v > 0 ? '▲' : v < 0 ? '▼' : ''} {Math.abs(v).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}%
                  </b>
                )}
              </span>
            </div>
          )
        })}
      </div>
    </SCard>
  )
}

function CloserTable({ rows, unidades, fatorMeta, mtd, comReunioes }: {
  rows: CloserRow[]; unidades: boolean; fatorMeta: number; mtd: boolean
  /** Mostra a coluna REUNIÕES (a LIVE conta 1 para quem conduziu). */
  comReunioes: boolean
}) {
  const cols = `40px 1fr 70px ${comReunioes ? '84px ' : ''}70px 70px 80px 120px 110px 70px 80px`
  return (
    <SCard pad={0} style={{ overflow: 'hidden' }}>
      <div style={{ background: CLOSER_ACCENT, color: '#fff', textAlign: 'center', padding: '10px 16px', letterSpacing: '.06em', fontSize: 12, fontWeight: 600 }}>
        VENDAS · CLOSERS
      </div>
      <div className="rs-scroll-x">
      <div style={{ padding: '6px 8px', minWidth: comReunioes ? 950 : 860 }}>
        <div style={{ display: 'grid', gridTemplateColumns: cols, padding: '10px 12px', fontSize: 11, letterSpacing: '.06em', color: 'var(--ws-text-secondary)', fontWeight: 500, whiteSpace: 'nowrap' }}>
          <span>#</span><span>NOME</span>
          <span style={{ textAlign: 'right' }}>DIAG</span>
          {comReunioes && <span style={{ textAlign: 'right' }} title="Reuniões conduzidas: cada LIVE conta 1">REUNIÕES</span>}
          <span style={{ textAlign: 'right' }}>SAL</span>
          <span style={{ textAlign: 'right' }}>COF</span>
          <span style={{ textAlign: 'right' }}>{unidades ? 'UNIDADES' : 'GANHOS'}</span>
          <span style={{ textAlign: 'right' }}>FATURAMENTO</span>
          <span style={{ textAlign: 'right' }}>{mtd ? 'META FAT.*' : 'META FAT.'}</span>
          <span style={{ textAlign: 'right' }}>%</span>
          <span style={{ textAlign: 'right' }}>WIN RATE</span>
        </div>
        {rows.length === 0 && (
          <div style={{ padding: '16px 12px', fontSize: 13, color: 'var(--ws-text-secondary)' }}>Nenhum Closer com atividade no recorte.</div>
        )}
        {rows.map((r, i) => (
          <div key={r.nome} style={{ display: 'grid', gridTemplateColumns: cols, padding: '14px 12px', alignItems: 'center', fontSize: 14, borderTop: i === 0 ? 'none' : '1px solid var(--ws-border)', fontVariantNumeric: 'tabular-nums' }}>
            {r.grupo ? <span /> : <RankNum i={i} accent={CLOSER_ACCENT} />}
            {r.grupo ? <NomeGrupo grupo={r.grupo} nome={r.nome} accent={CLOSER_ACCENT} /> : (
              <span style={{ display: 'flex', alignItems: 'center', gap: 10, color: 'var(--ws-text-primary)' }}>
                <Avatar nome={r.nome} accent={CLOSER_ACCENT} />{r.nome}
              </span>
            )}
            <span style={{ textAlign: 'right' }}>{nf(r.rr)}</span>
            {comReunioes && <span style={{ textAlign: 'right' }}>{nf(r.reunioes ?? 0)}</span>}
            <span style={{ textAlign: 'right' }}>{nf(r.sal)}</span>
            <span style={{ textAlign: 'right' }}>{nf(r.cof)}</span>
            <span style={{ textAlign: 'right', fontWeight: 700 }}>{nf(r.ganhos)}</span>
            <span style={{ textAlign: 'right', fontWeight: 700 }}>{moneyK(r.faturamento)}</span>
            <span style={{ textAlign: 'right', color: 'var(--ws-text-secondary)' }}>{r.metaFinanceira > 0 ? moneyK(r.metaFinanceira * fatorMeta) : '—'}</span>
            <span style={{ textAlign: 'right', fontWeight: 700 }}>{r.metaFinanceira > 0 && fatorMeta > 0 ? pct((r.faturamento / (r.metaFinanceira * fatorMeta)) * 100) : '—'}</span>
            <span style={{ textAlign: 'right', color: 'var(--ws-text-secondary)' }}>{pct(r.winRate)}</span>
          </div>
        ))}
      </div>
      </div>
      {mtd && (
        <div style={{ padding: '0 20px 12px', fontSize: 11, color: 'var(--ws-text-secondary)' }}>
          * Meta de faturamento até hoje: a meta do mês proporcional aos dias corridos.
        </div>
      )}
    </SCard>
  )
}

// ─── Conversões (SCard reutilizável) ──────────────────────────────────────

/**
 * Uma linha do card de conversões. `meta` em % (null = sem meta cadastrada pro
 * recorte); `polaridade` diz para que lado é bom errar — 'menor' inverte a cor,
 * porque ficar ABAIXO do teto de no-show é o resultado desejado.
 */
export interface ConversaoLinha {
  label: string
  val: number
  meta?: number | null
  polaridade?: 'maior' | 'menor'
}

/** Distância até a meta em pontos percentuais, já com o sinal de leitura. */
function MetaDelta({ val, meta, polaridade }: { val: number; meta: number; polaridade: 'maior' | 'menor' }) {
  const delta = val - meta
  const bom = polaridade === 'menor' ? delta <= 0 : delta >= 0
  const cor = bom ? 'var(--status-positivo)' : 'var(--status-risco)'
  const fundo = bom ? 'var(--status-positivo-bg)' : 'var(--status-risco-bg)'
  const sinal = delta > 0 ? '+' : delta < 0 ? '−' : ''
  return (
    <span style={{
      background: fundo, color: cor, borderRadius: 999, padding: '1px 7px',
      fontSize: 10.5, fontWeight: 600, fontVariantNumeric: 'tabular-nums', whiteSpace: 'nowrap',
    }}>
      {sinal}{Math.abs(delta).toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 })} p.p.
    </span>
  )
}

function ConversoesCard({ titulo, linhas, nota }: { titulo: string; linhas: ConversaoLinha[]; nota?: string }) {
  return (
    <SCard>
      <div style={{ fontWeight: 500, fontSize: 15, color: 'var(--ws-text-primary)', marginBottom: 14 }}>{titulo}</div>
      {/* Divisórias por sombra na própria célula (não pelo gap mostrando o fundo):
          com número ímpar de itens a célula vazia da última linha fica branca, não cinza. */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', background: 'var(--ws-surface)', border: '1px solid var(--ws-border)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
        {linhas.map((c, i) => (
          <div key={i} style={{ boxShadow: '1px 0 0 var(--ws-border), 0 1px 0 var(--ws-border)', padding: '14px 16px', display: 'flex', flexDirection: 'column', gap: 6 }}>
            <span style={{ fontSize: 11.5, color: 'var(--ws-text-secondary)', lineHeight: 1.3 }}>{c.label}</span>
            <span style={{ fontFamily: 'var(--font-display, var(--font-body))', fontWeight: 600, fontSize: 22, color: 'var(--ws-text-primary)', fontVariantNumeric: 'tabular-nums' }}>
              {pct(c.val)}
            </span>
            {c.meta != null ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: 6, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 11, color: 'var(--ws-text-secondary)', fontVariantNumeric: 'tabular-nums' }}>
                  {c.polaridade === 'menor' ? 'Teto' : 'Meta'} {pct(c.meta)}
                </span>
                <MetaDelta val={c.val} meta={c.meta} polaridade={c.polaridade ?? 'maior'} />
              </div>
            ) : (
              <span style={{ fontSize: 11, color: 'var(--ws-text-muted, var(--ws-text-secondary))', opacity: .65 }}>sem meta</span>
            )}
          </div>
        ))}
      </div>
      {nota && (
        <div style={{ fontSize: 11, color: 'var(--ws-text-secondary)', marginTop: 8, lineHeight: 1.4 }}>{nota}</div>
      )}
    </SCard>
  )
}

// ─── Página ────────────────────────────────────────────────────────────────

export function PerformanceVendas() {
  const { origem, brandKeys, periodMode, periodValues, ranges, range, fontes, subFontes, sdrs, closers, tipoR1, origensAgendamento, viewModes } = useSharedFilters()
  // "MQL" no Inbound, "Lead" na Prospecção Ativa — ver mqlWord em metrics.ts.
  const mqlLbl = mqlWord(origem)

  const marcasSelecionadas = useMemo(
    () => brandKeys.map(k => BRAND_LIST.find(b => b.key === k)).filter((b): b is BrandDef => !!b),
    [brandKeys],
  )
  const todasSelecionadas = marcasSelecionadas.length === BRAND_LIST.length
  const scopeLabel = todasSelecionadas
    ? 'Consolidado'
    : marcasSelecionadas.length === 1
      ? marcasSelecionadas[0].label
      : marcasSelecionadas.length <= 3
        ? marcasSelecionadas.map(b => b.label).join(', ')
        : `${marcasSelecionadas.length} marcas selecionadas`
  const marcasParaEscopo = useMemo(
    () => marcasSelecionadas.map(b => b.marca).filter((m): m is Marca => !!m),
    [marcasSelecionadas],
  )

  // Sempre carrega o recorte inteiro da origem — marca filtrada no cliente
  // (via `scope`), igual Fonte/SDR. Ver comentário em FunilVendas.
  const { data: rows, error: rowsError, loading } = useFunilVendas(origem)
  const { data: eventos } = useFunilEventos({ enabled: true, origem })
  const { data: roster } = useRosterVendas()
  const equipe = useMemo(() => equipeAtiva(roster), [roster])
  const { data: reunioesBase, loading: reunioesLoading, error: reunioesError } = useReunioesCloser()

  const scope = useMemo(
    () => buildScopeFilter({ origem, marcas: marcasParaEscopo, fontes, subFontes, sdrs, closers, tipoR1, origensAgendamento }),
    [origem, marcasParaEscopo, fontes, subFontes, sdrs, closers, tipoR1, origensAgendamento],
  )
  // Com filtro de SDR, o que veio depois do autoagendamento sai das linhas (recortarCreditoSdr).
  const scoped = useMemo(() => recortarCreditoSdr(rows.filter(scope), sdrs), [rows, scope, sdrs])
  // `ranges` é a união exata dos períodos selecionados — nunca `range`.
  const win = useMemo(
    () => toWindow(null, null, ranges.map(r => ({ from: r.start, to: r.end }))),
    [ranges],
  )
  const noEscopo = useMemo(() => noEscopoDoCiclo(scoped), [scoped])

  // Reuniões do MeetRox (aba Closer): pela data da reunião, com os mesmos
  // filtros da barra — Closer = quem conduziu; marca/fonte/SDR do negócio.
  // A LIVE (sessão em vw_reuniao_live) conta como R1, mesmo gravada sem tipo.
  const { data: lives, pronto: livesProntas } = useReuniaoLive()
  const sessoesLive = useMemo(
    () => new Set(lives.flatMap(l => (l.call_id != null ? [l.call_id] : []))),
    [lives],
  )
  const reunioes = useMemo(
    () => filtrarReunioes(marcarLives(reunioesBase, sessoesLive), {
      origem, marcas: marcasParaEscopo, consolidado: todasSelecionadas,
      fontes, subFontes, sdrs, closers, win, eventSource: viewModes.eventSource,
    }),
    [reunioesBase, sessoesLive, origem, marcasParaEscopo, todasSelecionadas, fontes, subFontes, sdrs, closers, win, viewModes.eventSource],
  )
  const safra = useMemo(
    () => (viewModes.funnelView === 'cohort' ? cohortKeys(scoped, win) : null),
    [scoped, win, viewModes.funnelView],
  )

  const opcoes = useMemo(
    () => funilFilterOptions({
      rows, win, marcasParaEscopo, fontes, subFontes, sdrs, closers, tipoR1, origensAgendamento,
      cohort: viewModes.funnelView === 'cohort', equipe,
    }),
    [rows, win, marcasParaEscopo, fontes, subFontes, sdrs, closers, tipoR1, origensAgendamento, viewModes.funnelView, equipe],
  )
  const marcasDisponiveis = useMemo(
    () => BRAND_LIST.filter(b => b.marca && opcoes.marcas.includes(b.marca)).map(b => b.key),
    [opcoes.marcas],
  )

  // ── Contagens por evento (strips) ──────────────────────────────────────────
  const evOpts = useMemo(
    () => ({ cohortIds: safra, extra: noEscopo }),
    [safra, noEscopo],
  )

  // Tabelas por pessoa contam pelos mesmos eventos dos cards.
  const contagem = useMemo(
    () => ({ eventos, modes: viewModes, opts: evOpts }),
    [eventos, viewModes, evOpts],
  )

  // Reuniões (sessões) ao lado do Diagnóstico: a LIVE da Eletrovias conta 1
  // reunião mesmo com vários Diagnósticos (ver resumirReunioes). A LIVE vale
  // para quem conduziu, então as sessões olham o recorte sem o filtro de Closer.
  const [reunioesAberto, setReunioesAberto] = useState(false)
  const scopeSemCloser = useMemo(
    () => buildScopeFilter({ origem, marcas: marcasParaEscopo, fontes, subFontes, sdrs, tipoR1, origensAgendamento }),
    [origem, marcasParaEscopo, fontes, subFontes, sdrs, tipoR1, origensAgendamento],
  )
  const scopedSemCloser = useMemo(() => recortarCreditoSdr(rows.filter(scopeSemCloser), sdrs), [rows, scopeSemCloser, sdrs])
  const resumoReunioes = useMemo(() => resumirReunioes({
    eventos, rows: scopedSemCloser, lives, win, modes: viewModes, opts: evOpts,
    optsSessao: {
      cohortIds: viewModes.funnelView === 'cohort' ? cohortKeys(scopedSemCloser, win) : null,
      extra: noEscopoDoCiclo(scopedSemCloser),
    },
    closersFiltro: closers,
  }), [eventos, scopedSemCloser, lives, win, viewModes, evOpts, closers])
  const comReunioes = mostrarReunioes(resumoReunioes, livesProntas)
  const linhaReunioes = comReunioes
    ? <ReunioesLinha resumo={resumoReunioes} pronto={livesProntas} onClick={() => setReunioesAberto(true)} />
    : undefined

  const strip = useMemo(() => ({
    mql: countStage(scoped, 'MQL', win, viewModes),
    // denominador por evento p/ casar com tentando/ce/sql, que também são countStageEvents
    mqlEvento: countStageEvents(eventos, 'MQL', win, viewModes, evOpts),
    sql: countStageEvents(eventos, 'Reunião Agendada SQL', win, viewModes, evOpts),
    rr:  countStageEvents(eventos, 'Diagnóstico', win, viewModes, evOpts),
    sal: countStageEvents(eventos, 'SAL', win, viewModes, evOpts),
    cof: countStageEvents(eventos, 'Oportunidade COF', win, viewModes, evOpts),
    // Deals que passaram pela etapa "No Show" (fora da sequência do funil).
    noShow: countStageEvents(eventos, 'No Show', win, viewModes, evOpts),
    fechamentos: countSales(scoped, win, viewModes),
    receita: sumRevenue(scoped, win, viewModes),
  }), [scoped, eventos, win, viewModes, evOpts])

  // Receita dividida entre We Scale e marcas, pelo repasse vigente na data de cada venda.
  const { versoes: repasse } = useRepasseTaxas()
  const divisaoReceita = useMemo(
    () => dividirReceita(repasse, rowsInStage(scoped, 'Fechamento', win, viewModes)),
    [repasse, scoped, win, viewModes],
  )

  // Meta só quando o período resolve para exatamente 1 mês.
  const mesUnico = periodMode === 'mes' && periodValues.length === 1 ? periodValues[0] : null
  const fimJanela = ranges[0]?.end ?? range.end

  // Metas por pessoa (para a coluna % das tabelas e para os cards).
  const { data: metasPessoa, rows: metasRows, mqlMarca, error: metasError } = useMetasPerformance({
    mesKey: mesUnico ?? range.start.slice(0, 7),
  })

  // Meta dos cards: marcas selecionadas, estreitada pelo filtro de SDR/Closer —
  // mesma base da coluna Meta da tabela, então os dois nunca divergem.
  const metaTimeSel = useMemo(
    () => metaDoRecorte(metasRows, {
      marcas: marcasSelecionadas.flatMap(b => (b.marca ? [b.marca as string] : [])),
      sdrs,
      closers,
    }),
    [metasRows, marcasSelecionadas, sdrs, closers],
  )

  // Meta de conversão do recorte (marca × pessoa), derivada das metas de volume
  // do mês. Fora de um mês único ela não existe — mesma regra dos cards de meta
  // acima: uma meta mensal contra uma janela de trimestre/ano não diz nada.
  const metasConv = useMemo<MetasConversao | null>(() => {
    if (!mesUnico) return null
    return metasConversao(metasRows, {
      marcas: marcasSelecionadas.flatMap(b => (b.marca ? [b.marca as string] : [])),
      sdrs,
      closers,
    }, mqlMarca)
  }, [mesUnico, metasRows, mqlMarca, marcasSelecionadas, sdrs, closers])
  // Fora de um único mês (Trimestre/Ano/multi-mês) a meta mensal não faz sentido
  // contra um `win` que soma vários meses — sem isso o % de atingimento dispararia
  // (ex.: 1200%) e distorceria o rank. Vazio aqui = META/`%` renderiza "—".
  const sdrRows: SdrRow[] = useMemo(
    () => buildSdrRows(scoped, win, mesUnico ? metasPessoa : [], roster, contagem,
      comReunioes ? resumoReunioes.porSdr : undefined),
    [scoped, win, mesUnico, metasPessoa, roster, contagem, comReunioes, resumoReunioes],
  )
  const closerRows: CloserRow[] = useMemo(
    () => buildCloserRows(scoped, win, mesUnico ? metasPessoa : [], roster, viewModes.salesMode, contagem,
      comReunioes ? resumoReunioes.porCloser : undefined),
    [scoped, win, mesUnico, metasPessoa, roster, viewModes.salesMode, contagem, comReunioes, resumoReunioes],
  )
  // ── Visão MTD ────────────────────────────────────────────────────────────
  // "Mês inteiro": meta do mês cheia. "MTD": meta proporcional até o último dia
  // da janela (hoje, no mês em curso) + comparativo com o mesmo trecho do mês
  // anterior. Só com 1 mês selecionado.
  const [visaoPedida, setVisao] = useState<'mes' | 'mtd'>('mes')
  const mtd = useMemo(() => (mesUnico ? janelaMtd(mesUnico, fimJanela) : null), [mesUnico, fimJanela])
  const visao = mtd ? visaoPedida : 'mes'
  const fatorMeta = visao === 'mtd' && mtd ? mtd.fator : 1
  const rotuloMtd = mtd ? `${dataCurta(mtd.atual.from)}–${dataCurta(mtd.atual.to)}` : ''
  const winAnt = useMemo(
    () => (mtd ? toWindow(null, null, [{ from: mtd.anterior.from, to: mtd.anterior.to }]) : null),
    [mtd],
  )
  const stripAnt = useMemo(() => {
    if (!winAnt || visao !== 'mtd') return null
    const safraAnt = viewModes.funnelView === 'cohort' ? cohortKeys(scoped, winAnt) : null
    const o = { cohortIds: safraAnt, extra: noEscopo }
    return {
      mql: countStage(scoped, 'MQL', winAnt, viewModes),
      sql: countStageEvents(eventos, 'Reunião Agendada SQL', winAnt, viewModes, o),
      rr: countStageEvents(eventos, 'Diagnóstico', winAnt, viewModes, o),
      sal: countStageEvents(eventos, 'SAL', winAnt, viewModes, o),
      cof: countStageEvents(eventos, 'Oportunidade COF', winAnt, viewModes, o),
      noShow: countStageEvents(eventos, 'No Show', winAnt, viewModes, o),
      fechamentos: countSales(scoped, winAnt, viewModes),
      receita: sumRevenue(scoped, winAnt, viewModes),
    }
  }, [winAnt, visao, scoped, eventos, viewModes, noEscopo])
  const tituloMtd = mtd
    ? `MTD ${dataCurta(mtd.atual.from)}–${dataCurta(mtd.atual.to)} × mesmo período de ${shortMonth(mtd.anterior.from)} (${dataCurta(mtd.anterior.from)}–${dataCurta(mtd.anterior.to)})`
    : ''

  // Sufixo dos rótulos de venda quando o toggle está em Unidades — mesmo padrão da Visão Macro.
  const unidadeSufixo = viewModes.salesMode === 'units' ? ' (unidades)' : ''

  // ── Comparativo Month-to-Date (gráfico) ─────────────────────────────────────
  // Mês de referência = o mês selecionado (até hoje se em curso, inteiro se
  // fechado) ou, em outro recorte, o mês do último dia do período. Comparado
  // com os 3 meses anteriores, nos mesmos dias, com as regras de contagem dos cards.
  const fimPeriodo = ranges.reduce((m, r) => (r.end > m ? r.end : m), ranges[0]?.end ?? range.end)
  const refMtd = useMemo(() => referenciaMtd(mesUnico, fimPeriodo), [mesUnico, fimPeriodo])
  const ctxMtd: ContextoMtd = useMemo(
    () => ({ scoped, eventos, modes: viewModes, extra: noEscopo }),
    [scoped, eventos, viewModes, noEscopo],
  )
  const escopoMtd = [
    scopeLabel,
    origem,
    sdrs.length ? `SDR: ${sdrs.join(', ')}` : null,
    closers.length ? `Closer: ${closers.join(', ')}` : null,
  ].filter(Boolean).join(' · ')
  const notaMtd = viewModes.funnelView === 'cohort'
    ? 'O comparativo usa a data de cada etapa — o filtro “Deals criados no período” não se aplica a ele.'
    : undefined
  const metricasMtdSdr: MetricaOpcao[] = useMemo(() => [
    { key: 'mql', label: mqlWord(origem, true) },
    { key: 'sql', label: 'SQLs' },
    { key: 'diag', label: 'Diagnósticos' },
    { key: 'sal', label: 'SAL' },
    { key: 'noShow', label: 'No Show', polaridade: 'menor' },
  ], [origem])
  const metricasMtdCloser: MetricaOpcao[] = useMemo(() => [
    { key: 'fech', label: `Fechamentos${unidadeSufixo}` },
    { key: 'receita', label: 'Receita gerada', dinheiro: true },
    { key: 'cof', label: 'Oportunidades (COF)' },
    { key: 'sal', label: 'SAL' },
    { key: 'diag', label: 'Diagnósticos' },
  ], [unidadeSufixo])

  const [tab, setTab] = useState<PerfTab>('sdr')

  // ── Popup dos cards: por pessoa (meta × realizado) ou deals ────────────────
  // Abre em qualquer período. Meta por pessoa:
  //  - 1 mês selecionado → ritmo do mês (daily) ou meta do mês (monthly), igual antes;
  //  - modo Dia dentro de um mesmo mês → meta mensal proporcional aos dias úteis
  //    do recorte (1 dia = meta do dia). Só pras metas diárias;
  //  - resto (trimestre, ano, vários meses) → só realizado.
  const [cardAberto, setCardAberto] = useState<CardKey | null>(null)
  const winHoje = useMemo(() => toWindow(null, null, [{ from: todayLocal(), to: todayLocal() }]), [])
  const sdrRowsHoje = useMemo(() => buildSdrRows(scoped, winHoje, [], roster), [scoped, winHoje, roster])
  const closerRowsHoje = useMemo(
    () => buildCloserRows(scoped, winHoje, [], roster, viewModes.salesMode),
    [scoped, winHoje, roster, viewModes.salesMode],
  )

  const detalhe = useMemo(() => {
    if (!cardAberto) return null
    const def = CARD_DEF[cardAberto]
    const periodo = def.papel === 'SDR' ? mapaSdr(sdrRows, def.campo) : mapaCloser(closerRows, def.campo)
    const metaDaPessoa = (nome: string) => { const m = findMeta(metasPessoa, nome, def.papel); return m ? def.metaDe!(m) : 0 }
    // A linha Ex-integrantes leva a soma das metas de quem não está ativo no cadastro.
    const metaMensalPorNome = def.metaDe
      ? (nome: string) => nome === EX_INTEGRANTES
        ? roster.filter(r => !r.ativo).reduce((s, r) => s + metaDaPessoa(r.nome), 0)
        : metaDaPessoa(nome)
      : null

    let pessoas: PessoasBreakdown | null = null
    let notaMeta: string | undefined
    if (mesUnico && metaMensalPorNome) {
      if (def.granularity === 'daily') {
        const hoje = def.papel === 'SDR' ? mapaSdr(sdrRowsHoje, def.campo) : mapaCloser(closerRowsHoje, def.campo)
        const rows = buildPersonMetaRows({ periodo, hoje, metaMensalPorNome, mesKey: mesUnico, fimJanela })
        if (rows.length > 0) pessoas = { variant: 'daily', rows }
      } else {
        const rows = buildPersonSimplesRows({ periodo, metaMensalPorNome })
        if (rows.length > 0) pessoas = { variant: 'monthly', rows }
      }
    }
    if (!pessoas) {
      const fracao = metaMensalPorNome && def.granularity === 'daily' && periodMode === 'dia'
        ? fracaoMetaMensal(ranges, range.start.slice(0, 7))
        : null
      pessoas = {
        variant: 'periodo',
        rows: buildPersonPeriodoRows({
          periodo,
          metaPorNome: fracao != null && metaMensalPorNome ? nome => metaMensalPorNome(nome) * fracao : undefined,
        }),
      }
      if (fracao != null) {
        notaMeta = 'Meta do período = meta mensal da pessoa × dias úteis do recorte (seg–sáb) ÷ dias úteis do mês. 1 dia = meta do dia.'
      } else if (metaMensalPorNome) {
        notaMeta = def.granularity === 'monthly'
          ? `A meta de ${def.titulo} é mensal — aparece com 1 mês selecionado.`
          : 'Meta por pessoa aparece com 1 mês selecionado, ou com dias dentro de um mesmo mês.'
      }
    }

    // Mesma contagem do card: MQL por data na linha do deal (countStage);
    // Fechamento pela trava de venda; demais etapas pelo histórico de eventos.
    const deals: StageDeal[] = def.stage === 'MQL'
      ? rowsInStage(scoped, 'MQL', win, viewModes).map(row => ({ row, dataEtapa: row.data_novo_mql }))
      : dealsInStage(scoped, eventos, def.stage, win, viewModes, 'performance')

    const nota = [
      notaMeta,
      `Por ${def.papel} soma pelo responsável atribuído ao negócio; negócio sem ${def.papel} entra em “Sem ${def.papel}”. Com meta por pessoa, aparece só quem tem meta.`,
    ].filter(Boolean).join(' ')

    return {
      def, pessoas, deals, nota,
      titulo: def.stage === 'MQL' ? mqlLbl : cardAberto === 'closer-fechamentos' ? `${def.titulo}${unidadeSufixo}` : def.titulo,
      formatter: def.dinheiro ? moneyK : nfCeil,
      accent: def.papel === 'SDR' ? SDR_ACCENT : CLOSER_ACCENT,
    }
  }, [cardAberto, sdrRows, closerRows, sdrRowsHoje, closerRowsHoje, metasPessoa, roster, mesUnico, fimJanela,
    periodMode, ranges, range.start, scoped, eventos, win, viewModes, mqlLbl, unidadeSufixo])

  // ── Leadtime em horário comercial (aba SDR) ─────────────────────────────────
  // Reciclagem às vezes não gera novo evento de MQL no ciclo atual — usa a
  // data de MQL mais antiga que esse lead já teve, em outro ciclo. Mesma
  // lógica (duplicada de propósito) da Visão Macro (FunilVendas.tsx).
  const primeiroMql = useMemo(() => {
    const map = new Map<string, string>()
    for (const r of scoped) {
      if (!r.data_novo_mql) continue
      const atual = map.get(r.id_lead)
      if (!atual || r.data_novo_mql < atual) map.set(r.id_lead, r.data_novo_mql)
    }
    return map
  }, [scoped])
  const mqlEfetivo = (r: FunnelRow) => r.data_novo_mql ?? primeiroMql.get(r.id_lead) ?? null

  const mediaLeadtime = (
    rows: FunnelRow[],
    inicioDe: (r: FunnelRow) => string | null,
    fimDe: (r: FunnelRow) => string | null,
  ): string => {
    const duracoes: number[] = []
    for (const r of rows) {
      const min = businessMinutesBetween(inicioDe(r), fimDe(r))
      if (min != null && min > 0) duracoes.push(min)
    }
    if (duracoes.length === 0) return '—'
    return formatBusinessDuration(duracoes.reduce((s, x) => s + x, 0) / duracoes.length)
  }

  const leadtimeEntreEtapas: LeadtimeItem[] = useMemo(() => [
    {
      label: `${mqlLbl} → Tentando Contato`, info: `${mqlLbl} → Tentando Contato`,
      value: mediaLeadtime(rowsInStage(scoped, 'Tentando Contato', win, viewModes), mqlEfetivo, r => r.data_tentando_contato),
    },
    {
      label: 'Tentando Contato → Contato Efetivo', info: 'Tentando Contato → Contato Efetivo',
      value: mediaLeadtime(rowsInStage(scoped, 'Contato Efetivo', win, viewModes), r => r.data_tentando_contato, r => r.data_contato_efetivo),
    },
    {
      label: 'Contato Efetivo → Interesse Reunião', info: 'Contato Efetivo → Interesse Reunião',
      value: mediaLeadtime(rowsInStage(scoped, 'Interesse Reunião', win, viewModes), r => r.data_contato_efetivo, r => r.data_interesse_reuniao),
    },
    {
      label: 'Interesse Reunião → Conexão', info: 'Interesse Reunião → Conexão',
      value: mediaLeadtime(rowsInStage(scoped, 'Conexão', win, viewModes), r => r.data_interesse_reuniao, r => r.data_conexao),
    },
    {
      label: 'Conexão → SQL', info: 'Conexão → SQL',
      value: mediaLeadtime(rowsInStage(scoped, 'Reunião Agendada SQL', win, viewModes), r => r.data_conexao, r => r.data_agendamento_reuniao_sql),
    },
    {
      label: 'Contato Efetivo → SQL', info: 'Contato Efetivo → SQL (consolidado)',
      value: mediaLeadtime(rowsInStage(scoped, 'Reunião Agendada SQL', win, viewModes), r => r.data_contato_efetivo, r => r.data_agendamento_reuniao_sql),
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [scoped, win, viewModes, primeiroMql])

  const leadtimeGeral: LeadtimeItem[] = useMemo(() => [
    {
      label: 'Tempo até o SQL', info: `${mqlLbl} → SQL`,
      value: mediaLeadtime(rowsInStage(scoped, 'Reunião Agendada SQL', win, viewModes), mqlEfetivo, r => r.data_agendamento_reuniao_sql),
    },
    {
      label: 'Tempo para Perder', info: `${mqlLbl} → Perdido`,
      value: mediaLeadtime(rowsInLoss(scoped, win, viewModes), mqlEfetivo, r => r.data_perdido),
    },
    {
      label: 'Tempo até o Diagnóstico', info: `${mqlLbl} → Diagnóstico`,
      value: mediaLeadtime(rowsInStage(scoped, 'Diagnóstico', win, viewModes), mqlEfetivo, r => r.data_reuniao_realizada),
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [scoped, win, viewModes, primeiroMql])

  // ── Funil SDR (MQL → SAL), clicável ─────────────────────────────────────────
  const [clickedSdrStage, setClickedSdrStage] = useState<StageKey | null>(null)
  const funilSdr: FunnelStage[] = useMemo(
    () => etapasDaMarca(SDR_STAGES, marcasSelecionadas.map(b => b.marca)).map(s => ({
      key: s,
      label: stageLabel(s, origem),
      value: countStageEvents(eventos, s, win, viewModes, evOpts),
    })),
    [eventos, win, viewModes, evOpts, origem, marcasSelecionadas],
  )
  const dealsDoCliqueSdr = useMemo(
    () => (clickedSdrStage ? dealsInStage(scoped, eventos, clickedSdrStage, win, viewModes, 'performance') : []),
    [clickedSdrStage, scoped, eventos, win, viewModes],
  )

  // ── Leadtime Closer (Diagnóstico → Fechamento) ──────────────────────────────
  const leadtimeCloserEntreEtapas: LeadtimeItem[] = useMemo(() => [
    {
      label: 'Diagnóstico → SAL', info: 'Diagnóstico → SAL',
      value: mediaLeadtime(rowsInStage(scoped, 'SAL', win, viewModes), r => r.data_reuniao_realizada, r => r.data_sal),
    },
    {
      label: 'SAL → Oportunidade', info: 'SAL → Oportunidade (COF)',
      value: mediaLeadtime(rowsInStage(scoped, 'Oportunidade COF', win, viewModes), r => r.data_sal, r => r.data_oportunidade),
    },
    {
      label: 'Oportunidade → Comitê', info: 'Oportunidade (COF) → Comitê',
      value: mediaLeadtime(rowsInStage(scoped, 'Comitê', win, viewModes), r => r.data_oportunidade, r => r.data_comite),
    },
    {
      label: 'Comitê → Pré-Contrato', info: 'Comitê → Pré-Contrato',
      value: mediaLeadtime(rowsInStage(scoped, 'Pré-Contrato', win, viewModes), r => r.data_comite, r => r.data_pre_contrato),
    },
    {
      label: 'Pré-Contrato → Fechamento', info: 'Pré-Contrato → Fechamento',
      value: mediaLeadtime(rowsInStage(scoped, 'Fechamento', win, viewModes), r => r.data_pre_contrato, r => r.data_venda),
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [scoped, win, viewModes])

  const leadtimeCloserGeral: LeadtimeItem[] = useMemo(() => [
    {
      label: 'Leadtime Geral', info: 'Diagnóstico → Fechamento',
      value: mediaLeadtime(rowsInStage(scoped, 'Fechamento', win, viewModes), r => r.data_reuniao_realizada, r => r.data_venda),
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [scoped, win, viewModes])

  // ── Funil Closer (Diagnóstico → Fechamento), clicável ───────────────────────
  const [clickedCloserStage, setClickedCloserStage] = useState<StageKey | null>(null)
  const funilCloser: FunnelStage[] = useMemo(
    () => CLOSER_STAGES.map(s => ({
      key: s,
      label: stageLabel(s, origem),
      // Fechamento é a trava de venda, nunca uma etapa no histórico de eventos.
      value: s === 'Fechamento' ? countSales(scoped, win, viewModes) : countStageEvents(eventos, s, win, viewModes, evOpts),
    })),
    [scoped, eventos, win, viewModes, evOpts, origem],
  )
  const dealsDoCliqueCloser = useMemo(
    () => (clickedCloserStage ? dealsInStage(scoped, eventos, clickedCloserStage, win, viewModes, 'performance') : []),
    [clickedCloserStage, scoped, eventos, win, viewModes],
  )

  const convTopo: ConversaoLinha[] = useMemo(() => [
    { label: `${mqlLbl} → SQL`, val: strip.mqlEvento > 0 ? (strip.sql / strip.mqlEvento) * 100 : 0, meta: metasConv?.mql_sql },
    { label: 'SQL → Diagnóstico', val: strip.sql > 0 ? (strip.rr / strip.sql) * 100 : 0, meta: metasConv?.sql_diag },
    { label: 'Diagnóstico → SAL', val: strip.rr > 0 ? (strip.sal / strip.rr) * 100 : 0, meta: metasConv?.diag_sal },
    { label: 'SQL → SAL', val: strip.sql > 0 ? (strip.sal / strip.sql) * 100 : 0, meta: metasConv?.sql_sal },
    { label: 'SQL → No-show', val: strip.sql > 0 ? (strip.noShow / strip.sql) * 100 : 0, meta: metasConv?.no_show, polaridade: 'menor' },
  ], [strip, mqlLbl, metasConv])
  const convFundo: ConversaoLinha[] = useMemo(() => [
    { label: 'Diagnóstico → SAL', val: strip.rr > 0 ? (strip.sal / strip.rr) * 100 : 0, meta: metasConv?.diag_sal },
    { label: 'SAL → Oportunidade · COF', val: strip.sal > 0 ? (strip.cof / strip.sal) * 100 : 0, meta: metasConv?.sal_cof },
    { label: 'Oportunidade · COF → Fechamento', val: strip.cof > 0 ? (strip.fechamentos / strip.cof) * 100 : 0, meta: metasConv?.cof_fech },
    { label: 'SAL → Fechamento', val: strip.sal > 0 ? (strip.fechamentos / strip.sal) * 100 : 0, meta: metasConv?.sal_fech },
  ], [strip, metasConv])

  const notaConversao = mesUnico
    ? 'Meta derivada das metas de volume do mês, no recorte de marca e pessoa selecionado — muda conforme os filtros.'
    : 'A meta de conversão aparece quando o período é um mês único.'
  // Só o card do topo tem a linha de no-show, então só ele explica o teto.
  const notaConversaoTopo = mesUnico
    ? `${notaConversao} MQL → SQL sai da meta de MQL lançada na Configuração das Metas (marca sem meta de MQL fica fora). O teto de no-show é fixo em 10%.`
    : notaConversao

  const subtitlePeriodo = periodMode !== 'dia' && periodValues.length > 1
    ? `${periodValues.length} períodos selecionados`
    : `${shortMonth(range.start)} ${new Date(range.start + 'T12:00:00').getFullYear()}`

  // Filtro obrigatório sem nada marcado → esconde os dados e pede a seleção.
  const faltandoObrigatorio = [
    brandKeys.length === 0 ? 'uma marca' : null,
    periodMode !== 'dia' && periodValues.length === 0 ? 'um período' : null,
  ].filter((x): x is string => x !== null)

  if (faltandoObrigatorio.length > 0) {
    return (
      <div style={{ padding: 'var(--page-pad-top) var(--page-pad-x) 48px', background: 'var(--ws-bg)', minHeight: '100vh' }}>
        <PageTop title="Performance" titleAside={<OrigemToggle />} subtitle="Selecione os filtros obrigatórios" />
        <FilterBar
          marcasDisponiveis={marcasDisponiveis}
          fontesDisponiveis={opcoes.fontes}
          subFontesDisponiveis={opcoes.subFontes}
          sdrsDisponiveis={opcoes.sdrs}
          closersDisponiveis={opcoes.closers}
          origensAgendamentoDisponiveis={opcoes.origensAgendamento}
        />
        <QueryErrorBanner errors={[rowsError, metasError, reunioesError]} scope="Performance" />
        <FiltrosObrigatoriosAviso faltando={faltandoObrigatorio} />
      </div>
    )
  }

  return (
    <div style={{ padding: 'var(--page-pad-top) var(--page-pad-x) 48px', background: 'var(--ws-bg)', minHeight: '100vh' }}
      {...(marcasSelecionadas.length === 1 ? { 'data-brand': marcasSelecionadas[0].key } : {})}>

      <PageTop
        title="Performance"
        titleAside={<OrigemToggle />}
        subtitle={`${scopeLabel} · ${subtitlePeriodo}`}
        actions={<>
          <AoVivoIndicador comEtapas />
          <button
            onClick={() => downloadCsv(scoped as unknown as Record<string, unknown>[], `performance-${marcasSelecionadas.map(b => b.key).join('-') || 'todas'}-${range.start}-${range.end}`)}
            disabled={!scoped.length}
            title={!scoped.length ? 'Sem dados no período' : 'Exportar deals do recorte em CSV'}
            style={{ display: 'inline-flex', alignItems: 'center', gap: 6, padding: '7px 14px', border: '1px solid var(--ws-border)', borderRadius: 'var(--radius-sm)', background: 'var(--ws-surface)', fontSize: 13, color: 'var(--ws-text-primary)', cursor: scoped.length ? 'pointer' : 'not-allowed', opacity: scoped.length ? 1 : 0.5 }}
          >
            <Download size={14} /> Exportar
          </button>
        </>}
      />

      <FilterBar
        marcasDisponiveis={marcasDisponiveis}
        fontesDisponiveis={opcoes.fontes}
        subFontesDisponiveis={opcoes.subFontes}
        sdrsDisponiveis={opcoes.sdrs}
        closersDisponiveis={opcoes.closers}
        origensAgendamentoDisponiveis={opcoes.origensAgendamento}
      />

      <QueryErrorBanner errors={[rowsError, metasError, reunioesError]} scope="Performance" />

      <TabsBar current={tab} onChange={setTab} />

      {tab === 'sdr' && (
        <>
          <SectionHeader title="Executivos de Expansão (SDR)"
            sub={`Do ${mqlLbl} ao SQL — cadência, contato efetivo e agendamento`} />

          <div className="rs-grid rs-cols-4 rs-stack-sm" style={{ '--rs-gap': '14px', margin: '12px 0 8px', opacity: loading ? 0.5 : 1, transition: 'opacity .2s' } as React.CSSProperties}>
            <MetaRitmoCard label={`${mqlLbl} no período`} realizado={strip.mql} metaMensal={0}
              mesKey={mesUnico ?? ''} fimJanela={fimJanela} formatter={nf} accent={SDR_ACCENT}
              onClick={() => setCardAberto('sdr-mql')} />
            <MetaRitmoCard label="SQL" realizado={strip.sql}
              metaMensal={mesUnico ? metaTimeSel.metaSql : 0}
              mesKey={mesUnico ?? ''} fimJanela={fimJanela} formatter={nfCeil} accent={SDR_ACCENT}
              onClick={() => setCardAberto('sdr-sql')} />
            <MetaRitmoCard label="Diagnóstico" realizado={strip.rr}
              metaMensal={mesUnico ? metaTimeSel.metaReuniao : 0}
              mesKey={mesUnico ?? ''} fimJanela={fimJanela} formatter={nfCeil} accent={SDR_ACCENT}
              onClick={() => setCardAberto('sdr-rr')} rodape={linhaReunioes} />
            <MetaRitmoCard label="SAL" realizado={strip.sal}
              metaMensal={mesUnico ? metaTimeSel.metaSal : 0}
              mesKey={mesUnico ?? ''} fimJanela={fimJanela} formatter={nfCeil} accent={SDR_ACCENT}
              onClick={() => setCardAberto('sdr-sal')} />
          </div>

          <p style={{ fontSize: 11, color: 'var(--ws-text-secondary)', margin: '0 0 16px' }}>
            Cards e tabela usam a mesma contagem da Visão Macro (a etapa SQL só conta no funil do Closer). A tabela credita cada etapa ao SDR do negócio e a soma das linhas fecha com os cards: quem saiu do time entra somado em “Ex-integrantes” e negócio sem SDR em “Sem SDR”.
          </p>

          <div style={{ marginBottom: 20 }}>
            <ComparativoMtdChart papel="sdr" metricas={metricasMtdSdr} padrao="mql" ctx={ctxMtd}
              mesRef={refMtd.mesKey} diaRef={refMtd.dia} corAtual={SDR_LINHA_MTD} escopo={escopoMtd}
              fmtNum={nf} fmtDinheiro={moneyK} loading={loading} nota={notaMtd} />
          </div>

          <VisaoToggle visao={visao} onChange={setVisao} habilitado={!!mtd} rotuloMtd={rotuloMtd} accent={SDR_ACCENT} />
          {visao === 'mtd' && stripAnt && (
            <ComparativoMtd titulo={tituloMtd} accent={SDR_ACCENT} itens={[
              { label: mqlLbl, atual: strip.mql, anterior: stripAnt.mql, fmt: nf },
              { label: 'SQL', atual: strip.sql, anterior: stripAnt.sql, fmt: nf },
              { label: 'Diagnóstico', atual: strip.rr, anterior: stripAnt.rr, fmt: nf },
              { label: 'SAL', atual: strip.sal, anterior: stripAnt.sal, fmt: nf },
              { label: 'No Show', atual: strip.noShow, anterior: stripAnt.noShow, fmt: nf, polaridade: 'menor' },
            ]} />
          )}
          <SdrTable rows={sdrRows} mqlLbl={mqlLbl} fatorMeta={fatorMeta} mtd={visao === 'mtd'}
            totalReunioes={comReunioes ? resumoReunioes.total : null} />

          <div style={{ marginTop: 14 }}>
            <ConversoesCard titulo="Conversões — topo do funil" linhas={convTopo} nota={notaConversaoTopo} />
          </div>

          <div style={{ marginTop: 32 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ fontFamily: 'var(--font-display, var(--font-body))', fontWeight: 500, fontSize: 20, color: 'var(--ws-text-primary)' }}>
                Leadtime
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--ws-text-secondary)' }}>
                Considera apenas horas úteis (seg–sex, 08h–18h BRT).
              </div>
            </div>
            <LeadtimeSection titulo="Entre etapas" itens={leadtimeEntreEtapas} accent={SDR_ACCENT} />
            <LeadtimeSection titulo="Geral" itens={leadtimeGeral} accent={SDR_ACCENT} />
          </div>

          <div style={{ marginTop: 32 }}>
            <div style={{ fontFamily: 'var(--font-display, var(--font-body))', fontWeight: 500, fontSize: 20, color: 'var(--ws-text-primary)', marginBottom: 4 }}>
              Funil · {mqlLbl} → SAL
            </div>
            <div style={{ fontSize: 12, color: 'var(--ws-text-secondary)', marginBottom: 14 }}>
              Só as etapas do SDR — clique numa etapa pra ver os deals.
            </div>
            <SCard style={{ padding: '18px clamp(14px, 4vw, 24px) 24px', opacity: loading ? 0.5 : 1, transition: 'opacity .2s' }}>
              {/* No-show sai do fluxo logo depois do SQL. Mesmo número do card
                  "SQL → No-show" (por evento), e o clique lista os mesmos deals. */}
              <TrapFunnel stages={funilSdr} invest={0} accent={SDR_ACCENT} dark={SDR_ACCENT_DARK}
                onStageClick={key => setClickedSdrStage(key as StageKey)}
                noShow={strip.noShow} />
            </SCard>
          </div>
        </>
      )}

      {tab === 'closer' && (
        <>
          <SectionHeader title="Closer"
            sub="Do diagnóstico ao fechamento — SAL, oportunidade e receita" />

          <div className="rs-grid rs-cols-5 rs-stack-sm" style={{ '--rs-gap': '14px', margin: '12px 0 8px', opacity: loading ? 0.5 : 1, transition: 'opacity .2s' } as React.CSSProperties}>
            <MetaRitmoCard label="Diagnóstico" realizado={strip.rr} metaMensal={0}
              mesKey={mesUnico ?? ''} fimJanela={fimJanela} formatter={nf} accent={CLOSER_ACCENT}
              onClick={() => setCardAberto('closer-rr')} rodape={linhaReunioes} />
            <MetaRitmoCard label="SAL" realizado={strip.sal} metaMensal={0}
              mesKey={mesUnico ?? ''} fimJanela={fimJanela} formatter={nf} accent={CLOSER_ACCENT}
              onClick={() => setCardAberto('closer-sal')} />
            <MetaRitmoCard label="Oportunidades (COF)" realizado={strip.cof}
              metaMensal={mesUnico ? metaTimeSel.metaCof : 0}
              mesKey={mesUnico ?? ''} fimJanela={fimJanela} formatter={nfCeil} accent={CLOSER_ACCENT}
              onClick={() => setCardAberto('closer-cof')} />
            <MetaRitmoCard label={`Fechamentos${unidadeSufixo}`} realizado={strip.fechamentos}
              metaMensal={mesUnico ? metaTimeSel.metaQtdVendas : 0}
              mesKey={mesUnico ?? ''} fimJanela={fimJanela} formatter={nfCeil} accent={CLOSER_ACCENT}
              granularity="monthly"
              onClick={() => setCardAberto('closer-fechamentos')} />
            <MetaRitmoCard label="Receita gerada" realizado={strip.receita}
              metaMensal={mesUnico ? metaTimeSel.metaFinanceira : 0}
              mesKey={mesUnico ?? ''} fimJanela={fimJanela} formatter={moneyK} accent={CLOSER_ACCENT}
              granularity="monthly"
              onClick={() => setCardAberto('closer-receita')}
              rodape={<div style={{ marginTop: 4 }}><DivisaoReceitaLinha divisao={divisaoReceita} /></div>} />
          </div>

          <p style={{ fontSize: 11, color: 'var(--ws-text-secondary)', margin: '0 0 16px' }}>
            Mesma observação da seção de SDR: a tabela credita cada etapa e venda ao Closer do negócio e fecha com os cards — quem saiu do time entra em “Ex-integrantes” e negócio sem Closer em “Sem Closer”.
          </p>

          <div style={{ marginBottom: 20 }}>
            <ComparativoMtdChart papel="closer" metricas={metricasMtdCloser} padrao="fech" ctx={ctxMtd}
              mesRef={refMtd.mesKey} diaRef={refMtd.dia} corAtual={CLOSER_LINHA_MTD} escopo={escopoMtd}
              fmtNum={nf} fmtDinheiro={moneyK} loading={loading} nota={notaMtd} />
          </div>

          <VisaoToggle visao={visao} onChange={setVisao} habilitado={!!mtd} rotuloMtd={rotuloMtd} accent={CLOSER_ACCENT} />
          {visao === 'mtd' && stripAnt && (
            <ComparativoMtd titulo={tituloMtd} accent={CLOSER_ACCENT} itens={[
              { label: 'Diagnóstico', atual: strip.rr, anterior: stripAnt.rr, fmt: nf },
              { label: 'SAL', atual: strip.sal, anterior: stripAnt.sal, fmt: nf },
              { label: 'Oportunidades (COF)', atual: strip.cof, anterior: stripAnt.cof, fmt: nf },
              { label: `Fechamentos${unidadeSufixo}`, atual: strip.fechamentos, anterior: stripAnt.fechamentos, fmt: nf },
              { label: 'Receita gerada', atual: strip.receita, anterior: stripAnt.receita, fmt: moneyK },
            ]} />
          )}
          <CloserTable rows={closerRows} unidades={viewModes.salesMode === 'units'} fatorMeta={fatorMeta} mtd={visao === 'mtd'}
            comReunioes={comReunioes} />

          <div style={{ marginTop: 14 }}>
            <ConversoesCard titulo="Conversões — fundo do funil" linhas={convFundo} nota={notaConversao} />
          </div>

          <ReunioesMeetroxSection reunioes={reunioes} loading={reunioesLoading} origem={origem}
            subtitulo={`${scopeLabel} · ${subtitlePeriodo}`} accent={CLOSER_ACCENT} equipe={equipe} />

          <div style={{ marginTop: 32 }}>
            <div style={{ display: 'flex', alignItems: 'baseline', justifyContent: 'space-between', flexWrap: 'wrap', gap: 8 }}>
              <div style={{ fontFamily: 'var(--font-display, var(--font-body))', fontWeight: 500, fontSize: 20, color: 'var(--ws-text-primary)' }}>
                Leadtime
              </div>
              <div style={{ fontSize: 11.5, color: 'var(--ws-text-secondary)' }}>
                Considera apenas horas úteis (seg–sex, 08h–18h BRT).
              </div>
            </div>
            <LeadtimeSection titulo="Entre etapas" itens={leadtimeCloserEntreEtapas} accent={CLOSER_ACCENT} />
            <LeadtimeSection titulo="Geral" itens={leadtimeCloserGeral} accent={CLOSER_ACCENT} />
          </div>

          <div style={{ marginTop: 32 }}>
            <div style={{ fontFamily: 'var(--font-display, var(--font-body))', fontWeight: 500, fontSize: 20, color: 'var(--ws-text-primary)', marginBottom: 4 }}>
              Funil · Diagnóstico → Fechamento
            </div>
            <div style={{ fontSize: 12, color: 'var(--ws-text-secondary)', marginBottom: 14 }}>
              Só as etapas do Closer — clique numa etapa pra ver os deals.
            </div>
            <SCard style={{ padding: '18px clamp(14px, 4vw, 24px) 24px', opacity: loading ? 0.5 : 1, transition: 'opacity .2s' }}>
              <TrapFunnel stages={funilCloser} invest={0} accent={CLOSER_ACCENT} dark={CLOSER_ACCENT_DARK}
                onStageClick={key => setClickedCloserStage(key as StageKey)} />
            </SCard>
          </div>
        </>
      )}

      <div style={{ marginTop: 40, fontSize: 11, color: 'var(--ws-text-secondary)', textAlign: 'center' }}>
        {scopeLabel} · {subtitlePeriodo} · Fonte: <code>vw_funil_vendas</code> + <code>vw_funil_etapas_v2</code> + <code>DB_Metas_Performance</code>{tab === 'closer' && <> + <code>vw_closer_reunioes</code> (MeetRox)</>}
      </div>

      <StageDealsDrawer
        open={clickedSdrStage !== null}
        onClose={() => setClickedSdrStage(null)}
        stage={clickedSdrStage}
        stageLabel={clickedSdrStage ? stageLabel(clickedSdrStage, origem) : ''}
        subtitle={`${scopeLabel} · ${subtitlePeriodo}`}
        deals={dealsDoCliqueSdr}
        accent={SDR_ACCENT}
      />

      <StageDealsDrawer
        open={clickedCloserStage !== null}
        onClose={() => setClickedCloserStage(null)}
        stage={clickedCloserStage}
        stageLabel={clickedCloserStage ? stageLabel(clickedCloserStage, origem) : ''}
        subtitle={`${scopeLabel} · ${subtitlePeriodo}`}
        deals={dealsDoCliqueCloser}
        accent={CLOSER_ACCENT}
      />

      <ReunioesDrawer
        open={reunioesAberto}
        onClose={() => setReunioesAberto(false)}
        resumo={resumoReunioes}
        subtitle={`${scopeLabel} · ${subtitlePeriodo}`}
        accent={CLOSER_ACCENT}
      />

      {detalhe && (
        // key: cada card abre do zero (toggle em "Por pessoa", filtros limpos).
        <MetaBreakdownDrawer
          key={cardAberto}
          open onClose={() => setCardAberto(null)}
          title={detalhe.titulo}
          subtitle={`${scopeLabel} · ${periodMode === 'dia'
            ? (range.start === range.end ? dataBr(range.start) : `${dataBr(range.start)} – ${dataBr(range.end)}`)
            : subtitlePeriodo}`}
          accent={detalhe.accent} formatter={detalhe.formatter}
          papel={detalhe.def.papel} pessoas={detalhe.pessoas} nota={detalhe.nota}
          deals={detalhe.deals} stage={detalhe.def.stage}
        />
      )}
    </div>
  )
}
