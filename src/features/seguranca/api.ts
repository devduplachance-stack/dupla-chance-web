import { useMutation } from "@tanstack/react-query";
import QRCode from "qrcode";
import { api, ApiError } from "@/lib/api/client";
import type { DoisFatoresIniciadoResposta, DoisFatoresResposta } from "@/lib/api/tipos";

/** Segredo pendente + QR (data URL) da URI otpauth:// para o app autenticador ler. */
export type DoisFatoresIniciado = DoisFatoresIniciadoResposta & { qrDataUrl: string };

/** Resultado de iniciar: o segredo novo, ou "ja-ativo" (409: a conta ja tem 2FA). */
export type ResultadoIniciar = { tipo: "iniciado"; dados: DoisFatoresIniciado } | { tipo: "ja-ativo"; mensagem: string };

/** POST /api/identidade/2fa/iniciar. O QR e gerado aqui mesmo, a partir da uriOtpAuth. */
export function useIniciarDoisFatores() {
  return useMutation({
    mutationFn: async (): Promise<ResultadoIniciar> => {
      try {
        const r = await api<DoisFatoresIniciadoResposta>("/api/identidade/2fa/iniciar", { method: "POST" });
        const qrDataUrl = await QRCode.toDataURL(r.uriOtpAuth, { margin: 1, width: 192 });
        return { tipo: "iniciado", dados: { ...r, qrDataUrl } };
      } catch (e) {
        if (e instanceof ApiError && e.status === 409) return { tipo: "ja-ativo", mensagem: e.message };
        throw e;
      }
    },
  });
}

/** POST /api/identidade/2fa/confirmar { codigo }. 400 codigo invalido; 409 ja ativo / nao iniciado (mensagem da API). */
export function useConfirmarDoisFatores() {
  return useMutation({
    mutationFn: (codigo: string) =>
      api<DoisFatoresResposta>("/api/identidade/2fa/confirmar", { method: "POST", json: { codigo } }),
  });
}
