import { describe, expect, it } from 'vitest'
import { captacaoMissao, etapasMissao, funilInversoMissao, metaCadastrada, metaPeriodoMissao, MESES_MISSAO, pacingMissao, projecaoMqlMidia, proximoDia, realizadoMissao, realizadoPlacaresMissao, type DadosMissao, type MetaMissaoRow, type VendaMissaoRow } from './missaoMetas'
import type { Lead } from './types'

const meta: MetaMissaoRow = { mes_referencia: '2026-10-01', marca: 'Inpot', funcao: 'Closer', meta_financeira: 1000, meta_qtd_vendas: 2, meta_sql: null, meta_volume_sal: null }
const venda: VendaMissaoRow = { id_lead: 'teste', ciclo: 1, marca: 'Inpot', status_atual: 'Ganho', valor_contrato: 100.25, quantidade_unidades: 3, data_venda: '2026-10-02T12:00:00Z' }

describe('Missão: metas publicadas sem alterações comerciais', () => {
  it('projeta MQLs pagos pela verba mensal e CP-MQL meta, sem usar gasto ou MQL realizado', () => {
    expect(projecaoMqlMidia('Inpot', '2026-10-01')).toEqual({ orcamento: 36_000, mql: 164 })
    expect(projecaoMqlMidia('Eletrovias', '2026-10-01')).toEqual({ orcamento: 28_000, mql: 757 })
    expect(projecaoMqlMidia('Eletrovias', '2026-12-01')).toEqual({ orcamento: 6_215, mql: 168 })
    expect(projecaoMqlMidia('Lisô Laser', '2026-12-01')).toEqual({ orcamento: 1_800, mql: 6 })
    expect(projecaoMqlMidia('Inpot', '2026-12-01')).toEqual({ orcamento: 19_567, mql: 89 })
    expect(projecaoMqlMidia('Inpot', '2027-01-01')).toBeNull()
  })
  it('MQL preserva dedupe, classificação, marca e período; CP-MQL é razão dos totais', () => {
    const lead = { id: 'a', dia: '2026-10-02', marca: 'Inpot', email: 'exemplo', telefone: null, dados_extras: { lead_type: 'MQL' } } as unknown as Lead
    const dados: DadosMissao = { hoje: '2026-10-07', atualizadoEm: '', vendas: [], metas: [meta], etapas: [],
      leads: [lead, { ...lead, id: 'b' }, { ...lead, id: 'c', email: 'outro', dados_extras: { lead_type_original: 'MQL' } }, { ...lead, id: 'd', email: 'lead', dados_extras: null }, { ...lead, id: 'e', dia: '2026-09-30' }],
      metasMql: [{ marca: 'Inpot', valor_meta: 100 }], midia: [{ id: 'm', dia: '2026-10-02', marca: 'Inpot', canal: 'meta', spend_brl: 440 }] }
    expect(captacaoMissao(dados, 'Inpot')).toEqual({ mql: 2, metaMql: 114, cpmql: 220, metaCpMql: 220 })
    expect(captacaoMissao(dados, 'Eletrovias')).toEqual({ mql: 0, metaMql: null, cpmql: null, metaCpMql: 37 })
    expect(captacaoMissao({ ...dados, metasMql: [{ marca: 'Inpot', valor_meta: 0 }] }, 'Inpot').metaMql).toBe(114)
    expect(captacaoMissao({ ...dados, hoje: '2027-01-01', metasMql: [] }, 'Inpot').metaMql).toBeNull()
  })
  it('não apresenta outubro como uma meta completa de Q4', () => {
    expect(metaCadastrada([meta], 'Inpot', MESES_MISSAO, 'meta_financeira')).toEqual({ valor: null, parcial: 1000, faltantes: ['2026-11-01', '2026-12-01'] })
  })
  it('soma parcelas dos Closers sem incluir valores de SDR ou outras marcas', () => {
    expect(metaCadastrada([meta, meta, { ...meta, funcao: 'SDR' }, { ...meta, marca: 'Eletrovias' }], 'Inpot', ['2026-10-01'], 'meta_qtd_vendas').valor).toBe(4)
  })
  it('SQL/SAL vêm dos SDRs; null não vira zero', () => {
    const sdr = { ...meta, funcao: 'SDR', meta_sql: 5, meta_volume_sal: '2.5' }
    expect(metaCadastrada([sdr, { ...sdr, funcao: 'Closer' }], 'Inpot', ['2026-10-01'], 'meta_sql').valor).toBe(5)
    expect(metaCadastrada([sdr], 'Inpot', ['2026-10-01'], 'meta_volume_sal').valor).toBe(2.5)
    expect(metaCadastrada([{ ...sdr, meta_sql: null }], 'Inpot', ['2026-10-01'], 'meta_sql').valor).toBeNull()
  })
  it('respeita uma meta explicitamente zero, mas não parcela nula/inválida', () => {
    expect(metaCadastrada([{ ...meta, meta_qtd_vendas: 0 }], 'Inpot', ['2026-10-01'], 'meta_qtd_vendas').valor).toBe(0)
    expect(metaCadastrada([meta, { ...meta, meta_qtd_vendas: null }], 'Inpot', ['2026-10-01'], 'meta_qtd_vendas').valor).toBeNull()
  })
  it('Q4 completo soma os três meses cadastrados, sem ratear receita', () => {
    expect(metaCadastrada(MESES_MISSAO.map(m => ({ ...meta, mes_referencia: m })), 'Inpot', MESES_MISSAO, 'meta_financeira').valor).toBe(3000)
  })
})

