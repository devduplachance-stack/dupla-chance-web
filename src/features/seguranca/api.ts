import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import QRCode from "qrcode";
import { api, ApiError } from "@/lib/api/client";
import type {
  CodigosRecuperacaoResposta,
  DoisFatoresIniciadoResposta,
  DoisFatoresResposta,
  DoisFatoresStatusResposta,
} from "@/lib/api/tipos";
import { desativarDoisFatores, regenerarCodigos } from "./codigos";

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

/**
 * POST /api/identidade/2fa/confirmar { codigo }. Sucesso traz os 10 codigos de recuperacao, que a
 * tela mostra UMA vez. 400 codigo invalido; 409 ja ativo / nao iniciado; 429 bloqueado (mensagem da API).
 */
export function useConfirmarDoisFatores() {
  return useMutation({
    mutationFn: (codigo: string) =>
      api<DoisFatoresResposta>("/api/identidade/2fa/confirmar", { method: "POST", json: { codigo } }),
  });
}

/**
 * POST /api/identidade/2fa/codigos-recuperacao { codigo }: exige um TOTP atual; devolve o conjunto
 * novo (os antigos deixam de valer), para a tela mostrar UMA vez.
 */
export function useRegenerarCodigos() {
  return useMutation({
    mutationFn: (codigoTotp: string) =>
      regenerarCodigos(codigoTotp, (corpo) =>
        api<CodigosRecuperacaoResposta>("/api/identidade/2fa/codigos-recuperacao", { method: "POST", json: corpo }),
      ),
  });
}

export const chaveStatusDoisFatores = ["identidade", "2fa", "status"] as const;

/** GET /api/identidade/2fa/status: 2FA ativo do usuario logado (iniciado e nao confirmado: false). */
export function useStatusDoisFatores() {
  return useQuery({
    queryKey: chaveStatusDoisFatores,
    queryFn: () => api<DoisFatoresStatusResposta>("/api/identidade/2fa/status"),
    staleTime: 0,
  });
}

/** POST /api/identidade/2fa/desativar { senha, codigo }: depois, atualiza o status (a pagina volta ao card de ativar). */
export function useDesativarDoisFatores() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ senha, codigo }: { senha: string; codigo: string }) =>
      desativarDoisFatores(senha, codigo, (corpo) =>
        api<DoisFatoresStatusResposta>("/api/identidade/2fa/desativar", { method: "POST", json: corpo }),
      ),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: chaveStatusDoisFatores }),
  });
}
