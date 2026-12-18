import { describe, expect, it } from 'vitest'
import { montarRelatorioClara, textoVeredito } from './montar'
import type { ClaraLeadRow } from './leads'
import { somarDias } from '@/lib/relatorioMarca'
import type { FunnelRow } from '@/lib/funnelTypes'
import type { FunnelEventRow } from '@/lib/metrics'

const SQL_CLOSER = '69b1badfe1def700137f1b89'

interface Base { rows: FunnelRow[]; eventos: FunnelEventRow[]; clara: ClaraLeadRow[] }

let seq = 0
/**
 * Gera `n` leads de uma marca, espalhados por igual entre `de` e `ate` (dias), com
 * `taxaSql` deles agendando em 2 dias e `taxaDiag` tendo reunião em 10 dias.
 */
function gerar(base: Base, o: {
  n: number; de: string; ate: string; aberto: 'bot' | 'clara'; taxaSql: number; taxaDiag?: number
  marca?: string; handoff?: string | null
}) {
  const dias = (Date.parse(o.ate) - Date.parse(o.de)) / 86_400_000 + 1
  for (let i = 0; i < o.n; i++) {
    seq += 1
    const id = `g${seq}`
    const dia = somarDias(o.de, i % dias)
    base.rows.push({
      id_lead: id, ciclo: 1, eh_reciclagem: false, eh_ciclo_atual: true, marca: o.marca ?? 'Inpot',
      nome_funil: 'SDR', origem_comercial: 'Inbound', etapa_funil: 'Tentando Contato', status_atual: 'Em andamento',
      nome_negociacao: id, nome_sdr: null, nome_closer: null, fonte_macro: 'Inbound', sub_fonte: null,
      utm_source: 'meta', utm_medium: 'instagram_feed', valor_contrato: null, quantidade_unidades: null,
      valor_produto: null, motivo_perda: null, data_novo_mql: `${dia}T15:00:00Z`, data_no_show: null,
    } as FunnelRow)
    base.clara.push({
      id_deal: id, criado_em: `${dia}T15:00:00Z`, aberto_por: o.aberto, aberto_em: null, motivo_sem_abertura: null,
      tinha_negocio_antes: false, handoff_em: null, handoff_motivo: o.handoff ?? null, ligacao_ia_em: null,
    })
    if (i % 20 < Math.round(o.taxaSql * 20)) {
      base.eventos.push({ id_deal: id, dia: somarDias(dia, 2), etapa_canonica: 'Reunião Agendada SQL', id_etapa: SQL_CLOSER, ciclo: 1, marca_deal: o.marca ?? 'Inpot' })
    }
    if (o.taxaDiag !== undefined && i % 50 < Math.round(o.taxaDiag * 50)) {
      base.eventos.push({ id_deal: id, dia: somarDias(dia, 10), etapa_canonica: 'Diagnóstico', id_etapa: 'x', ciclo: 1, marca_deal: o.marca ?? 'Inpot' })
    }
  }
}

function cenario(taxaClara: number, diagClara = 0.15): Base {
  const b: Base = { rows: [], eventos: [], clara: [] }
  gerar(b, { n: 600, de: '2026-09-07', ate: '2026-11-29', aberto: 'bot', taxaSql: 0.15, taxaDiag: 0.10 })
  gerar(b, { n: 300, de: '2026-12-15', ate: '2027-01-09', aberto: 'clara', taxaSql: taxaClara, taxaDiag: diagClara })
  return b
}

/** Clara com leads na janela inteira da decisão (até 08/02). */
function cenarioJanela(): Base {
  const b: Base = { rows: [], eventos: [], clara: [] }
  gerar(b, { n: 600, de: '2026-09-07', ate: '2026-11-29', aberto: 'bot', taxaSql: 0.15, taxaDiag: 0.10 })
  gerar(b, { n: 560, de: '2026-12-15', ate: '2027-02-08', aberto: 'clara', taxaSql: 0.30, taxaDiag: 0.04 })
  return b
}

