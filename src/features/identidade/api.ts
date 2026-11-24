import { useMutation } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api/client";
import type { DadosCadastroCliente, LoginRequest, TokenResposta, UsuarioResposta } from "@/lib/api/tipos";
import { useAuth } from "@/store/auth";

/** POST /api/identidade/login; com sucesso, guarda o token no auth store. 401 vira mensagem amigavel. */
export function useEntrar() {
  return useMutation({
    mutationFn: async (req: LoginRequest) => {
      try {
        const resposta = await api<TokenResposta>("/api/identidade/login", { method: "POST", json: req });
        useAuth.getState().entrar(resposta.token);
        return resposta;
      } catch (e) {
        if (e instanceof ApiError && e.status === 401) throw new Error("e-mail ou senha inválidos");
        throw e;
      }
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
