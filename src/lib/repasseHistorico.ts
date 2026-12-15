/**
 * Histórico da aba Repasse: o que mudou numa unidade (empresa do RD) e a linha do
 * tempo de um negócio do funil Repasse. Linhas de vw_repasse_historico_unidade e
 * vw_repasse_historico_negocio (lidas pela Edge Function ler-repasse-unidades).
 * Aqui só vira texto: nenhum valor é escondido, campo ou tipo desconhecido aparece cru.
 */

export interface HistoricoUnidadeLinha {
  id: string
  id_empresa: string
  em: string
  /** última leitura que ainda via o valor antigo: a mudança foi entre `desde` e `em` */
  desde: string | null
  campo: string
  valor_anterior: string | null
  valor_novo: string | null
  id_deal: string | null
}

export interface HistoricoNegocioLinha {
  id: string
  id_deal: string
  em: string
  tipo: string
  etapa: string | null
  etapa_anterior: string | null
  funil: string | null
  responsavel: string | null
  valor_anterior: string | null
  valor_novo: string | null
  motivo_perda: string | null
  anotacao_perda: string | null
}

export interface Descricao { titulo: string; detalhe: string | null }

const CAMPOS: Record<string, { rotulo: string; tipo?: 'reais' | 'data' | 'sim_nao' }> = {
  nome: { rotulo: 'Nome da empresa' },
  prefixo: { rotulo: 'Prefixo (marca)' },
  unidade: { rotulo: 'Unidade' },
  uf: { rotulo: 'UF' },
  eh_teste: { rotulo: 'Empresa de teste', tipo: 'sim_nao' },
  status: { rotulo: 'Status' },
  data_entrada: { rotulo: 'Data de entrada', tipo: 'data' },
  data_inauguracao: { rotulo: 'Data de inauguração', tipo: 'data' },
  tipologia: { rotulo: 'Tipologia' },
  valuation: { rotulo: 'Valuation', tipo: 'reais' },
  capex: { rotulo: 'CAPEX', tipo: 'reais' },
  passivo: { rotulo: 'Passivo', tipo: 'reais' },
  recebiveis: { rotulo: 'Recebíveis', tipo: 'reais' },
  custo_fixo: { rotulo: 'Custo fixo', tipo: 'reais' },
  custo_variavel: { rotulo: 'Custo variável', tipo: 'reais' },
  lucro_mensal: { rotulo: 'Lucro/prejuízo mensal', tipo: 'reais' },
  pct_repasse: { rotulo: '% em repasse' },
  trafego_pago: { rotulo: 'Tráfego pago' },
  nome_pasta: { rotulo: 'Nome da pasta' },
  link_sistema: { rotulo: 'Link do sistema' },
  responsavel: { rotulo: 'Responsável' },
}

function reais(v: string): string {
  const n = Number(v)
  if (!Number.isFinite(n)) return v
  return `${n < 0 ? '-' : ''}R$ ${Math.abs(n).toLocaleString('pt-BR', { maximumFractionDigits: 0 })}`
}

function data(v: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})/.exec(v)
  return m ? `${m[3]}/${m[2]}/${m[1]}` : v
}

function valor(v: string | null, tipo: 'reais' | 'data' | 'sim_nao' | undefined, vazio = 'vazio'): string {
  if (v === null || v === '') return vazio
  if (tipo === 'reais') return reais(v)
  if (tipo === 'data') return data(v)
  if (tipo === 'sim_nao') return v === 'true' ? 'sim' : 'não'
  return v
}

const seta = (de: string, para: string) => `${de} → ${para}`

export function descreverMudancaUnidade(l: HistoricoUnidadeLinha): Descricao {
  if (l.campo === 'inicio') {
    return { titulo: 'Início do histórico no dashboard', detalhe: `Status: ${l.valor_novo ?? 'Sem status'}` }
  }
  if (l.campo === 'empresa') {
    if (l.valor_novo === 'criada') return { titulo: 'Empresa criada no RD', detalhe: null }
    if (l.valor_novo === 'voltou') return { titulo: 'Empresa voltou a aparecer no RD', detalhe: null }
    return { titulo: 'Empresa saiu do RD (ou deixou de começar com "Repasse")', detalhe: null }
  }
  if (l.campo === 'negocio_entrou') return { titulo: 'Interessado ligado', detalhe: l.valor_novo ?? 'negócio sem nome' }
  if (l.campo === 'negocio_saiu') return { titulo: 'Interessado desligado', detalhe: l.valor_anterior ?? 'negócio sem nome' }
  const def = CAMPOS[l.campo]
  if (l.campo === 'status') {
    return { titulo: 'Status', detalhe: seta(valor(l.valor_anterior, undefined, 'Sem status'), valor(l.valor_novo, undefined, 'Sem status')) }
  }
  return {
    titulo: def?.rotulo ?? l.campo,
    detalhe: seta(valor(l.valor_anterior, def?.tipo), valor(l.valor_novo, def?.tipo)),
  }
}

export function descreverEventoNegocio(l: HistoricoNegocioLinha): Descricao {
  const v = (x: string | null) => valor(x, undefined)
  switch (l.tipo) {
    case 'mudanca_etapa': {
      const etapa = l.etapa ?? 'Etapa sem nome'
      const titulo = l.funil && l.funil !== 'Repasse' ? `${etapa} (funil ${l.funil})` : etapa
      return { titulo, detalhe: l.etapa_anterior ? `veio de ${l.etapa_anterior}` : null }
    }
    case 'perda':
      return { titulo: 'Perdido', detalhe: [l.motivo_perda, l.etapa ? `na etapa ${l.etapa}` : null].filter(Boolean).join(' · ') || null }
    case 'ganho': return { titulo: 'Ganho', detalhe: l.etapa ? `na etapa ${l.etapa}` : null }
    case 'deal_retomado': return { titulo: 'Retomado', detalhe: l.etapa ? `na etapa ${l.etapa}` : null }
    case 'deal_deletado': return { titulo: 'Negócio excluído no RD', detalhe: null }
    case 'troca_responsavel': return { titulo: 'Troca de responsável', detalhe: seta(v(l.valor_anterior), v(l.valor_novo)) }
    case 'mudanca_funil': return { titulo: 'Troca de funil', detalhe: seta(v(l.valor_anterior), v(l.valor_novo)) }
    case 'mudanca_marca': return { titulo: 'Marca', detalhe: seta(v(l.valor_anterior), v(l.valor_novo)) }
    case 'mudanca_fonte_macro': return { titulo: 'Fonte Macro', detalhe: seta(v(l.valor_anterior), v(l.valor_novo)) }
    case 'mudanca_origem_agendamento': return { titulo: 'Origem do agendamento', detalhe: seta(v(l.valor_anterior), v(l.valor_novo)) }
    case 'unidade_novo': return { titulo: 'Ligado à unidade', detalhe: l.valor_novo ?? 'sem unidade' }
    case 'unidade_trocou_empresa': return { titulo: 'Troca de unidade', detalhe: seta(l.valor_anterior ?? 'sem unidade', l.valor_novo ?? 'sem unidade') }
    case 'unidade_removido': return { titulo: 'Saiu do funil Repasse', detalhe: null }
    case 'unidade_voltou': return { titulo: 'Voltou ao funil Repasse', detalhe: l.valor_novo ? `unidade ${l.valor_novo}` : null }
    default: return { titulo: l.tipo, detalhe: seta(v(l.valor_anterior), v(l.valor_novo)) }
  }
}
