/**
 * Destino do /login?next=...: so caminho interno do proprio site ("/..."). Recusa URL absoluta,
 * "//host" e "/\host" (que o navegador trata como outro host), para o login nao virar redirecionador
 * aberto. Invalido ou ausente: null (vale o destino padrao do perfil).
 */
export function proximoSeguro(next: string | null | undefined): string | null {
  if (!next || !next.startsWith("/")) return null;
  if (next.startsWith("//") || next.startsWith("/\\")) return null;
  if (next.startsWith("/login")) return null;
  return next;
}

/** "/login?next=<caminho atual>" para os botoes "Entrar para apostar". */
export function loginComRetorno(caminho: string): string {
  return caminho && caminho !== "/login" ? `/login?next=${encodeURIComponent(caminho)}` : "/login";
}
