/**
 * Resolve uma URL que veio da API para usar no navegador (ex.: escudo "/api/escudos/flamengo").
 * - absoluta (http/https): como veio;
 * - relativa a raiz ("/..."): contra a URL da API (NEXT_PUBLIC_API_URL), nao contra o site;
 * - qualquer outra coisa (vazia, "//host", "javascript:", sem base): null — quem chama cai no fallback.
 * NEXT_PUBLIC_API_URL lido literalmente para o Next conseguir substituir no build.
 */
export function urlDaApi(
  url: string | null | undefined,
  base: string | undefined = process.env.NEXT_PUBLIC_API_URL,
): string | null {
  if (!url) return null;
  if (/^https?:\/\//i.test(url)) return url;
  if (!url.startsWith("/") || url.startsWith("//") || !base) return null;
  return base.replace(/\/+$/, "") + url;
}
