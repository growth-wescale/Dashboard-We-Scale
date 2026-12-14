export interface ComunidadeLegacy {
  amostraPeriodo?: string
  testesExcluidos?: number
  criterioPerfil?: string
  ate: string
  total: number
  origens: { label: string; n: number; pct: number }[]
  quadrantes: {
    tier: 'ok' | 'mid' | 'low'
    pct: number
    label: string
    aprox: string
  }[]
  sampleN: number
  duplicados?: { leads: number; pico: string }
}

// Total ativo informado por Gabriel em 20/10. A lista é só para qualidade:
// 420 linhas, sete testes excluídos e 384 contatos únicos, usando a resposta
// mais recente por contato (aprovado inclusive nos quatro casos divergentes).
// Não extrapolar o perfil dos cadastros para os 192 membros ativos.
export const COMUNIDADE_LEGACY_OUTUBRO: ComunidadeLegacy = {
  ate: '20/10', total: 192, sampleN: 384, amostraPeriodo: '04/08–20/10/2026',
  testesExcluidos: 7, criterioPerfil: 'Última resposta por contato, conforme aprovação de 20/10.',
  origens: [],
  quadrantes: [
    { tier: 'ok', pct: 19.27, label: 'Dentista com clínica', aprox: '74 contatos da lista analisada' },
    { tier: 'mid', pct: 23.44, label: 'Dentista sem clínica', aprox: '90 contatos da lista analisada' },
    { tier: 'low', pct: 4.95, label: 'Não-dentista com clínica', aprox: '19 contatos da lista analisada' },
    { tier: 'low', pct: 52.34, label: 'Não-dentista sem clínica', aprox: '201 contatos da lista analisada' },
  ],
}

export const COMUNIDADE_LEGACY_ATUAL: ComunidadeLegacy = {
  ate: '30/09',
  total: 190,
  origens: [
    { label: 'Cadastros Legacy (site)', n: 157, pct: 83 },
    { label: 'Newsletter', n: 6, pct: 3 },
    { label: 'Outros / indireta', n: 23, pct: 12 },
    { label: 'Lista de espera Odontoclub', n: 2, pct: 1 },
    { label: 'Iscas (materiais)', n: 2, pct: 1 },
  ],
  quadrantes: [
    { tier: 'ok',  pct: 42, label: 'Dentista com clínica',    aprox: '~80 pessoas · ICP alto' },
    { tier: 'mid', pct: 45, label: 'Dentista sem clínica',    aprox: '~85 · quer abrir/comprar franquia' },
    { tier: 'low', pct: 13, label: 'Não-dentista com clínica', aprox: '~25 · investidor com dentista sócio' },
  ],
  sampleN: 190,
  duplicados: { leads: 12, pico: '1 pessoa se cadastrou 5x' },
}

// Fechamento de novembro confirmado por Gabriel em 07/12/2026: 162 membros.
// Substitui a informação preliminar de 243 em 30/11. O perfil continua sendo
// a amostra de outubro; não inferir composição ou evolução diária dos membros.
export const COMUNIDADE_LEGACY_NOVEMBRO: ComunidadeLegacy = {
  ...COMUNIDADE_LEGACY_OUTUBRO,
  ate: '30/11',
  total: 162,
}

// Posição informada em 14/12 para a S&OP semanal, sem estimar adesões diárias.
const COMUNIDADE_LEGACY_DEZEMBRO: ComunidadeLegacy = {
  ate: '14/12',
  total: 266,
  origens: [],
  quadrantes: [],
  sampleN: 0,
}

export function comunidadeLegacyDoMes(monthKey: string): ComunidadeLegacy {
  if (monthKey >= '2026-12') return COMUNIDADE_LEGACY_DEZEMBRO
  if (monthKey === '2026-11') return COMUNIDADE_LEGACY_NOVEMBRO
  if (monthKey === '2026-10') return COMUNIDADE_LEGACY_OUTUBRO
  return COMUNIDADE_LEGACY_ATUAL
}

// Relatório cumulativo de inscrições da série Odonto Legacy no Zoom, extraído em 12/11.
// Contagens pela primeira inscrição aprovada na série. Equipe e cancelamentos
// excluídos antes da agregação; a folha recebe somente totais sem identificadores.
export const SERIE_LIVES_LEGACY = {
  nome: 'Odonto Legacy',
  inicio: '2026-10-01',
  atualizadoAte: '2026-11-12',
  inscricoes: [
    { dia: '2026-10-29', pessoas: 8 },
    { dia: '2026-11-05', pessoas: 3 },
    { dia: '2026-11-12', pessoas: 7 },
  ],
}

/**
 * Snapshot manual do funil de negociações da Odonto Legacy (Consultoria).
 * Junior atualiza semanalmente — número de deals em cada etapa direto do RD,
 * fora do que o dashboard consegue derivar (a leitura automática pega tudo,
 * mas separa "safra Ago em cadência não-respondendo" precisa de contexto de
 * negócio).
 */
export interface FunilLegacyEtapa {
  label: string
  deals: number
  /** Só se houver — ex.: "14 perdidos" dos 18 Contato efetivo. */
  nota?: string
}

export interface FunilLegacy {
  /** Data do snapshot (DD/MM). */
  ate: string
  etapas: FunilLegacyEtapa[]
  /** Rodapé opcional pra contexto sobre a linha "em cadência" etc. */
  rodape?: string
}

export const FUNIL_ODONTO_LEGACY_ATUAL: FunilLegacy = {
  ate: '30/09',
  etapas: [
    { label: 'Tentando contato',  deals: 104 },
    { label: 'Contato efetivo',   deals: 14 },
    { label: 'Reunião Agendada',  deals: 6 },
    { label: 'Diagnóstico',       deals: 3 },
    { label: 'Negociação SAL',    deals: 2 },
  ],
  rodape: 'Snapshot set/26 fechado · 129 em andamento · 286 perdidos no mês',
}