describe('Missão: funil inverso aprovado em 20/10, exclusivo desta página', () => {
  it.each([
    ['Inpot', 3, 15, 39, 170],
    ['Eletrovias', 3, 11, 31, 310],
    ['Lisô Laser', 2, 8, 27, 180],
  ])('%s usa as taxas entre etapas, não a âncora direta MQL → Venda', (marca, vendas, sal, sql, mql) => {
    const rows = [{ ...meta, marca, meta_qtd_vendas: vendas }]
    const original = structuredClone(rows)
    const r = funilInversoMissao(rows, marca, '2026-10-01')
    expect({ sal: r.sal, sql: r.sql, mql: r.mql }).toEqual({ sal, sql, mql })
    expect(r.vendas.valor).toBe(vendas)
    expect(rows).toEqual(original)
    expect(r.sal! * r.taxas!.salVenda / 100).toBeGreaterThanOrEqual(vendas)
    expect(r.sql! * r.taxas!.sqlSal / 100).toBeGreaterThanOrEqual(r.sal!)
    expect(r.mql! * r.taxas!.mqlSql / 100).toBeGreaterThanOrEqual(r.sql!)
  })
  it('soma Closers da marca/mês antes de arredondar e ignora metas SDR publicadas', () => {
    const rows = [meta, { ...meta, meta_qtd_vendas: 1 },
      { ...meta, funcao: 'SDR', meta_qtd_vendas: 99, meta_sql: 999, meta_volume_sal: '999' },
      { ...meta, marca: 'Eletrovias', meta_qtd_vendas: 99 },
      { ...meta, mes_referencia: '2026-11-01', meta_qtd_vendas: 99 }]
    const r = funilInversoMissao(rows, 'Inpot', '2026-10-01')
    expect(r.vendas.valor).toBe(3)
    expect([r.sal, r.sql, r.mql]).toEqual([15, 39, 170])
  })
  it('respeita metas diferentes por mês, sem ratear a receita ou repetir outubro', () => {
    const rows = MESES_MISSAO.map((mes, i) => ({ ...meta, mes_referencia: mes, meta_qtd_vendas: i + 1 }))
    expect(MESES_MISSAO.map(m => funilInversoMissao(rows, 'Inpot', m).mql)).toEqual([57, 114, 170])
    const r = funilInversoMissao([meta], 'Inpot', '2026-11-01')
    expect([r.mql, r.sql, r.sal]).toEqual([null, null, null])
  })
  it.each([null, -1, NaN, Infinity])('parcela inválida %s não calcula alvo parcial', valor => {
    const r = funilInversoMissao([meta, { ...meta, meta_qtd_vendas: valor }], 'Inpot', '2026-10-01')
    expect(r.vendas.valor).toBeNull()
    expect([r.mql, r.sql, r.sal]).toEqual([null, null, null])
  })
  it('ausência não vira zero nem usa uma marca sem taxas; zero explícito é válido', () => {
    for (const r of [funilInversoMissao([], 'Inpot', '2026-10-01'),
      funilInversoMissao([{ ...meta, marca: 'Viva' }], 'Viva', '2026-10-01'),
      funilInversoMissao([{ ...meta, mes_referencia: '2027-01-01' }], 'Inpot', '2027-01-01')]) {
      expect([r.mql, r.sql, r.sal]).toEqual([null, null, null])
    }
    const zero = funilInversoMissao([{ ...meta, meta_qtd_vendas: 0 }], 'Inpot', '2026-10-01')
    expect([zero.mql, zero.sql, zero.sal]).toEqual([0, 0, 0])
  })
  it('não gera uma unidade a mais por divisão em ponto flutuante', () => {
    const r = funilInversoMissao([{ ...meta, marca: 'Eletrovias', meta_qtd_vendas: 7 }], 'Eletrovias', '2026-10-01')
    expect([r.sal, r.sql, r.mql]).toEqual([25, 70, 700])
  })
})

