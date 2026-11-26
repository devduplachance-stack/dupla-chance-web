import { ApiError } from "@/lib/api/client";
import type { Perfil } from "@/lib/auth/jwt";

// Acoes de Admin sobre o 2FA de um cliente (por usuarioId): resetar e destravar. Regras puras.

/** So o Admin ve os botoes "Resetar 2FA" e "Destravar 2FA" (o backend exige o perfil Admin). */
export function mostrarAcoesDoisFatoresAdmin(perfil: Perfil | null | undefined): boolean {
  return perfil === "Admin";
}

export type ResultadoAcaoAdmin = { tipo: "sucesso" | "aviso"; mensagem: string };

export const MENSAGEM_RESETADO = "2FA resetado: o cliente fica sem 2FA até ativar de novo.";
export const MENSAGEM_DESTRAVADO = "2FA destravado: o cliente já pode tentar o código de novo.";
export const MENSAGEM_NAO_ESTAVA_BLOQUEADO = "O cliente não estava bloqueado (o contador de tentativas foi zerado).";

/** Recusa da API (409 sem 2FA, 404 usuario inexistente, 403...) vira aviso com a mensagem da API. */
function avisoDaApi(e: unknown): ResultadoAcaoAdmin {
  if (e instanceof ApiError) return { tipo: "aviso", mensagem: e.message };
  throw e;
}

/** POST /api/identidade/usuarios/{usuarioId}/resetar-2fa (o envio e injetado). */
export async function resetarDoisFatores(
  usuarioId: string,
  enviar: (usuarioId: string) => Promise<unknown>,
): Promise<ResultadoAcaoAdmin> {
  try {
    await enviar(usuarioId);
    return { tipo: "sucesso", mensagem: MENSAGEM_RESETADO };
  } catch (e) {
    return avisoDaApi(e);
  }
}

/** POST /api/identidade/usuarios/{usuarioId}/destravar-2fa: diz se estava mesmo bloqueado. */
export async function destravarDoisFatores(
  usuarioId: string,
  enviar: (usuarioId: string) => Promise<{ estavaBloqueado: boolean }>,
): Promise<ResultadoAcaoAdmin> {
  try {
    const r = await enviar(usuarioId);
    return r.estavaBloqueado
      ? { tipo: "sucesso", mensagem: MENSAGEM_DESTRAVADO }
      : { tipo: "aviso", mensagem: MENSAGEM_NAO_ESTAVA_BLOQUEADO };
  } catch (e) {
    return avisoDaApi(e);
  }
}
