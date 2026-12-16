import type { ConsumoMarcas } from './consumoWhatsapp'

export type CampanhaRD = {
  id: string
  nome: string
  marca: string
  tipo: 'Teste' | 'Disparo' | 'A confirmar'
  dia: string
  grupo: string
  total: number
  enviados: number
  entregues: number
  lidos: number
  falhas: number
  cliques: number
  comClique: number
  revisar: number
  outros: number
}
export type ResumoRD = {
  podeExportar?: boolean
  versao: 4
  fonte: 'rd-v4'
  gerado: string
  campanhas: CampanhaRD[]
  pendentes: string[]
}
export type ContatoRD = {
  id: string
  nome: string
  telefone: string
  email: string
  cliques: number
  status: string
  revisar: boolean
  motivo?: string
  cadastroConfirmado: boolean
}

export function validarRD(r: ResumoRD) {
  if (
    r.versao !== 4 ||
    r.fonte !== 'rd-v4' ||
    !Number.isFinite(Date.parse(r.gerado)) ||
    !Array.isArray(r.pendentes) ||
    !Array.isArray(r.campanhas) ||
    new Set(r.campanhas.map((x) => x.id)).size !== r.campanhas.length
  )
    throw Error('Inventário inválido')
  for (const x of r.campanhas) {
    if (
      !/^[0-9a-f]{24}$/.test(x.id) ||
      !/^\d{4}-\d{2}-\d{2}$/.test(x.dia) ||
      !['Teste', 'Disparo', 'A confirmar'].includes(x.tipo) ||
      !x.nome ||
      !x.marca ||
      !x.grupo ||
      [x.total, x.enviados, x.entregues, x.lidos, x.cliques, x.falhas, x.comClique, x.revisar, x.outros].some(
        (n) => !Number.isSafeInteger(n) || n < 0,
      ) ||
      x.enviados + x.falhas > x.total ||
      x.entregues > x.enviados ||
      x.lidos > x.entregues ||
      x.revisar > x.comClique ||
      x.comClique > x.cliques ||
      x.comClique - x.revisar > x.entregues
    )
      throw Error('Relatório inválido')
  }
  return r
}

export const taxaRD = (n: number, d: number) =>
  d ? (n / d).toLocaleString('pt-BR', { style: 'percent', maximumFractionDigits: 1 }) : '—'

export function medirRD(rows: CampanhaRD[]) {
  const soma = (
    k: keyof Pick<
      CampanhaRD,
      'total' | 'enviados' | 'entregues' | 'lidos' | 'falhas' | 'cliques' | 'comClique' | 'revisar' | 'outros'
    >,
  ) => rows.reduce((n, x) => n + x[k], 0)
  const total = soma('total'),
    enviados = soma('enviados'),
    entregues = soma('entregues'),
    lidos = soma('lidos')
  const revisar = soma('revisar'),
    comClique = soma('comClique')
  return {
    total,
    enviados,
    entregues,
    lidos,
    cliques: soma('cliques'),
    falhas: soma('falhas'),
    outros: soma('outros'),
    custo: (enviados * 45) / 100,
    revisar,
    comClique,
    envio: taxaRD(enviados, total),
    entrega: taxaRD(entregues, enviados),
    leitura: taxaRD(lidos, entregues),
    ctr: taxaRD(comClique - revisar, entregues),
  }
}

export function graficoRD(rows: CampanhaRD[], inicio: string, fim: string): ConsumoMarcas {
  const dias: string[] = []
  for (let t = Date.parse(inicio); t <= Date.parse(fim) && dias.length < 370; t += 86400000)
    dias.push(new Date(t).toISOString().slice(0, 10))
  const series = [...new Set(rows.map((x) => x.marca))].sort().map((marca) => {
    const porMarca = rows.filter((x) => x.marca === marca)
    const pontos = dias.map((dia) => {
      const noDia = porMarca.filter((x) => x.dia === dia)
      return noDia.length ? medirRD(noDia) : { enviados: null, entregues: null, custo: null }
    })
    return { marca, ultima: 0, ...medirRD(porMarca), pontos }
  })
  return { dias, series }
}

