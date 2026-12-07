// supabase/functions/distribuir-lead/agendaDireta.ts
// Agenda direta (página da VSL do Odonto Legacy): o que acontece no negócio depois que a
// distribuição decidiu criar, mover ou anotar (spec 2026-12-07, seção 4.3).
//
//   criar/mover: PUT para a Reunião Agendada SQL do SDR com Origem, Canal e os obrigatórios vazios
//                → GET confere a etapa → PUT com os dados da R1 → anotação (+ reconversão no criar) → tarefas de confirmação
//   anotar:      PUT só com Data/Status da R1 → anotação → 1 ligação para conferir
//
// Se o PUT da etapa falhar, para ali (o negócio fica onde está, sem anotação nem tarefas) e devolve
// `etapaErro`: o Reprocessar refaz como "mover" (distribuicao_reabrir). O resto é melhor esforço:
// cada falha vira uma linha em `erros`, sem desfazer o que já foi feito.
import { dataHoraCurta, lerDataDaR1, notaDoAgendamento, tarefasDeConfirmacao, type TarefaAgendada } from './agendamento.ts'
import { montarNotaReconversao } from './contato.ts'
import { atualizarDealNoRd, camposDaEtapa, camposDaR1, criarNotaNoRd, criarTarefaEm, lerDealNoRd, type AgendamentoPronto, type DealLido, type DealPronto } from './rd.ts'

export type ResultadoAgenda = { etapaErro: string | null; erros: string[]; avisos: string[] }

/**
 * A decisão de mover/anotar vem do espelho, que atrasa minutos: confere no RD, na hora, antes de mexer.
 * Apagado (404) ou fechado → cria outro (o lead não tem negócio aberto); mover de negócio que já está na
 * etapa de destino ou que saiu do funil esperado (ex.: o SDR passou para o Closer) → só anota.
 * null = não deu para ler (fica em erro e o Reprocessar tenta de novo).
 */
export function revisarAcao(
  ag: AgendamentoPronto, lido: { ok: boolean; status: number; deal?: DealLido },
): 'criar' | 'mover' | 'anotar' | null {
  if (!lido.ok || !lido.deal) return lido.status === 404 ? 'criar' : null
  if (lido.deal.fechado) return 'criar'
  if (ag.acao !== 'mover') return 'anotar'
  if (lido.deal.idEtapa === ag.id_etapa_destino) return 'anotar'
  if (ag.funil_esperado && lido.deal.idFunil && lido.deal.idFunil !== ag.funil_esperado) return 'anotar'
  return 'mover'
}

export async function aplicarAgendamento(
  token: string, deal: DealPronto, idDeal: string, userId: string, atuais: Record<string, string | null>,
  opts: { fetchImpl?: typeof fetch; agora?: Date } = {},
): Promise<ResultadoAgenda> {
  const ag = deal.agendamento!
  const f = opts.fetchImpl ?? fetch
  const agora = opts.agora ?? new Date()
  const reuniao = lerDataDaR1(ag.reuniao)
  const res: ResultadoAgenda = { etapaErro: null, erros: [], avisos: reuniao ? [] : ['agendamento sem data da R1'] }
  const anotar = ag.acao === 'anotar'

  if (!anotar) {
    const e = await atualizarDealNoRd(token, idDeal, { deal_stage_id: ag.id_etapa_destino, deal_custom_fields: camposDaEtapa(ag, atuais) }, f)
    if (e) { res.etapaErro = `etapa: ${e}`; return res }
    // O RD responde 200 a PUT que não move (ex.: etapa no lugar errado do corpo): confere lendo o negócio.
    const lido = await lerDealNoRd(token, idDeal, f)
    if (!lido.ok || lido.deal?.idEtapa !== ag.id_etapa_destino) {
      res.etapaErro = `etapa: ${lido.ok ? `o RD aceitou, mas o negócio está na etapa ${lido.deal?.idEtapa ?? '(vazia)'}` : (lido.erro ?? 'não consegui conferir')}`
      return res
    }
  }
  const eR1 = await atualizarDealNoRd(token, idDeal, { deal_custom_fields: camposDaR1(ag, reuniao, anotar) }, f)
  if (eR1) res.erros.push(`dados da R1: ${eR1}`)

  const nota = notaDoAgendamento({ reuniao, closer: ag.closer, link: ag.link, reservaId: ag.reserva_id })
  const notas = [anotar ? `O lead agendou de novo pela página. ${nota}` : nota]
  if (ag.acao === 'criar') {
    const reconv = montarNotaReconversao(deal.reconversao, deal.nome_sdr)
    if (reconv) notas.push(reconv)
  }
  for (const n of notas) { const e = await criarNotaNoRd(token, idDeal, userId, n, f); if (e) res.erros.push(e) }

  let tarefas: TarefaAgendada[] = tarefasDeConfirmacao(agora, reuniao)
  if (anotar) {
    tarefas = [{
      ...tarefas[0],
      assunto: `Lead agendou de novo pela página${reuniao ? ` para ${dataHoraCurta(reuniao)}` : ''}: conferir com ele`,
    }]
  }
  for (const t of tarefas) { const e = await criarTarefaEm(token, idDeal, userId, t, f); if (e) res.erros.push(e) }
  return res
}
