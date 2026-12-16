import { describe, expect, it } from 'vitest'
import {
  graficoRD,
  medirRD,
  planilhaRD,
  publicoRD,
  validarContatosRD,
  validarRD,
  type CampanhaRD,
} from './disparosWhatsapp'

const a: CampanhaRD = {
  id: 'a'.repeat(24),
  nome: 'A',
  marca: 'Inpot',
  grupo: 'D1',
  dia: '2026-12-09',
  tipo: 'Disparo',
  total: 332,
  enviados: 304,
  entregues: 279,
  lidos: 145,
  falhas: 28,
  cliques: 20,
  comClique: 20,
  revisar: 1,
  outros: 0,
}
const b: CampanhaRD = {
  ...a,
  id: 'b'.repeat(24),
  nome: 'B',
  total: 5,
  enviados: 4,
  entregues: 3,
  lidos: 2,
  falhas: 1,
  cliques: 2,
  comClique: 1,
  revisar: 0,
}
const contato = {
  id: a.id,
  telefone: '5511000000000',
  nome: '=TESTE',
  email: '',
  status: 'read',
  cliques: 1,
  revisar: false,
  cadastroConfirmado: true,
}

describe('disparos por ID', () => {
  it('mantém campanhas distintas no mesmo dia e calcula taxas pelos totais', () => {
    const r = medirRD([a, b])
    expect(r).toMatchObject({
      custo: 138.6,
      entregues: 282,
      enviados: 308,
      lidos: 147,
      cliques: 22,
      ctr: '7,1%',
      envio: '91,4%',
    })
    const g = graficoRD([a, b], '2026-12-08', '2026-12-09')
    expect(g.series[0].pontos[0].custo).toBeNull()
    expect(g.series[0].pontos[1].custo).toBe(138.6)
    expect(medirRD([]).ctr).toBe('—')
    expect(medirRD([a, { ...b, tipo: 'Teste' }]).custo).toBe(138.6)
  })
  it('rejeita IDs repetidos e números inconsistentes', () => {
    const validar = (campanhas: CampanhaRD[]) =>
      validarRD({ versao: 4, fonte: 'rd-v4', gerado: '2026-12-16', campanhas, pendentes: [] })
    expect(() => validar([a, b])).not.toThrow()
    expect(() => validar([a, a])).toThrow()
    expect(() => validar([{ ...a, entregues: 310 }])).toThrow()
  })
  it('exige todas as linhas e o vínculo de cada clique com a campanha selecionada', () => {
    const origem = { ...a, cliques: 1, comClique: 1, revisar: 0 }
    expect(validarContatosRD([contato], [origem])).toEqual([contato])
    for (const c of [
      { id: b.id },
      { cliques: 2 },
      { status: 'failed' },
      { cadastroConfirmado: false, email: 'teste@example.org' },
    ]) {
      expect(() => validarContatosRD([{ ...contato, ...c }], [origem])).toThrow()
    }
    expect(() => validarContatosRD([], [origem])).toThrow()
    expect(() => validarContatosRD([contato], [{ ...origem, tipo: 'Teste' }])).toThrow()
  })
  it('conserva o nome mais recente e não exporta e-mail sem vínculo confirmado', () => {
    const lista = publicoRD(
      [contato, { ...contato, id: b.id, nome: 'Novo', email: 'teste@example.org', cadastroConfirmado: false }],
      [a, { ...b, dia: '2026-12-11' }],
    )
    expect(lista[0]).toMatchObject({ nome: 'Novo', email: '', cliques: 2 })
  })
  it('exporta uma linha por telefone e protege células de planilha', () => {
    const rows = [
      contato,
      { ...contato, id: b.id, cliques: 2, email: 'teste@example.org' },
      { ...contato, revisar: true },
      { ...contato, status: 'failed' },
    ]
    const lista = publicoRD(rows, [a, b])
    expect(lista).toHaveLength(1)
    expect(lista[0]).toMatchObject({ email: 'teste@example.org', campanhas: 'A | B', cliques: 3 })
    expect(planilhaRD(lista)).toContain('"\'=TESTE"')
    expect(
      publicoRD(rows, [
        { ...a, tipo: 'Teste' },
        { ...b, tipo: 'A confirmar' },
      ]),
    ).toHaveLength(0)
  })
})
