import type { ConsumoMarcas } from './consumoWhatsapp'

export type TipoCampanha = 'disparo' | 'rotina' | 'teste' | 'pendente'
export type CampanhaWhatsapp = {
  conta: string; id: string; nome: string; marca: string | null; evento: string | null
  tipo: TipoCampanha; status: string; disparadoEm: string | null; observadoEm: string
  enviados: number | null; entregues: number | null; lidos: number | null; cliques: number | null
  custo: number | null; origemCusto: string | null; modelo: string | null
}
type DiaModelo = { dia: string; enviados: number | null; entregues: number | null; cliques: number | null
  links?: number | null; respostas?: number | null }
export type ModeloPendente = {
  conta: string; id: string; nome: string; marca: string; inicio: string; fim: string
  enviados: number | null; entregues: number | null; motivo: string
  cliques?: number | null; dias?: DiaModelo[]
}
export type FotografiaCampanhas = {
  versao: 3; fonteMetricas: 'ouro'; gerado: string; inicio: string; fim: string; catalogoCompleto: boolean
  campanhas: CampanhaWhatsapp[]; pendencias: ModeloPendente[]
}
export const camposCampanha = ['enviados', 'entregues', 'lidos', 'cliques', 'custo'] as const
export type MetricaCampanha = typeof camposCampanha[number]
const instante = (s: unknown): s is string => typeof s === 'string' && /(?:Z|[+-]\d{2}:\d{2})$/.test(s) && Number.isFinite(Date.parse(s))
const data = (s: unknown): s is string => typeof s === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(s) && Number.isFinite(Date.parse(s)) && new Date(s).toISOString().slice(0, 10) === s
const objeto = (v: unknown): v is Record<string, unknown> => typeof v === 'object' && v !== null && !Array.isArray(v)
const texto = (v: unknown): v is string => typeof v === 'string' && !!v.trim()
const opcional = (v: unknown) => v === null || texto(v)
const quantidade = (v: unknown) => v === null || (typeof v === 'number' && Number.isSafeInteger(v) && v >= 0)

/** Uma linha por conta/ID. Releituras cumulativas substituem a fotografia, nunca somam. */
export function validarCampanhas(raw: unknown): FotografiaCampanhas {
  if (!objeto(raw) || raw.versao !== 3 || raw.fonteMetricas !== 'ouro' || !instante(raw.gerado) || !data(raw.inicio) || !data(raw.fim)
    || raw.inicio > raw.fim || typeof raw.catalogoCompleto !== 'boolean' || !Array.isArray(raw.campanhas)
    || !Array.isArray(raw.pendencias)) throw new Error('Fotografia de campanhas inválida.')
  const porId = new Map<string, CampanhaWhatsapp>()
  for (const item of raw.campanhas) {
    if (!objeto(item) || !['conta','id','nome','status'].every(k => texto(item[k]))
      || !['marca','evento','origemCusto','modelo'].every(k => opcional(item[k]))
      || !['disparo','rotina','teste','pendente'].includes(String(item.tipo))
      || !instante(item.observadoEm) || (item.disparadoEm !== null && !instante(item.disparadoEm))
      || !['enviados','entregues','lidos','cliques'].every(k => quantidade(item[k]))
      || !(item.custo === null || (typeof item.custo === 'number' && Number.isFinite(item.custo) && item.custo >= 0))
      || (item.custo !== null && !texto(item.origemCusto))) throw new Error('Campanha sem identidade ou medição válida.')
    const row = item as unknown as CampanhaWhatsapp, chave = JSON.stringify([row.conta, row.id]), anterior = porId.get(chave)
    if (anterior && Date.parse(anterior.observadoEm) === Date.parse(row.observadoEm)
      && Object.keys(row).some(k => row[k as keyof CampanhaWhatsapp] !== anterior[k as keyof CampanhaWhatsapp])) {
      throw new Error('Medições conflitantes para a mesma campanha.')
    }
    if (!anterior || Date.parse(row.observadoEm) > Date.parse(anterior.observadoEm)) porId.set(chave, row)
  }
  const modelos = new Set<string>()
  for (const row of raw.pendencias) {
    if (!objeto(row) || !['conta','id','nome','marca','motivo'].every(k => texto(row[k]))
      || !data(row.inicio) || !data(row.fim) || row.inicio > row.fim
      || row.inicio < raw.inicio || row.fim > raw.fim || !quantidade(row.enviados) || !quantidade(row.entregues)
      || (row.cliques !== undefined && !quantidade(row.cliques))) throw new Error('Pendência inválida.')
    const chave = JSON.stringify([row.conta, row.id])
    if (modelos.has(chave)) throw new Error('Modelo repetido na mesma conta.')
    modelos.add(chave)
    if (row.dias !== undefined) {
      if (!Array.isArray(row.dias) || !row.dias.length) throw new Error('Modelo sem dias.')
      let anterior = ''
      for (const d of row.dias) {
        if (!objeto(d) || !data(d.dia) || d.dia <= anterior || d.dia < row.inicio || d.dia > row.fim
          || !quantidade(d.enviados) || !quantidade(d.entregues) || !quantidade(d.cliques)) {
          throw new Error('Medição diária do modelo inválida.')
        }
        if (d.links !== undefined || d.respostas !== undefined) {
          if (!quantidade(d.links) || !quantidade(d.respostas)
            || (d.cliques === null ? d.links !== null || d.respostas !== null
              : typeof d.links !== 'number' || typeof d.respostas !== 'number' || d.links + d.respostas !== d.cliques)) {
            throw new Error('Cliques por tipo inconsistentes.')
          }
        }
        anterior = d.dia
      }
    }
  }
  return { ...raw, campanhas: [...porId.values()] } as FotografiaCampanhas
}

