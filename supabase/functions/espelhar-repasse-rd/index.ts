// supabase/functions/espelhar-repasse-rd/index.ts
//
// Espelha no Supabase de Expansão as Empresas "Repasse …" do RD CRM e o vínculo
// dos negócios do funil Repasse com a empresa da unidade. Chamada pelo pg_cron
// (job espelho_repasse_rd → invocar_espelho_repasse_rd(), a cada 15 min).
//
// Só lê o RD. Escreve em repasse_unidade, repasse_unidade_status_hist e
// repasse_unidade_negocio pelas funções repasse_unidade_aplicar*. Nunca toca em
// deal_snapshot/deal_eventos. Volume pequeno (1 página de empresas, 2 de
// negócios em dez/2026), cabe folgado no limite de CPU de uma chamada.
//
// Empresa ou vínculo só é marcado como removido quando a leitura veio inteira:
// página com erro deixa a rodada "partial" e não some com nada.

import { createClient } from "jsr:@supabase/supabase-js@2";
import { ehRepasse, montarEmpresa, semToken, type RdOrganizacao } from "./empresa.ts";

const RD_API = "https://crm.rdstation.com/api/v1";
const FUNIL_REPASSE = "6a8ef358b82ba00020654de4";
const LIMITE = 200;
const MAX_PAGINAS = 25;
const TIMEOUT_MS = 15_000;
const PRAZO_TOTAL_MS = 100_000;

type Leitura<T> = { itens: T[]; completa: boolean; erros: string[]; paginas: number };

const espera = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function getRd(path: string, params: Record<string, string>, token: string, t0: number): Promise<unknown> {
  const qs = new URLSearchParams({ ...params, token }).toString();
  for (let tentativa = 1; ; tentativa++) {
    if (Date.now() - t0 > PRAZO_TOTAL_MS) throw new Error("prazo da rodada esgotado");
    let resp: Response;
    try {
      resp = await fetch(`${RD_API}${path}?${qs}`, { signal: AbortSignal.timeout(TIMEOUT_MS) });
    } catch (e) {
      if (tentativa >= 3) throw new Error(semToken(`rede: ${(e as Error)?.message ?? e}`, token));
      await espera(1500 * tentativa);
      continue;
    }
    if (resp.ok) return await resp.json();
    const corpo = semToken((await resp.text().catch(() => "")).slice(0, 200), token);
    if ((resp.status === 429 || resp.status >= 500) && tentativa < 3) {
      const ra = Number(resp.headers.get("retry-after"));
      await espera(Number.isFinite(ra) && ra > 0 ? Math.min(ra, 20) * 1000 : 2000 * tentativa);
      continue;
    }
    throw new Error(`HTTP ${resp.status} em ${path}: ${corpo}`);
  }
}

async function lerPaginado<T>(
  path: string, params: Record<string, string>, chave: string, token: string, t0: number,
): Promise<Leitura<T>> {
  const itens: T[] = [];
  const erros: string[] = [];
  let pagina = 1;
  for (; pagina <= MAX_PAGINAS; pagina++) {
    try {
      const corpo = await getRd(path, { ...params, limit: String(LIMITE), page: String(pagina) }, token, t0) as
        Record<string, unknown>;
      const lote = (corpo[chave] as T[] | undefined) ?? [];
      itens.push(...lote);
      if (!corpo.has_more || lote.length === 0) return { itens, completa: erros.length === 0, erros, paginas: pagina };
    } catch (e) {
      erros.push(`página ${pagina}: ${semToken(String((e as Error)?.message ?? e), token)}`);
      return { itens, completa: false, erros, paginas: pagina };
    }
  }
  erros.push(`parou em ${MAX_PAGINAS} páginas`);
  return { itens, completa: false, erros, paginas: MAX_PAGINAS };
}

Deno.serve(async (req) => {
  if (req.method !== "POST") return new Response("method not allowed", { status: 405 });
  const t0 = Date.now();
  const iniciadoEm = new Date(t0).toISOString();
  const supabase = createClient(Deno.env.get("SUPABASE_URL")!, Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!);

  const logar = async (status: "success" | "partial" | "failure", checkpoint: Record<string, unknown>) => {
    try {
      await supabase.from("sync_execucao").insert({
        job: "espelho_repasse_rd", iniciado_em: iniciadoEm, terminado_em: new Date().toISOString(),
        status, checkpoint, erro: (checkpoint.erro as string | undefined) ?? null,
      });
    } catch (_) { /* log nunca derruba a rodada */ }
  };

  let token = "";
  try {
    const { data, error } = await supabase.rpc("get_secret", { secret_name: "rd_token" });
    if (error || !data) throw new Error(`get_secret rd_token: ${error?.message || "vazio"}`);
    token = data as string;

    const orgs = await lerPaginado<RdOrganizacao>("/organizations", { q: "Repasse" }, "organizations", token, t0);
    const empresas = orgs.itens.filter((o) => o?._id && ehRepasse(o.name ?? "")).map(montarEmpresa);
    const r1 = await supabase.rpc("repasse_unidade_aplicar", { p_empresas: empresas, p_leitura_completa: orgs.completa });
    if (r1.error) throw new Error(`repasse_unidade_aplicar: ${r1.error.message}`);

    // deno-lint-ignore no-explicit-any
    const deals = await lerPaginado<any>("/deals", { deal_pipeline_id: FUNIL_REPASSE }, "deals", token, t0);
    const vinculos = deals.itens
      .filter((d) => d?._id || d?.id)
      .map((d) => ({ id_deal: String(d._id ?? d.id), id_empresa: d.organization?._id ?? d.organization?.id ?? null }));
    const r2 = await supabase.rpc("repasse_unidade_aplicar_negocios", {
      p_vinculos: vinculos, p_leitura_completa: deals.completa,
    });
    if (r2.error) throw new Error(`repasse_unidade_aplicar_negocios: ${r2.error.message}`);

    const completa = orgs.completa && deals.completa;
    const checkpoint = {
      empresas: r1.data, negocios: r2.data,
      paginas: { empresas: orgs.paginas, negocios: deals.paginas },
      erros: [...orgs.erros, ...deals.erros], duracao_ms: Date.now() - t0,
    };
    await logar(completa ? "success" : "partial", checkpoint);
    return new Response(JSON.stringify({ ok: true, completa, ...checkpoint }), {
      headers: { "Content-Type": "application/json" },
    });
  } catch (e) {
    const msg = semToken(String((e as Error)?.message ?? e), token);
    await logar("failure", { erro: msg, duracao_ms: Date.now() - t0 });
    return new Response(JSON.stringify({ ok: false, erro: msg }), {
      status: 500, headers: { "Content-Type": "application/json" },
    });
  }
});
