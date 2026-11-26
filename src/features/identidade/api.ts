import { useMutation } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { DadosCadastroCliente, LoginRequest, TokenResposta, UsuarioResposta } from "@/lib/api/tipos";
import { useAuth } from "@/store/auth";
import { tentarLogin } from "./dois-fatores";

/**
 * POST /api/identidade/login, em ate dois passos: e-mail + senha e, se o usuario tem 2FA, de novo
 * com o codigo. Entrou: guarda o token no auth store e devolve { tipo: "ok" }. Pediu o codigo:
 * devolve { tipo: "pedir-codigo", mensagem }. E-mail ou senha errados: erro "e-mail ou senha inválidos".
 */
export function useEntrar() {
  return useMutation({
    mutationFn: async (req: { login: string; senha: string; codigo?: string }) => {
      const r = await tentarLogin(req, (corpo: LoginRequest) =>
        api<TokenResposta>("/api/identidade/login", { method: "POST", json: corpo }),
      );
      if (r.tipo === "ok") useAuth.getState().entrar(r.token, { deveAtivar2fa: r.deveAtivar2fa });
      return r;
    },
  });
}

/**
 * POST /api/identidade/cadastro. Recusas (400: CPF invalido, menor de idade, sem aceite...;
 * 409: login ou CPF ja cadastrado) saem como ApiError com o motivo da API na mensagem.
 */
export function useCadastrar() {
  return useMutation({
    mutationFn: (dados: DadosCadastroCliente) =>
      api<UsuarioResposta>("/api/identidade/cadastro", { method: "POST", json: dados }),
  });
}
