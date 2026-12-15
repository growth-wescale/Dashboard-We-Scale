import { describe, expect, it } from 'vitest'
import {
  ABAS, ACESSO_VAZIO, ACOES, PERM_BLOQUEIO_EDITAR, parseMinhasPermissoes, pode, permissaoDaRota, primeiraRotaPermitida, restringirMarcas,
  type EstadoAcesso,
} from './permissoes'

const base: EstadoAcesso = { registrado: true, ativo: true, papel: 'X', acessoTotal: false, marcas: null, permissoes: [] }

describe('parseMinhasPermissoes', () => {
  it('lê o jsonb do banco com lista de marcas', () => {
    expect(parseMinhasPermissoes({
      registrado: true, ativo: true, papel: 'Cliente da marca', acesso_total: false, marcas: ['inpot', 'liso-laser', 'inpot'],
      permissoes: ['aba.visao-geral', 42, 'aba.saude-marca'],
    })).toEqual({
      registrado: true, ativo: true, papel: 'Cliente da marca', acessoTotal: false, marcas: ['inpot', 'liso-laser'],
      permissoes: ['aba.visao-geral', 'aba.saude-marca'],
    })
  })

  it('formato antigo com marca única ainda funciona', () => {
    expect(parseMinhasPermissoes({ registrado: true, ativo: true, marca: 'inpot' }).marcas).toEqual(['inpot'])
  })

  it('lista vazia ou nula = sem limite de marca', () => {
    expect(parseMinhasPermissoes({ registrado: true, ativo: true, marcas: [] }).marcas).toBeNull()
    expect(parseMinhasPermissoes({ registrado: true, ativo: true, marcas: null }).marcas).toBeNull()
  })

  it('formato estranho vira sem acesso', () => {
    expect(parseMinhasPermissoes(null)).toEqual(ACESSO_VAZIO)
    expect(parseMinhasPermissoes('x')).toEqual(ACESSO_VAZIO)
    expect(parseMinhasPermissoes({ registrado: 'true', acesso_total: true })).toEqual(ACESSO_VAZIO)
  })
})

describe('pode', () => {
  it('conta sem registro ou desativada não pode nada, nem com acesso total', () => {
    expect(pode(ACESSO_VAZIO, 'aba.visao-geral')).toBe(false)
    expect(pode({ ...base, ativo: false, acessoTotal: true }, 'aba.visao-geral')).toBe(false)
  })

  it('acesso total pode tudo, inclusive chave que não está na lista', () => {
    expect(pode({ ...base, acessoTotal: true }, 'acao.usuarios-gerenciar')).toBe(true)
  })

  it('segue a lista do papel', () => {
    const e = { ...base, permissoes: ['aba.visao-macro'] }
    expect(pode(e, 'aba.visao-macro')).toBe(true)
    expect(pode(e, 'aba.performance')).toBe(false)
  })

  it('limitado a marcas: só telas com filtro de marca, nenhuma ação', () => {
    const e = { ...base, marcas: ['inpot'], permissoes: ['aba.visao-macro', 'aba.sop-marketing', 'aba.okrs', 'aba.metas', 'acao.assistente-ia'] }
    expect(pode(e, 'aba.visao-macro')).toBe(true)
    expect(pode(e, 'aba.sop-marketing')).toBe(true)
    expect(pode(e, 'aba.okrs')).toBe(false)
    expect(pode(e, 'aba.metas')).toBe(false)
    expect(pode(e, 'acao.assistente-ia')).toBe(false)
  })

  it('limitado a marcas não libera tela que o papel não marca', () => {
    expect(pode({ ...base, marcas: ['inpot'], permissoes: ['aba.visao-geral'] }, 'aba.performance')).toBe(false)
  })
})

describe('restringirMarcas', () => {
  it('sem limite devolve a seleção como veio, inclusive vazia', () => {
    expect(restringirMarcas(['viva'], null)).toEqual(['viva'])
    expect(restringirMarcas([], null)).toEqual([])
  })
  it('corta o que está fora das marcas permitidas', () => {
    expect(restringirMarcas(['inpot', 'viva', 'b2case'], ['inpot', 'b2case'])).toEqual(['inpot', 'b2case'])
  })
  it('nada selecionado ou nada dentro → todas as permitidas', () => {
    expect(restringirMarcas([], ['inpot', 'b2case'])).toEqual(['inpot', 'b2case'])
    expect(restringirMarcas(['viva'], ['inpot'])).toEqual(['inpot'])
  })
})

describe('permissaoDaRota', () => {
  it('mapeia cada aba do catálogo pela rota', () => {
    for (const a of ABAS) expect(permissaoDaRota(a.rota)).toBe(a.chave)
  })

  it('casos especiais', () => {
    expect(permissaoDaRota('/acessos')).toBe('acao.usuarios-gerenciar')
    expect(permissaoDaRota('/copa-b2b')).toBe('aba.okrs')
    expect(permissaoDaRota('/cadencias')).toBeNull()
    expect(permissaoDaRota('/rota-que-nao-existe')).toBeNull()
  })
})