describe('montarRelatorioClara', () => {
  it('sem lead da Clara ainda: parcial, sem veredito e sem NaN (Review Focus 3)', () => {
    const b: Base = { rows: [], eventos: [], clara: [] }
    gerar(b, { n: 200, de: '2026-09-07', ate: '2026-11-29', aberto: 'bot', taxaSql: 0.15 })
    const d = montarRelatorioClara({ ...b, hoje: '2026-12-17' })
    expect(d.fase).toBe('parcial')
    expect(d.sql).toBeNull()
    expect(d.palavra).toBeNull()
    expect(d.reguas.sql7.clara).toBeNull()
    expect(JSON.stringify({ ...d, leads: null })).not.toMatch(/NaN|Infinity/)
  })

  it('palavra só aparece depois de 4 semanas amadurecidas', () => {
    const b = cenario(0.30)
    expect(montarRelatorioClara({ ...b, hoje: '2027-01-10' }).palavra).toBeNull()
    expect(montarRelatorioClara({ ...b, hoje: '2027-01-20' }).palavra).not.toBeNull()
  })

  it('Clara 30% contra bot 15% com 300 leads: melhor', () => {
    expect(montarRelatorioClara({ ...cenario(0.30), hoje: '2027-01-20' }).palavra).toBe('melhor')
  })

  it('Clara igual ao bot: ainda não dá para dizer', () => {
    expect(montarRelatorioClara({ ...cenario(0.15), hoje: '2027-01-20' }).palavra).toBe('nao_da_para_dizer')
  })

  it('Clara 5% contra bot 15%: pior', () => {
    expect(montarRelatorioClara({ ...cenario(0.05), hoje: '2027-01-20' }).palavra).toBe('pior')
  })

  it('mais SQL mas reunião claramente pior: atenção', () => {
    expect(montarRelatorioClara({ ...cenario(0.30, 0.02), hoje: '2027-01-20' }).palavra).toBe('atencao')
  })

  it('veredito oficial usa só a janela 15/12–08/02; o gráfico mostra tudo', () => {
    const b = cenario(0.30)
    const sem = montarRelatorioClara({ ...b, hoje: '2027-02-20' })
    gerar(b, { n: 1, de: '2027-02-10', ate: '2027-02-10', aberto: 'clara', taxaSql: 1 })
    const com = montarRelatorioClara({ ...b, hoje: '2027-02-20' })
    expect(com.fase).toBe('oficial')
    expect(com.sql!.nClara).toBe(sem.sql!.nClara)
    expect(com.semanal.find(s => s.semana === '2027-02-08')!.clara.n).toBe(1)
  })

  it('semana conta quantos leads já têm os 7 dias', () => {
    const b: Base = { rows: [], eventos: [], clara: [] }
    gerar(b, { n: 3, de: '2027-01-04', ate: '2027-01-04', aberto: 'clara', taxaSql: 0 })
    const semana = (hoje: string) => montarRelatorioClara({ ...b, hoje }).semanal.find(s => s.semana === '2027-01-04')!.clara
    expect(semana('2027-01-09')).toMatchObject({ n: 3, maduros: 0, taxa: null })
    expect(semana('2027-01-12')).toMatchObject({ n: 3, maduros: 3, taxa: 0 })
  })

  it('conta à parte a abertura tardia depois de 15/12', () => {
    const b: Base = { rows: [], eventos: [], clara: [] }
    gerar(b, { n: 1, de: '2026-12-16', ate: '2026-12-16', aberto: 'clara', taxaSql: 0 })
    b.clara[0] = { ...b.clara[0], aberto_em: '2026-12-18T16:00:00Z' }
    const d = montarRelatorioClara({ ...b, hoje: '2026-12-20' })
    expect(d.fora.aberturaTardia).toBe(1)
    expect(d.caminho.abertos).toBe(0)
  })

  it('lista a data de corte de cada marca', () => {
    const d = montarRelatorioClara({ rows: [], eventos: [], clara: [], hoje: '2026-12-18' })
    expect(d.cortes.map(c => c.dia)).toEqual(['2026-12-02', '2026-12-04', '2026-12-04', '2026-12-05', '2026-12-15', '2026-12-15'])
    expect(d.corteUnico).toBeNull()
  })

  it('"depois do corte" segue o corte de cada marca', () => {
    const b: Base = { rows: [], eventos: [], clara: [] }
    gerar(b, { n: 1, de: '2026-12-10', ate: '2026-12-10', aberto: 'bot', taxaSql: 0, marca: 'Inpot' })
    gerar(b, { n: 1, de: '2026-12-10', ate: '2026-12-10', aberto: 'bot', taxaSql: 0, marca: 'Viva' })
    const d = montarRelatorioClara({ ...b, hoje: '2026-12-30' })
    expect(d.fora.botDepoisDoCorte).toBe(1)
    expect(d.leads.bot.map(l => l.marca)).toEqual(['Viva'])
  })

  it('datas de referência', () => {
    const d = montarRelatorioClara({ ...cenario(0.30), hoje: '2026-12-17' })
    expect(d.dataQuatroSemanas).toBe('2027-01-04')
    expect(d.diasParaDecisao).toBe(61)
  })

  it('caminho da Clara agrupa os motivos do hand-off', () => {
    const b: Base = { rows: [], eventos: [], clara: [] }
    gerar(b, { n: 2, de: '2026-12-16', ate: '2026-12-16', aberto: 'clara', taxaSql: 0, handoff: 'Pediu valor' })
    gerar(b, { n: 1, de: '2026-12-16', ate: '2026-12-16', aberto: 'clara', taxaSql: 0, handoff: 'erro técnico' })
    const d = montarRelatorioClara({ ...b, hoje: '2026-12-17' })
    expect(d.caminho.handoff).toBe(3)
    expect(d.caminho.handoffPorMotivo).toEqual([{ motivo: 'Pediu valor', n: 2 }, { motivo: 'erro técnico', n: 1 }])
  })
})

