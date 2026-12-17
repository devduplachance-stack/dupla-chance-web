import { caminhoDaApi } from "@/lib/api/borda";

// Cabecalhos da API que seguem para o navegador/CDN. Content-Encoding/Length NAO: o fetch ja descomprimiu (a Vercel
// comprime de novo). Cache-Control decide se a CDN da Vercel guarda (public, s-maxage) ou nao (no-store).
const REPASSADOS = ["content-type", "cache-control", "etag", "last-modified", "retry-after"] as const;

/**
 * Proxy de borda: GET /borda/{rota} -> GET {API}/api/{rota}, so para as rotas publicas da lista (lib/api/borda.ts).
 * A resposta leva o Cache-Control da API: a CDN da Vercel serve do Brasil o que e public + s-maxage (vitrine, catalogo,
 * busca, sugerida, /precos sem jogo ao vivo, escudos) e nunca guarda o que vem no-store. Sem token, sem cookies.
 */
export async function GET(request: Request, { params }: RouteContext<"/borda/[...caminho]">) {
  const { caminho } = await params;
  const rota = caminhoDaApi(caminho);
  const base = process.env.NEXT_PUBLIC_API_URL;
  if (!rota || !base) return new Response(null, { status: 404, headers: { "cache-control": "no-store" } });

  const query = new URL(request.url).search;
  let origem: Response;
  try {
    origem = await fetch(`${base.replace(/\/+$/, "")}${rota}${query}`, {
      headers: { Accept: request.headers.get("accept") ?? "application/json" },
      cache: "no-store",
    });
  } catch {
    return new Response(null, { status: 502, headers: { "cache-control": "no-store" } });
  }

  const headers = new Headers();
  for (const h of REPASSADOS) {
    const v = origem.headers.get(h);
    if (v) headers.set(h, v);
  }
  if (!headers.has("cache-control")) headers.set("cache-control", "no-store");
  return new Response(origem.status === 204 || origem.status === 304 ? null : origem.body, { status: origem.status, headers });
}