/** Datas UTC dos modelos. Nunca atribuir estes valores aos cartões de campanhas. */
export function recortarModelos(rows: ModeloPendente[], inicio: string, fim: string, marca = '') {
  return rows.flatMap(r => {
    if ((marca && r.marca !== marca) || r.inicio > fim || r.fim < inicio) return []
    // Fotografias antigas só permitem exibir valores de uma janela inteira.
    const dias = r.dias?.filter(d => d.dia >= inicio && d.dia <= fim)
    if (dias?.length === 0) return []
    const inteiro = r.inicio >= inicio && r.fim <= fim
    const total = (k: 'enviados' | 'entregues') => {
      if (!dias) return inteiro ? r[k] : null
      return dias.some(d => d[k] === null) ? null : dias.reduce((s,d) => s + d[k]!, 0)
    }
    const medidos = dias?.filter(d => d.cliques !== null) ?? []
    const observados = medidos.length ? medidos.reduce((s,d) => s + d.cliques!, 0) : null
    const porTipo = (k: 'links' | 'respostas') => medidos.length && medidos.every(d => d[k] != null)
      ? medidos.reduce((s,d) => s + d[k]!, 0) : null
    return [{ ...r, dias, inicio: dias?.[0].dia ?? r.inicio, fim: dias?.[dias.length - 1].dia ?? r.fim,
      links: porTipo('links'), respostas: porTipo('respostas'),
      enviados: total('enviados'), entregues: total('entregues'),
      cliques: dias ? observados : inteiro ? r.cliques ?? null : null,
      parcial: dias && medidos.length > 0 && medidos.length < dias.length
        ? `Parcial · ${medidos.length} de ${dias.length} dias com atividade` : null }]
  })
}

export function resumirCliques(modelos: ReturnType<typeof recortarModelos>) {
  const dias = modelos.flatMap(r => r.dias ?? [])
  const medidos = dias.filter(d => d.links != null && d.respostas != null)
  return {
    links: medidos.length ? medidos.reduce((s,d) => s + d.links!, 0) : null,
    respostas: medidos.length ? medidos.reduce((s,d) => s + d.respostas!, 0) : null,
    medidos: medidos.length, total: dias.length,
    ultimo: dias.reduce((max,d) => d.dia > max ? d.dia : max, ''),
  }
}

export function diaCampanha(row: CampanhaWhatsapp) {
  if (!row.disparadoEm) return null
  const partes = new Intl.DateTimeFormat('en-CA', { timeZone: 'America/Sao_Paulo', year: 'numeric', month: '2-digit', day: '2-digit' }).formatToParts(new Date(row.disparadoEm))
  const parte = (tipo: string) => partes.find(p => p.type === tipo)!.value
  return `${parte('year')}-${parte('month')}-${parte('day')}`
}

export function recortarCampanhas(dados: FotografiaCampanhas, inicio: string, fim: string, marca = '', evento = '') {
  if (!data(inicio) || !data(fim) || inicio > fim || inicio < dados.inicio || fim > dados.fim) throw new Error('Período inválido.')
  const rows = dados.campanhas.filter(r => (!marca || (r.marca ?? 'Marca pendente') === marca) && (!evento || r.evento === evento))
  const periodo = rows.filter(r => { const d = diaCampanha(r); return d !== null && d >= inicio && d <= fim })
  return {
    campanhas: periodo.filter(r => r.tipo === 'disparo' || r.tipo === 'teste'),
    disparos: periodo.filter(r => r.tipo === 'disparo'), rotina: periodo.filter(r => r.tipo === 'rotina'), testes: periodo.filter(r => r.tipo === 'teste'),
    pendentes: periodo.filter(r => r.tipo === 'pendente'), semData: rows.filter(r => !r.disparadoEm),
  }
}

export function medirCampanhas(rows: CampanhaWhatsapp[], campo: MetricaCampanha, catalogoCompleto: boolean) {
  const conhecidos = rows.filter(r => r[campo] !== null)
  const centavos = campo === 'custo' ? 100 : 1
  return {
    valor: conhecidos.length ? conhecidos.reduce((n, r) => n + Math.round(r[campo]! * centavos), 0) / centavos : rows.length || !catalogoCompleto ? null : 0,
    medidos: conhecidos.length, total: rows.length, parcial: !catalogoCompleto || conhecidos.length < rows.length,
  }
}

/** Contadores da campanha atribuídos à data do disparo, não ao dia de cada abertura/clique. */
export function graficosCampanhas(rows: CampanhaWhatsapp[], inicio: string, fim: string, completo: boolean): ConsumoMarcas {
  const dias: string[] = []
  for (let t = Date.parse(inicio); t <= Date.parse(fim); t += 86400000) dias.push(new Date(t).toISOString().slice(0, 10))
  const marcas = [...new Set(rows.map(r => r.marca ?? 'Marca pendente'))].sort()
  return { dias, series: marcas.map(marca => {
    const grupo = rows.filter(r => (r.marca ?? 'Marca pendente') === marca)
    const total = (campo: MetricaCampanha) => medirCampanhas(grupo, campo, completo).valor
    return { marca, ultima: Math.max(...grupo.map(r => Date.parse(r.observadoEm))), custo: total('custo'), enviados: total('enviados'), entregues: total('entregues'),
      pontos: dias.map(dia => {
        const doDia = grupo.filter(r => diaCampanha(r) === dia)
        return { custo: medirCampanhas(doDia,'custo',completo).valor, enviados: medirCampanhas(doDia,'enviados',completo).valor, entregues: medirCampanhas(doDia,'entregues',completo).valor }
      }),
    }
  }) }
}