describe('primeiraRotaPermitida', () => {
  it('segue a ordem do menu', () => {
    expect(primeiraRotaPermitida({ ...base, permissoes: ['aba.metas', 'aba.visao-macro'] })).toBe('/funil-vendas')
  })

  it('só gerencia usuários → cai na tela de acessos', () => {
    expect(primeiraRotaPermitida({ ...base, permissoes: ['acao.usuarios-gerenciar'] })).toBe('/acessos')
  })

  it('nada liberado → null', () => {
    expect(primeiraRotaPermitida({ ...base, permissoes: ['acao.okrs-editar'] })).toBeNull()
    expect(primeiraRotaPermitida(ACESSO_VAZIO)).toBeNull()
  })
})

describe('catálogo', () => {
  it('chaves únicas e no formato que o banco aceita', () => {
    const chaves = [...ABAS.map(a => a.chave), ...ACOES.map(a => a.chave)]
    expect(new Set(chaves).size).toBe(chaves.length)
    for (const c of chaves) expect(c).toMatch(/^(aba|acao)\.[a-z0-9-]+$/)
  })
})

describe('Distribuição de Leads no catálogo', () => {
  it('a rota /relatorios exige aba.relatorios', () => {
    expect(permissaoDaRota('/relatorios')).toBe('aba.relatorios')
  })

  it('a rota /distribuicao-leads exige aba.distribuicao', () => {
    expect(permissaoDaRota('/distribuicao-leads')).toBe('aba.distribuicao')
    expect(ABAS.find(a => a.chave === 'aba.distribuicao')).toMatchObject({ label: 'Distribuição de Leads', area: 'Vendas' })
  })

  it('a rota /bloqueio-leads exige aba.bloqueio-leads, liberável por tipo de acesso', () => {
    expect(permissaoDaRota('/bloqueio-leads')).toBe('aba.bloqueio-leads')
    expect(ABAS.find(a => a.chave === 'aba.bloqueio-leads')).toMatchObject({ label: 'Bloqueio de Leads', area: 'Vendas', rota: '/bloqueio-leads' })
    const sdr: EstadoAcesso = { ...base, papel: 'SDR', permissoes: ['aba.bloqueio-leads'] }
    expect(pode(sdr, 'aba.bloqueio-leads')).toBe(true)
    expect(pode({ ...sdr, permissoes: [] }, 'aba.bloqueio-leads')).toBe(false)
    expect(pode({ ...sdr, marcas: ['inpot'] }, 'aba.bloqueio-leads')).toBe(false)
  })

  it('bloquear é uma ação à parte: quem só tem a aba vê, quem tem a ação bloqueia', () => {
    expect(PERM_BLOQUEIO_EDITAR).toBe('acao.bloqueio-leads-editar')
    expect(ACOES.find(a => a.chave === PERM_BLOQUEIO_EDITAR)).toMatchObject({ label: 'Bloquear leads' })
    const soVe: EstadoAcesso = { ...base, permissoes: ['aba.bloqueio-leads'] }
    const bloqueia: EstadoAcesso = { ...base, permissoes: ['aba.bloqueio-leads', PERM_BLOQUEIO_EDITAR] }
    expect(pode(soVe, PERM_BLOQUEIO_EDITAR)).toBe(false)
    expect(pode(bloqueia, PERM_BLOQUEIO_EDITAR)).toBe(true)
    expect(pode({ ...bloqueia, marcas: ['inpot'] }, PERM_BLOQUEIO_EDITAR)).toBe(false)
    expect(pode({ ...base, acessoTotal: true }, PERM_BLOQUEIO_EDITAR)).toBe(true)
  })

  it('existe a ação acao.distribuicao-editar', () => {
    expect(ACOES.some(a => a.chave === 'acao.distribuicao-editar')).toBe(true)
  })
})

describe('aba Repasse (unidades)', () => {
  const base2: EstadoAcesso = { registrado: true, ativo: true, papel: 'X', acessoTotal: false, marcas: null, permissoes: [] }
  it('cada sub-aba tem a sua chave', () => {
    expect(permissaoDaRota('/repasse/unidades')).toBe('aba.repasse-unidades')
    expect(permissaoDaRota('/repasse/negociacoes')).toBe('aba.repasse-unidades-negociacoes')
  })
  it('ninguém ganha sozinho; acesso total vê', () => {
    expect(pode({ ...base2, permissoes: ['aba.visao-macro'] }, 'aba.repasse-unidades')).toBe(false)
    expect(pode({ ...base2, acessoTotal: true }, 'aba.repasse-unidades-negociacoes')).toBe(true)
  })
  it('pessoa limitada a marcas não entra', () => {
    expect(pode({ ...base2, marcas: ['oral-unic'], permissoes: ['aba.repasse-unidades'] }, 'aba.repasse-unidades')).toBe(false)
  })
  it('fica na área Repasse, separada de Vendas', () => {
    expect(ABAS.filter(a => a.area === 'Repasse').map(a => a.chave)).toEqual(['aba.repasse-unidades', 'aba.repasse-unidades-negociacoes'])
  })
})
