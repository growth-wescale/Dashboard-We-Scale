import { describe, expect, it } from 'vitest'
import {
  STATUS_ORDEM, cadastroAConferir, diasDesde, esteiraPorStatus, filtrarNegocios, filtrarUnidades,
  funilNegocios, kpisNegocios, kpisUnidades, matrizUnidadeEtapa,
  type NegocioRepasse, type UnidadeRepasse,
} from './repasseUnidades'

const hoje = new Date('2026-12-15T12:00:00-03:00')

function un(p: Partial<UnidadeRepasse>): UnidadeRepasse {
  return {
    id_empresa: p.id_empresa ?? 'x', nome: 'Repasse OU - X', prefixo: 'OU', marca: 'Oral Unic', unidade: 'X', uf: 'SP',
    status: null, status_exibicao: 'Sem status', data_entrada: null, data_entrada_efetiva: '2026-01-01',
    entrada_estimada: false, data_inauguracao: null, tipologia: null, valuation: null, capex: null, passivo: null,
    recebiveis: null, custo_fixo: null, custo_variavel: null, lucro_mensal: null, pct_repasse: null, trafego_pago: null,
    nome_pasta: null, link_sistema: null, responsavel: null, criado_em_rd: null, atualizado_em_rd: null,
    status_desde: '2026-12-15', status_desde_exato: false, negocios_abertos: 0, negocios_total: 0,
    link_rd: 'https://crm.rdstation.com/app/organizations/x', sincronizado_em: null,
    ...p,
  }
}

function ng(p: Partial<NegocioRepasse>): NegocioRepasse {
  return {
    id_deal: p.id_deal ?? 'd', nome: 'Lead', id_empresa: 'e1', unidade: 'Petrolina', uf: 'PE',
    id_etapa: 's1', etapa: 'Novos Leads', ordem_etapa: 1, situacao: 'Em andamento', responsavel: 'Sandra Turato',
    criado_em: '2026-08-26T12:00:00-03:00', fechado_em: null, cidade: null, estado: null, capital_disponivel: null,
    sub_fonte: null, motivo_perda: null, etapa_desde: '2026-08-26T12:00:00-03:00', link_rd: 'https://x',
    ...p,
  }
}

describe('kpisUnidades', () => {
  it('conta em repasse, entradas do mês, concluídas no ano e sem status', () => {
    const us = [
      un({ id_empresa: 'a', status: null, status_exibicao: 'Sem status', data_entrada_efetiva: '2026-12-01' }),
      un({ id_empresa: 'b', status: 'Em Repasse', status_exibicao: 'Em Repasse', data_entrada_efetiva: '2026-11-10' }),
      un({ id_empresa: 'c', status: 'Concluído', status_exibicao: 'Concluído', status_desde: '2026-12-05', status_desde_exato: true, data_entrada_efetiva: '2026-06-01' }),
      un({ id_empresa: 'd', status: 'Concluído', status_exibicao: 'Concluído', status_desde_exato: false, data_entrada_efetiva: '2026-07-01' }),
    ]
    expect(kpisUnidades(us, hoje)).toEqual({ emRepasse: 2, entraramNoMes: 1, concluidasNoAno: 1, concluidasSemData: 1, semStatus: 1 })
  })
})

describe('esteiraPorStatus', () => {
  it('sempre os 5 status, na ordem, mesmo vazio', () => {
    expect(esteiraPorStatus([])).toEqual(STATUS_ORDEM.map(status => ({ status, total: 0 })))
  })
  it('status desconhecido vai no fim', () => {
    const r = esteiraPorStatus([un({ status: 'Pausado', status_exibicao: 'Pausado' }), un({})])
    expect(r[0]).toEqual({ status: 'Sem status', total: 1 })
    expect(r[r.length - 1]).toEqual({ status: 'Pausado', total: 1 })
  })
})

describe('filtrarUnidades', () => {
  const us = [un({ id_empresa: 'a', unidade: 'São Bernardo do Campo', uf: 'SP' }), un({ id_empresa: 'b', unidade: 'Petrolina', uf: 'PE', status_exibicao: 'Em Repasse' })]
  it('busca sem acento e sem maiúscula', () => {
    expect(filtrarUnidades(us, { status: [], uf: [], busca: 'sao bernardo' }).map(u => u.id_empresa)).toEqual(['a'])
  })
  it('filtra por status e UF; lista vazia = todos', () => {
    expect(filtrarUnidades(us, { status: ['Em Repasse'], uf: [], busca: '' }).map(u => u.id_empresa)).toEqual(['b'])
    expect(filtrarUnidades(us, { status: [], uf: ['SP'], busca: '' }).map(u => u.id_empresa)).toEqual(['a'])
  })
})