describe('Missão: realizado', () => {
  it('inclui somente o contrato de Odonto Club de setembro, uma vez e apenas no período da venda', () => {
    const club = { ...venda, id_lead: '6ab2b244d8374800247906c7', marca: 'Scale Partner', data_venda: '2026-09-25T13:26:08.949Z', valor_contrato: 35_880 }
    const rows = [club, { ...club, marca: 'We Scale' }, { ...club, id_lead: 'outro' }, { ...club, ciclo: 2 }]
    const anual = (vendas: VendaMissaoRow[]) => realizadoPlacaresMissao(vendas, '2026-01-01', '2026-12-15')
    expect(anual(rows)).toMatchObject({ receita: 35_880, negocios: 1 })
    expect(anual([...rows, { ...club, marca: 'Odonto Legacy' }])).toMatchObject({ receita: 35_880, negocios: 1 })
    expect(anual([{ ...club, status_atual: 'Perdido' }]).negocios).toBe(0)
    expect(anual([{ ...club, data_venda: '2026-10-01' }]).negocios).toBe(0)
    expect(anual([]).receita).toBe(0)
    expect(anual([{ ...club, valor_contrato: 30_000 }]).receita).toBe(30_000)
    expect(realizadoPlacaresMissao(rows, '2026-01-01', '2026-09-24').negocios).toBe(0)
    expect(realizadoPlacaresMissao(rows, '2026-10-01', '2026-12-15')).toMatchObject({ receita: 0, negocios: 0 })
  })
  it('mantém a venda de 13/11 em Legacy uma vez, sem importar o histórico de Premium Club para o anual', () => {
    const legacy = { ...venda, marca: 'Odonto Legacy', data_venda: '2026-11-13', valor_contrato: 22_000 }
    const historico = { ...legacy, id_lead: 'historico', marca: 'Premium Club', data_venda: '2026-03-01' }
    const rows = [legacy, { ...legacy, marca: 'Odonto Scale' }, historico, { ...legacy, id_lead: 'partner', marca: 'Scale Partner' }]
    for (const inicio of ['2026-01-01', '2026-10-01']) {
      expect(realizadoPlacaresMissao(rows, inicio, '2026-11-12').receita).toBe(0)
      expect(realizadoPlacaresMissao(rows, inicio, '2026-11-13')).toMatchObject({ receita: 22_000, negocios: 1 })
    }
  })
  it('placares incluem Legacy e Odonto Scale e excluem Scale Partner e We Scale', () => {
    const rows = [venda, venda,
      { ...venda, id_lead: 'setembro', marca: 'Viva', data_venda: '2026-10-01T02:59:59Z' },
      { ...venda, id_lead: 'ajuste', marca: 'Oral Unic', valor_contrato: -10 },
      { ...venda, id_lead: 'sem-valor', marca: 'B2Case', valor_contrato: null },
      { ...venda, id_lead: 'perdido', status_atual: 'Perdido' },
      { ...venda, id_lead: 'futuro', data_venda: '2026-12-02' },
      ...['Odonto Legacy', 'Odonto Scale', 'Scale Partner', 'We Scale'].map((marca, i) => ({ ...venda, id_lead: `produto-${i}`, marca, valor_contrato: i === 0 ? null : 200 })),
    ]
    const original = structuredClone(rows)
    expect(realizadoPlacaresMissao(rows, '2026-01-01', '2026-12-01')).toEqual({ receita: 390.5, unidades: 18, negocios: 6, semValor: 2 })
    expect(realizadoPlacaresMissao(rows, '2026-10-01', '2026-12-01')).toEqual({ receita: 290.25, unidades: 15, negocios: 5, semValor: 2 })
    expect(realizadoMissao(rows, '2026-01-01', '2026-12-01')).toEqual({ receita: 790.5, unidades: 24, negocios: 8, semValor: 2 })
    expect(rows).toEqual(original)
  })
  it('conta Legacy uma vez por ciclo e respeita a virada do trimestre em Brasília', () => {
    const legacy = { ...venda, marca: 'Odonto Legacy', data_venda: '2026-10-01T02:59:59Z' }
    const rows = [legacy, { ...legacy, marca: 'Odonto Scale' },
      { ...legacy, ciclo: 2, data_venda: '2026-10-01T03:00:00Z' }]
    expect(realizadoPlacaresMissao(rows, '2026-01-01', '2026-12-15')).toMatchObject({ receita: 200.5, negocios: 2 })
    expect(realizadoPlacaresMissao(rows, '2026-10-01', '2026-12-15')).toMatchObject({ receita: 100.25, negocios: 1 })
  })
  it('quadro de metas soma sete marcas no mês, preservando ausência de cadastro', () => {
    const dados: DadosMissao = { hoje: '2026-10-07', atualizadoEm: '', etapas: [], midia: [],
      vendas: [venda, { ...venda, id_lead: 'legacy', marca: 'Odonto Legacy' },
        { ...venda, id_lead: 'oral', marca: 'Oral Unic', valor_contrato: 50 },
        { ...venda, id_lead: 'anterior', marca: 'Inpot', data_venda: '2026-09-30' }],
      metas: [{ ...meta, nome_colaborador: 'Closer Inpot' }, { ...meta, nome_colaborador: 'Closer Oral', marca: 'Oral Unic', meta_financeira: 200, meta_qtd_vendas: 2 },
        { ...meta, marca: 'Viva', meta_financeira: null, meta_qtd_vendas: null }] }
    const r = metaPeriodoMissao(dados)
    expect(r.linhas.map(l => l.marca)).toEqual(['Oral Unic', 'Inpot', 'Eletrovias', 'Lisô Laser', 'B2Case', 'Viva', 'Instituto do Autismo'])
    expect(r.total).toEqual({ receita: 150.25, fechamentos: 2, metaReceita: 1200, metaFechamentos: 4 })
    expect(r.linhas.find(l => l.marca === 'Viva')?.metaReceita).toBe(0)
    expect(metaPeriodoMissao({ ...dados, metas: [] }).total.metaReceita).toBe(0)
  })
  it('aplica trava Ganho, dedupe por ciclo, quantidade e receita sem multiplicar', () => {
    const r = realizadoMissao([venda, venda, { ...venda, ciclo: 2 }, { ...venda, id_lead: 'revertido', status_atual: 'Perdido' }], '2026-01-01', '2026-12-31')
    expect(r).toEqual({ receita: 200.5, unidades: 6, negocios: 2, semValor: 0 })
  })
  it('distingue anual, trimestre e marca sem excluir origens ou marcas secundárias', () => {
    const rows = [venda, { ...venda, id_lead: 'setembro', data_venda: '2026-09-30T12:00:00Z', marca: 'Viva' }]
    expect(realizadoMissao(rows, '2026-01-01', '2026-10-07').receita).toBe(200.5)
    expect(realizadoMissao(rows, '2026-10-01', '2026-10-07').receita).toBe(100.25)
    expect(realizadoMissao(rows, '2026-01-01', '2026-10-07', 'Viva').receita).toBe(100.25)
  })
  it('respeita virada em Brasília, datas futuras e ausência de valor/unidades', () => {
    const rows = [venda, { ...venda, id_lead: 'virada', data_venda: '2026-10-01T02:59:59Z' }, { ...venda, id_lead: 'sem-valor', valor_contrato: null, quantidade_unidades: null }, { ...venda, id_lead: 'futuro', data_venda: '2026-10-08' }]
    expect(realizadoMissao(rows, '2026-10-01', '2026-10-07')).toEqual({ receita: 100.25, unidades: 4, negocios: 2, semValor: 1 })
  })
  it('preserva ajustes de receita negativos e fallback de unidades de Vendas', () => {
    expect(realizadoMissao([{ ...venda, valor_contrato: -10.25, quantidade_unidades: -2 }], '2026-10-01', '2026-10-07')).toEqual({ receita: -10.25, unidades: 1, negocios: 1, semValor: 0 })
  })
  it('SQL e SAL usam datas próprias, por ciclo, não duplicam handoff nem exigem Ganho', () => {
    const row = { id_lead: 'teste', ciclo: 1, marca: 'Inpot', status_atual: 'Em andamento', data_agendamento_reuniao_sql: '2026-10-01T03:00:00Z', data_sal: '2026-10-03' }
    expect(etapasMissao([row, row, { ...row, ciclo: 2, data_sal: null }, { ...row, id_lead: 'fora', data_agendamento_reuniao_sql: '2026-10-01T02:00:00Z', data_sal: '2026-10-08' }], 'Inpot', '2026-10-01', '2026-10-07')).toEqual({ sql: 2, sal: 1 })
    expect(etapasMissao([{ ...row, status_atual: 'Excluído' }, { ...row, marca: 'Viva' }], 'Inpot', '2026-10-01', '2026-10-07')).toEqual({ sql: 0, sal: 0 })
  })
})

