import { describe, expect, it } from 'vitest'
import { ehRepasse, extrairCampos, lerNomeEmpresa, montarEmpresa, semToken, type RdOrganizacao } from './empresa.ts'

function cf(id: string, value: unknown) {
  return { value, custom_field_id: id, custom_field: { id } }
}

describe('lerNomeEmpresa', () => {
  it('padrão Unidade/UF', () => {
    expect(lerNomeEmpresa('Repasse OU - Não-Me-Toque/RS')).toEqual({ prefixo: 'OU', unidade: 'Não-Me-Toque', uf: 'RS' })
  })
  it('espaço duplo e UF separada por traço', () => {
    expect(lerNomeEmpresa('Repasse  OU - Esteio - RS')).toEqual({ prefixo: 'OU', unidade: 'Esteio', uf: 'RS' })
    expect(lerNomeEmpresa('Repasse OU -   Cuiaba - MT')).toEqual({ prefixo: 'OU', unidade: 'Cuiaba', uf: 'MT' })
  })
  it('prefixo em minúscula vira maiúscula; LISO e INPOT', () => {
    expect(lerNomeEmpresa('Repasse Ou - Cacoal - RO')?.prefixo).toBe('OU')
    expect(lerNomeEmpresa('Repasse LISO - Gôiania - GO')).toEqual({ prefixo: 'LISO', unidade: 'Gôiania', uf: 'GO' })
    expect(lerNomeEmpresa('Repasse  INPOT - Curitiba - PR')).toEqual({ prefixo: 'INPOT', unidade: 'Curitiba', uf: 'PR' })
  })
  it('sem UF fica com uf nula', () => {
    expect(lerNomeEmpresa('Repasse OU - Piracicaba ')).toEqual({ prefixo: 'OU', unidade: 'Piracicaba', uf: null })
    expect(lerNomeEmpresa('Repasse OU - Angra dos Reis')).toEqual({ prefixo: 'OU', unidade: 'Angra dos Reis', uf: null })
  })
  it('UF com espaço antes da barra', () => {
    expect(lerNomeEmpresa('Repasse OU - Guaratinguetá /SP')).toEqual({ prefixo: 'OU', unidade: 'Guaratinguetá', uf: 'SP' })
  })
  it('nome que não é de repasse = null', () => {
    expect(lerNomeEmpresa('Clínica X')).toBeNull()
    expect(ehRepasse('Clínica X')).toBe(false)
    expect(ehRepasse('  repasse ou - x')).toBe(true)
  })
})

describe('nome fora do padrão (revisão final)', () => {
  it('sem traço depois do prefixo ainda lê prefixo, unidade e UF', () => {
    expect(lerNomeEmpresa('Repasse OU Cuiabá')).toEqual({ prefixo: 'OU', unidade: 'Cuiabá', uf: null })
    expect(lerNomeEmpresa('Repasse OU Cuiabá/MT')).toEqual({ prefixo: 'OU', unidade: 'Cuiabá', uf: 'MT' })
  })
  it('só "Repasse" vira prefixo nulo, nunca some', () => {
    expect(lerNomeEmpresa('Repasse')).toEqual({ prefixo: null, unidade: null, uf: null })
  })
})

describe('extrairCampos', () => {
  it('converte number, date e mantém texto; inválido vira null', () => {
    const r = extrairCampos([
      cf('6b202211805d3d00257ec385', 'Em Repasse'),
      cf('6a452bfa2d03ff0020d9a6a1', '1.250.000'),
      cf('6a4568a61553260023fbdbbf', 'abc'),
      cf('6b2021f05bdaed001f0df908', '14/12/2026'),
      cf('6a45689538391e0020ecd13c', '31/02/2026'),
      cf('6ac01d6644cd8c0025bf4ce0', 'mais de 50%'),
    ])
    expect(r).toMatchObject({
      status: 'Em Repasse', valuation: 1250000, passivo: null,
      data_entrada: '2026-12-14', data_inauguracao: null, pct_repasse: 'mais de 50%',
    })
  })
  it('número com vírgula decimal arredonda e negativo vira null', () => {
    const r = extrairCampos([cf('6a456883034bae001d955524', '1234,6'), cf('6a4568b298e8b8001d5145c1', '-5')])
    expect(r.capex).toBe(1235)
    expect(r.recebiveis).toBeNull()
  })
  it('lucro/prejuízo aceita negativo; os outros valores não', () => {
    const r = extrairCampos([cf('6a4568ebca99ef00245738c4', '-12.500'), cf('6a4568a61553260023fbdbbf', '-3')])
    expect(r.lucro_mensal).toBe(-12500)
    expect(r.passivo).toBeNull()
  })
  it('número acima do que o banco guarda vira null, não derruba a rodada', () => {
    expect(extrairCampos([cf('6a452bfa2d03ff0020d9a6a1', '99999999999999999999')]).valuation).toBeNull()
  })
  it('vazio, ausente ou formato estranho viram null', () => {
    expect(extrairCampos(null).status).toBeNull()
    expect(extrairCampos([cf('6b202211805d3d00257ec385', '')]).status).toBeNull()
    expect(extrairCampos('x').valuation).toBeNull()
  })
})

describe('montarEmpresa', () => {
  const org: RdOrganizacao = {
    _id: 'o1', name: 'Repasse OU - TESTE Claude 3/MG',
    created_at: '2026-12-14T10:00:00-03:00', updated_at: '2026-12-14T11:00:00-03:00',
    user: { name: 'Sandra Turato' }, custom_fields: [cf('6b202211805d3d00257ec385', 'Análise Squad')],
  }
  it('marca teste e junta leitura do nome, campos e metadados', () => {
    expect(montarEmpresa(org)).toMatchObject({
      id_empresa: 'o1', prefixo: 'OU', unidade: 'TESTE Claude 3', uf: 'MG', eh_teste: true,
      status: 'Análise Squad', responsavel: 'Sandra Turato',
      criado_em_rd: '2026-12-14T10:00:00-03:00', atualizado_em_rd: '2026-12-14T11:00:00-03:00',
    })
    expect(montarEmpresa(org).payload).toBe(org)
  })
})

describe('semToken', () => {
  it('tira o token da mensagem de erro, inclusive na URL', () => {
    const msg = 'error sending request for url (https://crm.rdstation.com/api/v1/organizations?q=Repasse&token=abc123&page=2): timeout'
    expect(semToken(msg, 'abc123')).not.toContain('abc123')
    expect(semToken('token=zzz falhou', '')).toBe('token=[token] falhou')
  })
})
