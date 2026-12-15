import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'
import { describe, expect, it, vi } from 'vitest'
import type { DadosMissao } from '@/lib/missaoMetas'
const mocks = vi.hoisted(() => ({ acesso: true, hook: vi.fn() }))
vi.mock('@/contexts/AcessoContext', () => ({ useAcesso: () => ({ pode: () => mocks.acesso, carregando: false }) }))
vi.mock('@/hooks/useMissaoResumo', () => ({ useMissaoResumo: mocks.hook }))
import { MissaoImpossivel, MissaoPainel } from './MissaoImpossivel'
import { pacingTrimestre } from '@/lib/missaoMetas'

const dados: DadosMissao = { inbound: { Inpot: { inbound: 36, semOrigem: 0 }, Eletrovias: { inbound: 0, semOrigem: 0 }, 'Lisô Laser': { inbound: 0, semOrigem: 0 } }, hoje: '2026-10-07', atualizadoEm: '2026-10-07T12:00:00Z', vendas: [],
  metas: ['Inpot', 'Eletrovias', 'Lisô Laser'].map(marca => ({ mes_referencia: '2026-10-01', marca, funcao: 'Closer', meta_qtd_vendas: marca === 'Lisô Laser' ? 2 : 3, meta_financeira: null, meta_sql: null, meta_volume_sal: null })), etapas: [], midia: [] }
