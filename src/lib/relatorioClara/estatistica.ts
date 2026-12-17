/**
 * Relatório Clara × bot: a conta do veredito.
 * Desenho: docs/superpowers/specs/2026-12-17-relatorio-clara-vs-bot-design.md (5.6)
 *
 * - Diferença ajustada: em cada grupo (marca × canal), taxa da Clara − taxa do bot; o total
 *   pondera pelo nº de leads da Clara em cada grupo. Mudança no mix de marcas ou canais não
 *   vira mérito nem culpa da Clara.
 * - Faixa de confiança: soma das variâncias dos grupos, multiplicada pela oscilação
 *   semanal medida no bot (`sobredispersao`). A Clara tem poucas semanas, então a
 *   oscilação dela não dá para medir: usa-se a do bot nos dois lados.
 */

import { Z_UNILATERAL_90 } from '@/constants/claraCortes'

export interface Estrato {
  chave: string
  marca: string
  nBot: number
  xBot: number
  nClara: number
  xClara: number
  /** Oscilação semanal além do acaso (>= 1), medida no bot da marca. */
  fi: number
}

export interface Diferenca {
  /** Pontos de taxa (0,05 = 5 pontos). */
  diferenca: number
  inferior: number
  superior: number
  nBot: number
  nClara: number
  /** Taxa do bot "no mix da Clara" (mesmos pesos). */
  taxaBot: number
  taxaClara: number
  /** Grupos com lead da Clara mas sem nenhum do bot: ficam fora da conta. */
  semComparacao: { estratos: number; leadsClara: number }
}

/** Quanto as taxas semanais oscilam além do esperado por acaso (1 = só acaso). */
export function sobredispersao(semanas: readonly { n: number; x: number }[]): number {
  const validas = semanas.filter(s => s.n >= 1)
  if (validas.length < 4) return 1
  const n = validas.reduce((a, s) => a + s.n, 0)
  const x = validas.reduce((a, s) => a + s.x, 0)
  const p = x / n
  if (p <= 0 || p >= 1) return 1
  const chi2 = validas.reduce((a, s) => a + (s.x - s.n * p) ** 2 / (s.n * p * (1 - p)), 0)
  return Math.max(1, chi2 / (validas.length - 1))
}

/** Proporção suavizada para a variância não zerar com 0 ou 100%. */
const suave = (x: number, n: number) => (x + 0.5) / (n + 1)

export function diferencaAjustada(
  estratos: readonly Estrato[],
  z: number = Z_UNILATERAL_90,
  fatorClara = 1,
): Diferenca | null {
  const validos = estratos.filter(e => e.nBot >= 1 && e.nClara >= 1)
  const fora = estratos.filter(e => !(e.nBot >= 1 && e.nClara >= 1) && e.nClara > 0)
  const totalClara = validos.reduce((a, e) => a + e.nClara, 0)
  if (validos.length === 0 || totalClara === 0) return null

  let diferenca = 0, variancia = 0, taxaBot = 0, taxaClara = 0, nBot = 0
  for (const e of validos) {
    const w = e.nClara / totalClara
    const pb = e.xBot / e.nBot
    const pc = e.xClara / e.nClara
    diferenca += w * (pc - pb)
    taxaBot += w * pb
    taxaClara += w * pc
    nBot += e.nBot
    const sb = suave(e.xBot, e.nBot)
    const sc = suave(e.xClara, e.nClara)
    variancia += w * w * e.fi * (sb * (1 - sb) / e.nBot + sc * (1 - sc) / (e.nClara * fatorClara))
  }
  const margem = z * Math.sqrt(variancia)
  return {
    diferenca,
    inferior: diferenca - margem,
    superior: diferenca + margem,
    nBot,
    nClara: totalClara,
    taxaBot,
    taxaClara,
    semComparacao: { estratos: fora.length, leadsClara: fora.reduce((a, e) => a + e.nClara, 0) },
  }
}