describe('Missão: pacing mensal', () => {
  it.each([
    ['Inpot', 36_000, 19_567, 89],
    ['Eletrovias', 28_000, 6_215, 168],
    ['Lisô Laser', 28_800, 1_800, 6],
  ] as const)('preserva histórico e usa a verba aprovada de %s em toda a projeção', (marca, anterior, dezembro, mql) => {
    for (const mes of ['2026-10-01', '2026-11-01']) {
      expect(pacingMissao([], marca, mes).orcamento).toBe(anterior)
      expect(projecaoMqlMidia(marca, mes)?.orcamento).toBe(anterior)
    }
    const row = { id: 'gasto', marca, dia: '2026-12-01', canal: 'meta', spend_brl: 100 }
    const pacing = pacingMissao([row, row, { ...row, id: 'fora', dia: '2026-11-30' }], marca, '2026-12-08')
    expect(pacing.gasto).toBe(100)
    expect(pacing.orcamento).toBe(dezembro)
    expect(pacing.previsto).toBeCloseTo(dezembro * 8 / 31)
    expect(pacing.ritmo).toBeCloseTo(100 / (dezembro * 8 / 31))
    expect(projecaoMqlMidia(marca, '2026-12-01')).toEqual({ orcamento: dezembro, mql })
    expect(projecaoMqlMidia(marca, '2027-01-01')).toBeNull()
  })
  it('Eletrovias preserva outubro e novembro e aplica revisão de dezembro', () => {
    const valores = MESES_MISSAO.map(m => pacingMissao([], 'Eletrovias', m).orcamento)
    expect(valores).toEqual([28_000, 28_000, 6_215])
    expect(valores.reduce<number>((s, v) => s + (v ?? 0), 0)).toBe(62_215)
    expect(pacingMissao([], 'Eletrovias', '2026-10-07').previsto).toBeCloseTo(28_000 * 7 / 31)
    expect(pacingMissao([], 'Lisô Laser', '2026-10-07').orcamento).toBe(28_800)
    expect(pacingMissao([], 'Eletrovias', '2027-01-01').orcamento).toBeNull()
  })
  it('rateia só orçamento, soma mídia até hoje e marca proporção de dias corridos', () => {
    const row = { id: 'm1', marca: 'Inpot', dia: '2026-10-01', canal: 'meta', spend_brl: 100 }
    const r = pacingMissao([row, row, { ...row, id: 'm2', spend_brl: 200, canal: 'google' }, { ...row, id: 'futuro', dia: '2026-10-08' }], 'Inpot', '2026-10-07')
    expect(r.gasto).toBe(300); expect(r.orcamento).toBe(36_000)
    expect(r.previsto).toBeCloseTo(36_000 * 7 / 31)
    expect(r.ritmo).toBeCloseTo(300 / (36_000 * 7 / 31))
  })
  it('dezembro usa verba revisada; não inventa orçamento fora do plano', () => {
    expect(pacingMissao([], 'Inpot', '2026-12-31').orcamento).toBe(19_567)
    expect(pacingMissao([], 'Inpot', '2027-01-01').orcamento).toBeNull()
    expect(proximoDia('2026-12-31')).toBe('2027-01-01')
  })
})
