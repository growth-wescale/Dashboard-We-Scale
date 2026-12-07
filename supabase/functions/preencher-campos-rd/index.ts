import { createClient } from "jsr:@supabase/supabase-js@2";
import { camposConferem, corpoDosCampos, type CamposPlano } from "./campos.ts";

// Preenche campos personalizados no RD CRM a partir de uma tabela-plano (07/12/2026).
//  POST ?tabela=<plano>&max=40 -> para cada negócio pendente (aplicado_em nulo e não so_no_banco),
//  PUT /deals/:id só com `campos` ({ "<custom_field_id>": "<valor>" }) e GET para conferir.
//  Plano: id, campos, so_no_banco, motivo_antes, motivo_depois, aplicado_em, http, resultado.
//  Só aceita tabelas de TABELAS. Nunca manda etapa, status ou dono. aplicado_em só quando TODOS os
//  campos conferem no GET. Guarda o motivo de perda antes e depois (o RD já reverteu motivo de
//  negócio perdido em edição, ver CLAUDE.md 27/10/2026). Base: preencher-tipo-r1.
//  Rodar com o disjuntor do roteador desligado (webhook_controle.habilitado = false): o PUT dispara
//  as automações de troca de dono e alerta do n8n.

const RD = "https://crm.rdstation.com/api/v1";
const TABELAS = ["_origem_agendamento_20261207"];
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function call(token: string, path: string, init?: RequestInit) {
  for (let tentativa = 1; tentativa <= 5; tentativa++) {
    const resp = await fetch(RD + path + "?token=" + encodeURIComponent(token), { ...init, signal: AbortSignal.timeout(20000) });
    if (resp.status === 429) {
      const ra = Number(resp.headers.get("Retry-After") || "0");
      await resp.body?.cancel();
      await sleep(Math.max(ra * 1000, 3000 * tentativa));
      continue;
    }
    let body: unknown = null;
    try { body = await resp.json(); } catch { body = null; }
    return { status: resp.status, body };
  }
  return { status: 429, body: null };
}

// deno-lint-ignore no-explicit-any
const motivo = (b: any): string | null => b?.deal_lost_reason?.name ?? b?.deal_lost_reason?._id ?? null;

Deno.serve(async (req: Request) => {
  const u = new URL(req.url);
  const TABELA = u.searchParams.get("tabela") || TABELAS[0];
  if (!TABELAS.includes(TABELA)) return Response.json({ erro: "tabela nao permitida" }, { status: 400 });
  const max = Math.min(Number(u.searchParams.get("max") || "40"), 40);
  const sb = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);
  try {
    const { data: tk } = await sb.rpc("get_secret", { secret_name: "rd_token" });
    const token = tk as string;
    if (!token) throw new Error("sem token");
    const { data: plano, error } = await sb.from(TABELA).select("id,campos")
      .is("aplicado_em", null).eq("so_no_banco", false).is("http", null).order("id").limit(max);
    if (error) throw new Error(error.message);
    let ok = 0, falha = 0;
    for (const p of (plano || []) as { id: string; campos: CamposPlano }[]) {
      const antes = await call(token, "/deals/" + p.id);
      const put = await call(token, "/deals/" + p.id, {
        method: "PUT", headers: { "Content-Type": "application/json" }, body: JSON.stringify(corpoDosCampos(p.campos)),
      });
      let confirmado = false;
      let depoisBody: unknown = null;
      if (put.status >= 200 && put.status < 300) {
        await sleep(250);
        const g = await call(token, "/deals/" + p.id);
        depoisBody = g.body;
        confirmado = camposConferem(g.body, p.campos);
      }
      await sb.from(TABELA).update({
        aplicado_em: confirmado ? new Date().toISOString() : null,
        http: put.status,
        motivo_antes: motivo(antes.body),
        motivo_depois: depoisBody ? motivo(depoisBody) : null,
        resultado: confirmado ? "ok" : JSON.stringify(put.body).slice(0, 1500),
      }).eq("id", p.id);
      if (confirmado) ok++; else falha++;
      await sleep(400);
    }
    const { count } = await sb.from(TABELA).select("id", { count: "exact", head: true })
      .is("aplicado_em", null).eq("so_no_banco", false).is("http", null);
    return Response.json({ processados: (plano || []).length, ok, falha, pendentes: count });
  } catch (e) {
    return Response.json({ erro: String((e as Error).message || e) }, { status: 500 });
  }
});