describe('cadastroAConferir', () => {
  it('junta os 4 motivos', () => {
    const r = cadastroAConferir([
      un({ id_empresa: 'a', unidade: 'Santa de Parnaíba', status: null, entrada_estimada: true, uf: null }),
      un({ id_empresa: 'b', unidade: 'Santana de Pernaiba', status: 'Análise Squad', uf: 'SP' }),
    ])
    expect(r.find(x => x.id_empresa === 'a')?.motivos).toEqual(['Sem status', 'Sem data de entrada', 'Sem UF no nome', 'Repetida'])
    expect(r.find(x => x.id_empresa === 'b')?.motivos).toEqual(['Repetida'])
  })
  it('repetida tolera erro de digitação, mas não junta cidades diferentes', () => {
    const r = cadastroAConferir([
      un({ id_empresa: 'r1', unidade: 'Ribeirão Preto', status: 'Em Repasse' }),
      un({ id_empresa: 'r2', unidade: 'Riberão Preto', status: 'Em Repasse' }),
      un({ id_empresa: 'p', unidade: 'Porto Belo', status: 'Em Repasse' }),
      un({ id_empresa: 's', unidade: 'Santo Amaro', status: 'Em Repasse' }),
      un({ id_empresa: 'e', unidade: 'Esteio', status: 'Em Repasse' }),
      un({ id_empresa: 'n', unidade: 'Sinop', status: 'Em Repasse' }),
    ])
    expect(r.map(x => x.id_empresa).sort()).toEqual(['r1', 'r2'])
  })
  it('prefixo desconhecido aparece como nome fora do padrão', () => {
    const r = cadastroAConferir([un({ id_empresa: 'z', prefixo: null, marca: null, status: 'Em Repasse', uf: 'SP' })])
    expect(r[0].motivos).toEqual(['Nome fora do padrão'])
  })
  it('unidade com cadastro completo não entra', () => {
    expect(cadastroAConferir([un({ status: 'Em Repasse', uf: 'SP', entrada_estimada: false })])).toEqual([])
  })
})

describe('diasDesde', () => {
  it('conta dias corridos em Brasília; nulo vira null', () => {
    expect(diasDesde('2026-12-05', hoje)).toBe(10)
    expect(diasDesde('2026-12-15T01:00:00-03:00', hoje)).toBe(0)
    expect(diasDesde(null, hoje)).toBeNull()
  })
})

describe('negócios', () => {
  const ns = [
    ng({ id_deal: '1', situacao: 'Em andamento', criado_em: '2026-12-03T10:00:00-03:00', etapa: 'Contato Efetivo', id_etapa: 's3', ordem_etapa: 3 }),
    ng({ id_deal: '2', situacao: 'Em andamento', etapa: 'Novos Leads', id_etapa: 's1', ordem_etapa: 1, unidade: 'Sem unidade', id_empresa: null }),
    ng({ id_deal: '3', situacao: 'Ganho' }),
    ng({ id_deal: '4', situacao: 'Perdido', etapa: 'Etapa velha', id_etapa: 'sx', ordem_etapa: null }),
  ]
  it('kpis', () => {
    expect(kpisNegocios(ns, hoje)).toEqual({ abertos: 2, novosNoMes: 1, ganhos: 1, perdidos: 1 })
  })
  it('funil só com abertos, na ordem; sem ordem no fim', () => {
    const f = funilNegocios([...ns, ng({ id_deal: '5', etapa: 'Etapa velha', id_etapa: 'sx', ordem_etapa: null })])
    expect(f.map(x => [x.etapa, x.abertos])).toEqual([['Novos Leads', 1], ['Contato Efetivo', 1], ['Etapa velha', 1]])
  })
  it('matriz unidade × etapa soma só abertos e põe "Sem unidade" por último', () => {
    const m = matrizUnidadeEtapa(ns)
    expect(m.map(x => x.unidade)).toEqual(['Petrolina', 'Sem unidade'])
    expect(m[0]).toMatchObject({ total: 1, porEtapa: { s3: 1 } })
  })
  it('filtrarNegocios por situação e período de criação', () => {
    const vazio = { unidades: [], etapas: [], situacoes: [], responsaveis: [], criadoDe: null, criadoAte: null }
    expect(filtrarNegocios(ns, { ...vazio, situacoes: ['Ganho'] }).map(n => n.id_deal)).toEqual(['3'])
    expect(filtrarNegocios(ns, { ...vazio, criadoDe: '2026-12-01', criadoAte: '2026-12-15' }).map(n => n.id_deal)).toEqual(['1'])
    expect(filtrarNegocios(ns, { ...vazio, unidades: ['e1'] }).map(n => n.id_deal)).toEqual(['1', '3', '4'])
  })
})
