import { z } from "zod";

/**
 * Leitura das claims do JWT emitido por POST /api/identidade/login, SO PARA A UI (quem esta
 * logado, perfil, clientId). A assinatura NAO e verificada aqui: quem confia no token e o
 * backend, que o valida a cada requisicao. Nunca decidir permissao so com isto.
 */

export const PERFIS = ["Admin", "Gerente", "Cliente"] as const;
export type Perfil = (typeof PERFIS)[number];

export type UsuarioDoToken = {
  usuarioId: string;
  /** Login (e-mail). So para exibir. */
  email: string | null;
  perfil: Perfil;
  /** Id da carteira; so existe para Cliente. */
  clientId: string | null;
  /** Expiracao do token, em ms desde a epoch (claim exp * 1000). */
  expiraEm: number;
};

const claimsSchema = z.object({
  sub: z.string().min(1),
  email: z.string().optional(),
  perfil: z.enum(PERFIS),
  clientId: z.string().optional(),
  exp: z.number(),
});

/** Decodifica o payload do JWT. Token malformado ou sem as claims esperadas: null. */
export function decodificarJwt(token: string): UsuarioDoToken | null {
  const partes = token.split(".");
  if (partes.length !== 3 || !partes[1]) return null;

  let payload: unknown;
  try {
    payload = JSON.parse(base64UrlParaTexto(partes[1]));
  } catch {
    return null;
  }

  const claims = claimsSchema.safeParse(payload);
  if (!claims.success) return null;

  return {
    usuarioId: claims.data.sub,
    email: claims.data.email ?? null,
    perfil: claims.data.perfil,
    clientId: claims.data.clientId ?? null,
    expiraEm: claims.data.exp * 1000,
  };
}

export function expirado(usuario: Pick<UsuarioDoToken, "expiraEm">, agora: number = Date.now()): boolean {
  return usuario.expiraEm <= agora;
}

/** base64url (sem padding) -> texto UTF-8. */
function base64UrlParaTexto(parte: string): string {
  const base64 = parte.replace(/-/g, "+").replace(/_/g, "/");
  const binario = atob(base64.padEnd(Math.ceil(base64.length / 4) * 4, "="));
  return new TextDecoder().decode(Uint8Array.from(binario, (c) => c.charCodeAt(0)));
}

/** Gerente e Admin acessam a gerencia (no backend: [Authorize(Roles = "Gerente,Admin")]). */
export function podeGerenciar(perfil: Perfil | null | undefined): boolean {
  return perfil === "Gerente" || perfil === "Admin";
}