describe('Missão: apresentação e isolamento', () => {
  it('dezembro mostra a verba revisada nos cards e no plano, com a meta anual revista e a trimestral preservada', () => {
    const html = renderToStaticMarkup(createElement(MissaoPainel, { dados: { ...dados, hoje: '2026-12-08' } }))
    for (const valor of ['19.567,00', '6.215,00', '1.800,00', '27.582,00', '213.182,00', '91.567,00', '62.215,00', '59.400,00']) {
      expect(html).toContain(valor)
    }
    for (const antigo of ['18.000,00', '20.000,00', '14.400,00', '238.000,00', '40% / 40% / 20%']) {
      expect(html).not.toContain(antigo)
    }
    for (const meta of [89, 168, 6]) expect(html).toContain(`/ ${meta}</span>`)
    expect(html).toContain('Meta anual · 2026')
    expect(html).toContain('5.143.364,00')
    expect(html).toContain('2.068.360,00')
  })
  it('omite o aviso de contrato sem valor nos dois placares sem alterar receita nem contagem', () => {
    const venda = { id_lead: 'a', ciclo: 1, marca: 'Inpot', status_atual: 'Ganho', valor_contrato: 1000, quantidade_unidades: 1, data_venda: '2026-10-02' }
    const html = renderToStaticMarkup(createElement(MissaoPainel, { dados: { ...dados, vendas: [
      venda, { ...venda, id_lead: 'b', valor_contrato: null },
    ] } }))
    const placares = html.match(/<section class="missao-placar"[\s\S]*?<\/section>/g) ?? []
    expect(placares).toHaveLength(2)
    for (const placar of placares) {
      expect(placar).not.toContain('sem valor de contrato')
      expect(placar).not.toContain('Não acrescentam receita ao total')
      expect(placar).toContain('2 negócios ganhos')
      expect(placar).toContain('1.000,00')
    }
    expect(placares[0]).toContain('5.142.364,00')
    expect(placares[1]).toContain('2.067.360,00')
  })
  it('os dois placares recalculam receita, saldo, atingimento e ganhos com Legacy e sem Partner', () => {
    const venda = { id_lead: 'marca', ciclo: 1, marca: 'Inpot', status_atual: 'Ganho', valor_contrato: 1000, quantidade_unidades: 1, data_venda: '2026-10-02' }
    const html = renderToStaticMarkup(createElement(MissaoPainel, { dados: { ...dados, vendas: [venda,
      { ...venda, id_lead: 'legacy', marca: 'Odonto Legacy', valor_contrato: 22000 },
      { ...venda, id_lead: 'partner', marca: 'Scale Partner', valor_contrato: 1997 },
    ] } }))
    const anual = html.match(/<section[^>]*aria-label="Meta anual · 2026"[\s\S]*?<\/section>/)![0]
    const trimestre = html.match(/<section[^>]*aria-label="Missão · outubro a dezembro"[\s\S]*?<\/section>/)![0]
    for (const placar of [anual, trimestre]) {
      expect(placar).toContain('23.000,00')
      expect(placar).toContain('2 negócios ganhos')
      expect(placar).toContain('Marcas e Odonto Legacy · todas as origens')
      expect(placar).not.toContain('24.997,00')
    }
    expect(anual).toContain('5.120.364,00')
    expect(anual).toContain('0,45% atingidos')
    expect(trimestre).toContain('2.045.360,00')
    expect(trimestre).toContain('1,11% atingidos')
  })
  it('marca pacing mensal e anual, e CP-MQL usa referência de eficiência', () => {
    const lead: NonNullable<DadosMissao['leads']>[number] = { id: 'a', dia: '2026-10-01', marca: 'Inpot', email: 'teste', telefone: null, dados_extras: { lead_type: 'MQL' }, nome: null, uf: null, cidade: null, utm_source: null, utm_medium: null, utm_campaign: null, formulario: null, row_hash: null, criado_em: '2026-10-01T12:00:00Z' }
    const html = renderToStaticMarkup(createElement(MissaoPainel, { dados: { ...dados, leads: [lead] } }))
    expect(html).toContain(`left:${7 / 31 * 100}%`)
    expect(html).toContain('title="Referência: 100%"')
    expect(html).toContain('Traço: 100% de eficiência')
    expect(html).toContain('title="Referência: 76,71%"')
  })
  it('pacing trimestral inclusivo não rateia receita e limita início/fim', () => {
    expect(pacingTrimestre('2026-09-30')).toBe(0)
    expect(pacingTrimestre('2026-10-01')).toBeCloseTo(1 / 92)
    expect(pacingTrimestre('2026-10-08')).toBeCloseTo(8 / 92)
    expect(pacingTrimestre('2026-12-31')).toBe(1)
    expect(pacingTrimestre('2027-01-01')).toBe(1)
  })
  it('MQL com meta mostra percentual; sem meta mantém barra neutra sem zero fictício', () => {
    const lead: NonNullable<DadosMissao['leads']>[number] = { id: 'a', dia: '2026-10-01', marca: 'Inpot', email: 'teste', telefone: null, dados_extras: { lead_type: 'MQL' }, nome: null, uf: null, cidade: null, utm_source: null, utm_medium: null, utm_campaign: null, formulario: null, row_hash: null, criado_em: '2026-10-01T12:00:00Z' }
    const html = renderToStaticMarkup(createElement(MissaoPainel, { dados: { ...dados, leads: [lead], metasMql: [{ marca: 'Inpot', valor_meta: 2 }] } }))
    expect(html).toContain('0,59% atingidos')
    expect(html).not.toContain('meta pendente')
    expect(html).toContain('esperado pelos dias transcorridos do trimestre')
    const pendente = renderToStaticMarkup(createElement(MissaoPainel, { dados: { ...dados, metas: [] } }))
    expect(pendente).toContain('meta pendente')
    expect(pendente).toContain('falta completar a meta de vendas dos Closers deste mês')
    expect(pendente).toContain('/ 164'); expect(pendente).toContain('/ 757'); expect(pendente).toContain('/ 96')
  })
  it('preserva os dois placares e mostra nove cards mensais sem vendas por marca', () => {
    const html = renderToStaticMarkup(createElement(MissaoPainel, { dados }))
    expect(html).toContain('Meta anual · 2026'); expect(html).toContain('Missão · outubro a dezembro')
    expect(html).toContain('5.143.364,00'); expect(html).toContain('2.068.360,00')
    expect(html).not.toContain('Unidades vendidas no mês')
    expect((html.match(/<article/g) ?? []).length).toBe(9)
    expect(html).toContain('MQL e CP-MQL · Inpot')
    expect(html).toContain('SQL · reuniões agendadas'); expect(html).toContain('>SAL<')
    expect(html).toContain('Pacing de investimento'); expect(html).toContain('CP-MQL'); expect(html).toContain('/ 170'); expect(html).toContain('/ 310'); expect(html).toContain('/ 180')
    expect((html.match(/<span>Marketing · MQLs Inbound<\/span>/g) ?? []).length).toBe(3)
    expect(html.indexOf('<span>MQL</span>')).toBeLessThan(html.indexOf('<span>Marketing · MQLs Inbound</span>'))
    expect(html.indexOf('<span>Marketing · MQLs Inbound</span>')).toBeLessThan(html.indexOf('<span>CP-MQL</span>'))
    expect(html).toContain('/ 164'); expect(html).toContain('/ 757'); expect(html).toContain('/ 96')
    expect(html).toContain('aria-label="Marketing · MQLs Inbound"')
    expect(html).toContain('36.000,00 de investimento projetado ÷')
    expect(html).toContain('220,00 de CP-MQL projetado')
    expect(html).toContain('Taxas do print: MQL → SQL 23% · SQL → SAL 39% · SAL → Venda 20%')
    expect(html).toContain('São referências de planejamento, não conversões observadas no CRM')
    expect(html).toContain('base: 3 vendas cadastradas no mês')
  })
  it('mostra a tabela de metas das sete marcas antes do plano de investimento', () => {
    const venda = { id_lead: 'ganho', ciclo: 1, marca: 'Inpot', status_atual: 'Ganho', valor_contrato: 100, quantidade_unidades: 1, data_venda: '2026-10-02' }
    const html = renderToStaticMarkup(createElement(MissaoPainel, { dados: { ...dados, vendas: [venda] } }))
    expect(html.indexOf('id="missao-meta-periodo"')).toBeLessThan(html.indexOf('id="missao-plano"'))
    expect(html).toContain('Meta do período')
    expect(html).toContain('role="region" aria-label="Meta do período por marca"')
    expect(html).toContain('100,00')
    expect(html).toContain('>Viva</th><td>—</td>')
    expect((html.match(/<tr/g) ?? []).length).toBeGreaterThanOrEqual(9)
  })
  it('separa os 36 Inbound dos 108 MQLs totais na projeção de 164', () => {
    const metas = dados.metas.map(m => m.marca === 'Inpot' ? { ...m, meta_qtd_vendas: 4 } : m)
    const leads: NonNullable<DadosMissao['leads']> = Array.from({ length: 108 }, (_, i) => ({ id: `lead-${i}`, dia: '2026-10-07', marca: 'Inpot', nome: null, email: `lead-${i}@example.test`, telefone: null, uf: null, cidade: null, utm_source: null, utm_medium: null, utm_campaign: null, formulario: null, dados_extras: { lead_type: 'MQL' }, row_hash: null, criado_em: '2026-10-07T12:00:00Z' }))
    const html = renderToStaticMarkup(createElement(MissaoPainel, { dados: { ...dados, metas, leads } }))
    expect(html).toContain('108</strong><span>/ 227</span>')
    expect(html).toContain('36</strong><span>/ 164</span>')
    expect(html).toContain('21,95% atingidos')
    expect(html).toContain('Falta atingir: 128')
  })
  it('metas não diminuem com vendas realizadas; zero não divide por zero', () => {
    const venda = { id_lead: 'ganho', ciclo: 1, marca: 'Inpot', status_atual: 'Ganho', valor_contrato: 100, quantidade_unidades: 1, data_venda: '2026-10-02' }
    const html = renderToStaticMarkup(createElement(MissaoPainel, { dados: { ...dados, vendas: [venda] } }))
    expect(html).toContain('/ 170'); expect(html).toContain('100,00')
    const zero = renderToStaticMarkup(createElement(MissaoPainel, { dados: { ...dados, metas: dados.metas.map(m => ({ ...m, meta_qtd_vendas: 0 })) } }))
    expect(zero).toContain('Meta 0'); expect(zero).not.toMatch(/NaN|Infinity|meta pendente/)
  })
  it('nega acesso antes de iniciar leitura', () => {
    mocks.acesso = false; mocks.hook.mockClear()
    expect(renderToStaticMarkup(createElement(MissaoImpossivel))).toContain('Sem acesso')
    expect(mocks.hook).not.toHaveBeenCalled(); mocks.acesso = true
  })
  it('falha nunca renderiza zeros ou totais parciais', () => {
    mocks.hook.mockReturnValue({ data: dados, error: 'Falha na consulta', loading: false, bloqueado: false, atualizar: vi.fn() })
    const html = renderToStaticMarkup(createElement(MissaoImpossivel))
    expect(html).toContain('role="alert"'); expect(html).not.toContain('Receita realizada')
  })
  it('fora de Q4 omite blocos mensais e não mostra janeiro contra orçamento de outubro', () => {
    const html = renderToStaticMarkup(createElement(MissaoPainel, { dados: { ...dados, hoje: '2027-01-01' } }))
    expect(html).toContain('não se aplicam'); expect(html).not.toContain('Unidades vendidas no mês'); expect(html).not.toContain('Pacing de investimento')
  })
})