export function validarContatosRD(rows: ContatoRD[], campanhas: CampanhaRD[]) {
  const saldo = new Map(campanhas.map((x) => [x.id, { registros: x.comClique, cliques: x.cliques }]))
  if (!Array.isArray(rows) || campanhas.some((x) => x.tipo !== 'Disparo') || saldo.size !== campanhas.length)
    throw Error('Seleção inválida')
  for (const c of rows) {
    const esperado = saldo.get(c.id)
    if (
      !esperado ||
      !Number.isSafeInteger(c.cliques) ||
      c.cliques < 1 ||
      [c.nome, c.telefone, c.email, c.status].some((v) => typeof v !== 'string') ||
      typeof c.revisar !== 'boolean' ||
      typeof c.cadastroConfirmado !== 'boolean' ||
      (!c.cadastroConfirmado && c.email) ||
      (!c.revisar && (!['read', 'delivered'].includes(c.status) || !/^\d{8,15}$/.test(c.telefone)))
    )
      throw Error('Contato inconsistente')
    esperado.registros--
    esperado.cliques -= c.cliques
  }
  if ([...saldo.values()].some((x) => x.cliques !== 0 || x.registros !== 0)) throw Error('Cliques divergentes')
  return rows
}

export function publicoRD(rows: ContatoRD[], campanhas: CampanhaRD[]) {
  const oficiais = new Map(campanhas.filter((x) => x.tipo === 'Disparo').map((x) => [x.id, x]))
  const unicos = new Map<
    string,
    {
      nome: string
      telefone: string
      email: string
      cliques: number
      marcas: Set<string>
      campanhas: Set<string>
    }
  >()
  // O histórico pode registrar mais de um nome para o mesmo telefone.
  // Conserve a grafia da campanha mais recente no filtro.
  const ordem = new Map(campanhas.map((x, i) => [x.id, i]))
  const recentes = rows
    .slice()
    .sort(
      (a, b) =>
        (oficiais.get(b.id)?.dia ?? '').localeCompare(oficiais.get(a.id)?.dia ?? '') ||
        (ordem.get(a.id) ?? 0) - (ordem.get(b.id) ?? 0),
    )
  for (const c of recentes) {
    const origem = oficiais.get(c.id)
    if (
      !origem ||
      c.revisar ||
      !['read', 'delivered'].includes(c.status) ||
      !/^\d{8,15}$/.test(c.telefone) ||
      !(c.cliques > 0)
    )
      continue
    const contato = unicos.get(c.telefone) ?? {
      nome: c.nome,
      telefone: c.telefone,
      email: '',
      cliques: 0,
      marcas: new Set<string>(),
      campanhas: new Set<string>(),
    }
    contato.cliques += c.cliques
    contato.marcas.add(origem.marca)
    contato.campanhas.add(origem.nome)
    contato.nome ||= c.nome
    if (c.cadastroConfirmado) contato.email ||= c.email
    unicos.set(c.telefone, contato)
  }
  return [...unicos.values()].map((c) => ({
    ...c,
    marcas: [...c.marcas].join(' | '),
    campanhas: [...c.campanhas].join(' | '),
  }))
}

export function planilhaRD(rows: ReturnType<typeof publicoRD>) {
  const celula = (s: string) =>
    '"' + (/^[=+\-@]/.test(s.trimStart()) ? "'" : '') + s.replace(/"/g, '""').replace(/[\r\n]/g, ' ') + '"'
  return (
    '\ufeff' +
    [
      ['Nome', 'E-mail', 'Telefone', 'Marcas', 'Campanhas', 'Cliques'],
      ...rows.map((c) => [c.nome, c.email, c.telefone, c.marcas, c.campanhas, String(c.cliques)]),
    ]
      .map((row) => row.map(celula).join(';'))
      .join('\r\n')
  )
}
