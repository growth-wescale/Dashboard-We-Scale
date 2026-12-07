/**
 * Linha da view `vw_funil_vendas`.
 *
 * A view tem UMA LINHA POR CICLO DE VIDA do negócio: a chave é composta
 * (`id_lead` + `ciclo`). Um deal perdido e depois reciclado aparece uma vez
 * por ciclo, cada um com suas próprias datas de etapa, SDR e Closer.
 * Por isso identidade de linha usa `dealKey()`, nunca `id_lead` sozinho.
 */
export type OrigemComercial = 'Inbound' | 'Prospecção Ativa'

export const ORIGENS: readonly OrigemComercial[] = ['Inbound', 'Prospecção Ativa']

/**
 * Tipo da R1 do negócio, do campo "Tipo de R1" do RD CRM (obrigatório na
 * Reunião Agendada SQL do Closer desde nov/2026). 'LIVE' = R1 em grupo
 * (começou na Eletrovias em nov/2026); todo o resto — campo vazio, outras
 * marcas, meses anteriores — é 'Individual'. A regra mora em `vw_funil_vendas`.
 */
export type TipoR1 = 'Individual' | 'LIVE'
/** Filtro da barra: 'todos' = sem restrição. */
export type TipoR1Filtro = 'todos' | TipoR1
export const TIPOS_R1_FILTRO: readonly TipoR1Filtro[] = ['todos', 'Individual', 'LIVE']

export interface FunnelRow {
  id_lead: string
  /** 1 = original, 2+ = reciclagens. */
  ciclo: number
  eh_reciclagem: boolean
  /** true no ciclo mais recente — é o estado presente no CRM. */
  eh_ciclo_atual: boolean

  marca: string | null
  nome_funil: string | null
  /**
   * Motor comercial do negócio: 'Prospecção Ativa' se QUALQUER evento dele
   * aconteceu no funil de mesmo nome, 'Inbound' caso contrário.
   *
   * Não confundir com `fonte_macro`, que também tem um valor
   * "Prospecção Ativa": são dimensões ortogonais e não se alinham 100%
   * (há deals Inbound com fonte 'Prospecção Ativa' e vice-versa).
   */
  origem_comercial: OrigemComercial | null
  /** 'LIVE' ou 'Individual' — ver `TipoR1`. A view nunca devolve nulo. */
  tipo_r1?: TipoR1 | null
  /**
   * Resgate: negócio perdido e reaberto num dia (Brasília) diferente do dia da
   * perda — `ciclo > 1` sem a reabertura no mesmo dia. Regra na view; ler por
   * `ehResgate()` (`src/lib/resgate.ts`), nunca reimplementar.
   */
  eh_resgate?: boolean | null
  /** Perda que fechou o ciclo anterior (só em `ciclo > 1`). */
  data_perda_anterior?: string | null
  /**
   * Campo "Origem do Agendamento" do RD (cru; nulo = vazio, que conta como "SDR manual").
   * Quem agendou a R1: "SDR manual", "Autoagendamento (página)", "Bot WhatsApp"...
   */
  origem_agendamento?: string | null
  /**
   * Instante a partir do qual o SDR perde o crédito deste ciclo: o lead agendou
   * sozinho (autoagendamento, bot ou consultor IA) em 01/12/2026 ou depois.
   * Regra na view (`vw_ciclo_autoagendamento`); ler por `sdrCreditado()`
   * (`src/lib/creditoSdr.ts`), nunca comparar à mão.
   */
  sdr_sem_credito_desde?: string | null
  /**
   * Só em memória (`recortarCreditoSdr`), nunca vem da view: com filtro de SDR,
   * as datas de etapa depois do corte foram apagadas desta cópia da linha.
   */
  _cortadoParaSdr?: boolean
  /** Etapa crua do RD; precisa passar por resolveStage() antes de contar. */
  etapa_funil: string | null
  /**
   * Id da etapa CORRENTE do deal no RD (de `deal_snapshot.id_etapa`).
   * `etapa_funil` só carrega o nome, e "Reunião Agendada SQL" existe com o
   * mesmo nome no funil do SDR e no do Closer — o modo "Funil Atual" usa este
   * id para aplicar a mesma regra de funil obrigatório que os modos de evento.
   */
  id_etapa_atual?: string | null
  /** 'Encerrado (teste)' = Ganho no Funil de teste (marca em teste, 17/11/2026): a view tira o
   *  status de Ganho pra não contar como venda, perda nem em andamento. */
  status_atual: 'Em andamento' | 'Ganho' | 'Perdido' | 'Excluído' | 'Encerrado (teste)' | null
  /** Nome da negociação no RD — usado no popup de deals por etapa. */
  nome_negociacao: string | null

  nome_sdr: string | null
  nome_closer: string | null

  fonte_macro: string | null
  sub_fonte: string | null
  utm_source: string | null
  /** Campo "Sub-Fonte" do RD CRM (payload->>'Sub-Fonte'). Fallback quando não há utm_source. */
  sub_fonte_crm?: string | null
  utm_medium?: string | null
  utm_campaign?: string | null

  valor_contrato: number | null
  quantidade_unidades: number | null
  /**
   * Valor do Produto anexado ao deal no RD (taxa de franquia faturada/prevista).
   * Diferente de `valor_contrato`, vem preenchido em qualquer etapa/status — não
   * só em Ganho. `null` quando o deal ainda não tem produto cadastrado.
   */
  valor_produto: number | null
  motivo_perda: string | null

  data_criacao_negociacao?: string | null
  /** Criação real do deal — não reseta em reciclagem. */
  data_criacao_original?: string | null

  data_novo_mql: string | null
  data_tentando_contato: string | null
  data_contato_efetivo: string | null
  data_interesse_reuniao: string | null
  data_conexao: string | null
  data_agendamento_reuniao_sql: string | null
  data_reuniao_realizada: string | null
  data_no_show: string | null
  data_sal: string | null
  data_oportunidade: string | null
  data_comite: string | null
  data_pre_contrato: string | null
  data_venda: string | null
  data_perdido: string | null
}
