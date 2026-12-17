import { ApiError, ErroDeRede, lerJson } from "./client";

/**
 * Cache de borda (CDN da Vercel, perto do Brasil) dos dados PUBLICOS e iguais para todos: o front os busca pelo proxy
 * /borda/... (Route Handler, mesma origem), que repassa o Cache-Control da API (public, s-maxage, stale-while-revalidate)
 * e a CDN guarda. Nunca passa token: o que e por usuario (bilhete, conta, apostas, gestao) e o ao vivo (SSE) seguem
 * direto na API, sem cache. Odd pre-jogo um pouco velha e segura: o aceite revalida pela versao ("odd mudou").
 *
 * NEXT_PUBLIC_CACHE_BORDA=false desliga (tudo direto na API), lido literalmente para o Next substituir no build.
 */
export const BORDA_LIGADA = process.env.NEXT_PUBLIC_CACHE_BORDA !== "false";

/** Prefixo do proxy no site. */
export const PREFIXO_BORDA = "/borda";

// So estas rotas da API passam pela borda (o resto da API nem e alcancavel pelo proxy).
const PERMITIDAS: readonly RegExp[] = [
  /^\/api\/vitrine(\/[A-Za-z0-9._~%:|-]+)*$/,
  /^\/api\/ingestao\/precos$/,
  /^\/api\/escudos\/(liga\/)?[a-z0-9-]+$/,
];

/** O caminho da API (sem query) pode ser servido pela borda? */
export function permitidaNaBorda(caminhoApi: string): boolean {
  if (caminhoApi.split("/").some((s) => s === "." || s === "..")) return false;
  return PERMITIDAS.some((r) => r.test(caminhoApi));
}

/** "/api/vitrine/esportes?x=1" -> "/borda/vitrine/esportes?x=1"; null se a rota nao e de borda. */
export function caminhoNaBorda(caminhoApi: string): string | null {
  const i = caminhoApi.indexOf("?");
  const caminho = i < 0 ? caminhoApi : caminhoApi.slice(0, i);
  const query = i < 0 ? "" : caminhoApi.slice(i + 1);
  if (!permitidaNaBorda(caminho)) return null;
  return `${PREFIXO_BORDA}${caminho.slice("/api".length)}${query ? `?${query}` : ""}`;
}

/** "/borda/vitrine/esportes" (segmentos do proxy) -> "/api/vitrine/esportes"; null se nao permitido. */
export function caminhoDaApi(segmentos: readonly string[]): string | null {
  // "." / ".." / vazio: a URL seria normalizada para FORA da rota permitida (/api/vitrine/../apostas).
  if (segmentos.some((s) => s === "" || s === "." || s === "..")) return null;
  const caminho = `/api/${segmentos.map(encodeURIComponent).join("/")}`;
  return permitidaNaBorda(caminho) ? caminho : null;
}

/**
 * GET publico: pela borda (mesma origem, sem token) quando ligada e a rota e de borda; senao direto na API. 204 = null.
 */
export async function apiPublica<T>(caminhoApi: string, direto: (caminho: string) => Promise<T>): Promise<T> {
  const naBorda = BORDA_LIGADA ? caminhoNaBorda(caminhoApi) : null;
  if (!naBorda) return direto(caminhoApi);
  let r: Response;
  try {
    r = await fetch(naBorda, { headers: { Accept: "application/json" } });
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ErroDeRede(e);
  }
  if (r.status === 204) return null as T;
  const texto = await r.text();
  const corpo = lerJson(texto);
  if (!r.ok) throw new ApiError(r.status, corpo ?? null);
  if (texto && corpo === undefined) throw new ApiError(502, null);
  return (corpo ?? null) as T;
}
