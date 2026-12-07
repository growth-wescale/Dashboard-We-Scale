// Campos personalizados do RD CRM a partir de uma tabela-plano (07/12/2026).
// Puro: usado pela Edge Function preencher-campos-rd e pelo teste no vitest.

export type CamposPlano = Record<string, string>

/** Corpo do PUT /deals/:id só com os campos personalizados (nunca etapa, status ou dono). */
export function corpoDosCampos(campos: CamposPlano): { deal: { deal_custom_fields: { custom_field_id: string; value: string }[] } } {
  return {
    deal: {
      deal_custom_fields: Object.entries(campos).map(([custom_field_id, value]) => ({ custom_field_id, value })),
    },
  }
}

// deno-lint-ignore no-explicit-any
function idDoCampo(cf: any): string | undefined {
  return cf?.custom_field?._id ?? cf?.custom_field?.id ?? cf?.custom_field_id
}

/** O GET /deals/:id traz todos os campos do plano com o valor do plano. */
export function camposConferem(dealGet: unknown, campos: CamposPlano): boolean {
  // deno-lint-ignore no-explicit-any
  const lista = (dealGet as any)?.deal_custom_fields
  if (!Array.isArray(lista)) return false
  const lidos = new Map<string, unknown>()
  for (const cf of lista) {
    const id = idDoCampo(cf)
    if (id) lidos.set(id, cf?.value)
  }
  return Object.entries(campos).every(([id, valor]) => lidos.get(id) === valor)
}
