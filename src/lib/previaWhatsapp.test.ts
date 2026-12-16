import { afterEach, expect, it, vi } from 'vitest'

afterEach(() => { vi.unstubAllEnvs(); vi.unstubAllGlobals(); vi.resetModules() })

it('a prévia de campanhas exige habilitação explícita em localhost', async () => {
  vi.stubEnv('VITE_PREVIA_WHATSAPP_CAMPANHAS', 'true')
  vi.stubGlobal('location', { hostname: '127.0.0.1' })
  expect((await import('./previaWhatsapp')).whatsappCampanhasPrevia).toBe(true)
})

it('a flag da prévia não troca a página em produção', async () => {
  vi.stubEnv('VITE_PREVIA_WHATSAPP_CAMPANHAS', 'true')
  vi.stubGlobal('location', { hostname: 'dashboard.srv1816822.hstgr.cloud' })
  const config = await import('./previaWhatsapp')
  expect(config.whatsappCampanhasPrevia).toBe(false)
  expect(config.whatsappResumo).toBe('/api/whatsapp-ouro/v1/resumo')
})

it('preserva a página atual quando a prévia não foi habilitada', async () => {
  vi.stubEnv('VITE_PREVIA_WHATSAPP_CAMPANHAS', 'false')
  vi.stubGlobal('location', { hostname: 'localhost' })
  expect((await import('./previaWhatsapp')).whatsappCampanhasPrevia).toBe(false)
})
