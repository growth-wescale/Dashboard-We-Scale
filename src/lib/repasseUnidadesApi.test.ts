import { describe, expect, it } from 'vitest'
import { ErroSemAcesso, carregarRepasse } from './repasseUnidadesApi'

function fetchCom(status: number, corpo: unknown): typeof fetch {
  return (async () => new Response(JSON.stringify(corpo), { status })) as unknown as typeof fetch
}

describe('carregarRepasse', () => {
  it('200 devolve linhas e a hora da sincronização', async () => {
    const r = await carregarRepasse('unidades', 'tok', fetchCom(200, { linhas: [{ id_empresa: 'a' }], sincronizado_em: '2026-12-15T18:10:00Z' }))
    expect(r).toEqual({ linhas: [{ id_empresa: 'a' }], sincronizadoEm: '2026-12-15T18:10:00Z' })
  })
  it('403 vira ErroSemAcesso', async () => {
    await expect(carregarRepasse('negocios', 'tok', fetchCom(403, { error: 'Seu acesso não libera esta tela.' }))).rejects.toBeInstanceOf(ErroSemAcesso)
  })
  it('outro erro traz a mensagem da função', async () => {
    await expect(carregarRepasse('unidades', 'tok', fetchCom(500, { error: 'x' }))).rejects.toThrow('x')
  })
  it('manda a ação e o token', async () => {
    let visto: RequestInit | undefined
    const f = (async (_u: string, init?: RequestInit) => { visto = init; return new Response('{"linhas":[]}', { status: 200 }) }) as unknown as typeof fetch
    await carregarRepasse('negocios', 'meu-token', f)
    expect(JSON.parse(String(visto?.body))).toEqual({ acao: 'negocios' })
    expect((visto?.headers as Record<string, string>).Authorization).toBe('Bearer meu-token')
  })
  it('histórico manda o id junto', async () => {
    let visto: RequestInit | undefined
    const f = (async (_u: string, init?: RequestInit) => { visto = init; return new Response('{"linhas":[]}', { status: 200 }) }) as unknown as typeof fetch
    await carregarRepasse('historico_unidade', 'tok', f, '6a8f029907cc4d0001bbb63e')
    expect(JSON.parse(String(visto?.body))).toEqual({ acao: 'historico_unidade', id: '6a8f029907cc4d0001bbb63e' })
  })
})