describe('revisão final', () => {
  it('veredito oficial não muda depois de 16/02', () => {
    const b = cenarioJanela()
    const em16 = montarRelatorioClara({ ...b, hoje: '2027-02-16' })
    const depois = montarRelatorioClara({ ...b, hoje: '2027-03-05' })
    expect(depois.palavra).toBe(em16.palavra)
    expect(depois.sql).toEqual(em16.sql)
    expect(depois.reuniao).toEqual(em16.reuniao)
  })

  it('acompanhamento só na fase oficial, com todos os leads da Clara', () => {
    const b = cenario(0.30)
    expect(montarRelatorioClara({ ...b, hoje: '2027-01-20' }).acompanhamento).toBeNull()
    gerar(b, { n: 1, de: '2027-02-10', ate: '2027-02-10', aberto: 'clara', taxaSql: 1 })
    const d = montarRelatorioClara({ ...b, hoje: '2027-02-20' })
    expect(d.acompanhamento!.nClara).toBe(d.sql!.nClara + 1)
    expect(d.leads.claraTodos).toHaveLength(d.caminho.abertos)
  })

  it('no-show só com 21 dias completos dos dois lados', () => {
    const b: Base = { rows: [], eventos: [], clara: [] }
    gerar(b, { n: 1, de: '2026-12-16', ate: '2026-12-16', aberto: 'clara', taxaSql: 1 })
    b.rows[0] = { ...b.rows[0], data_no_show: '2026-12-20T15:00:00Z' }
    expect(montarRelatorioClara({ ...b, hoje: '2026-12-26' }).reguas.noShow.clara).toBeNull()
    expect(montarRelatorioClara({ ...b, hoje: '2027-01-08' }).reguas.noShow.clara).toBe(1)
  })

  it('marca com pouco dado não mostra taxa da Clara nem diferença', () => {
    const b: Base = { rows: [], eventos: [], clara: [] }
    gerar(b, { n: 200, de: '2026-09-07', ate: '2026-11-29', aberto: 'bot', taxaSql: 0.15 })
    gerar(b, { n: 10, de: '2026-12-15', ate: '2026-12-20', aberto: 'clara', taxaSql: 1 })
    const inpot = montarRelatorioClara({ ...b, hoje: '2027-01-20' }).porMarca.find(m => m.marca === 'Inpot')!
    expect(inpot).toMatchObject({ nClara: 10, poucoDado: true, taxaClara: null, diferenca: null })
  })

  it('gráfico semanal mostra a transição aberta pela Clara', () => {
    const b: Base = { rows: [], eventos: [], clara: [] }
    gerar(b, { n: 2, de: '2026-12-10', ate: '2026-12-10', aberto: 'clara', taxaSql: 0 })
    const cortes = [{ marca: 'Inpot', inicioAntes: '2026-09-01T00:00:00-03:00', fimBot: '2026-12-04T00:00:00-03:00', inicioClara: '2026-12-14T00:00:00-03:00' }]
    const semana = montarRelatorioClara({ ...b, hoje: '2026-12-30', cortes }).semanal.find(s => s.semana === '2026-12-07')!
    expect(semana.transicao).toMatchObject({ n: 2, maduros: 2, taxa: 0 })
  })

  it('projeção só depois de 4 semanas fechadas', () => {
    const b = cenario(0.30)
    expect(montarRelatorioClara({ ...b, hoje: '2027-01-10' }).projecao).toBeNull()
    expect(montarRelatorioClara({ ...b, hoje: '2027-01-20' }).projecao).not.toBeNull()
  })

  it('texto do veredito: parcial nunca vira manchete colorida', () => {
    const b = cenario(0.30)
    expect(textoVeredito(montarRelatorioClara({ ...b, hoje: '2027-01-10' }))).toMatchObject({
      titulo: 'Ainda não dá para dizer', classe: 'neutro',
    })
    expect(textoVeredito(montarRelatorioClara({ ...b, hoje: '2027-01-20' }))).toEqual({
      titulo: 'Leitura parcial', linha: 'Hoje, a Clara aparece melhor que o bot. A decisão é em 16/02.', classe: 'neutro',
    })
    expect(textoVeredito(montarRelatorioClara({ ...b, hoje: '2027-02-20' }))).toMatchObject({
      titulo: 'A Clara está melhor que o bot', classe: 'bom',
    })
  })
})
