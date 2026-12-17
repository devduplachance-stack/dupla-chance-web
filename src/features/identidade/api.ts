import { useMutation } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type {
  DadosCadastroCliente,
  EsqueciSenhaRequest,
  LoginRequest,
  MensagemResposta,
  RedefinirSenhaRequest,
  TokenResposta,
  UsuarioResposta,
} from "@/lib/api/tipos";
import { useAuth } from "@/store/auth";
import { tentarLogin } from "./dois-fatores";

/**
 * POST /api/identidade/login, em ate dois passos: e-mail + senha e, se o usuario tem 2FA, de novo
 * com o codigo. Entrou: guarda o token no auth store e devolve { tipo: "ok" }. Pediu o codigo:
 * devolve { tipo: "pedir-codigo", mensagem }. E-mail ou senha errados: erro "E-mail ou senha inválidos."
 */
export function useEntrar() {
  return useMutation({
    mutationFn: async (req: { login: string; senha: string; codigo?: string }) => {
      const r = await tentarLogin(req, (corpo: LoginRequest) =>
        api<TokenResposta>("/api/identidade/login", { method: "POST", json: corpo }),
      );
      if (r.tipo === "ok") useAuth.getState().entrar(r.token);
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

/** POST /api/identidade/esqueci-senha: sempre 200 com a mesma mensagem (exista ou nao a conta). */
export function useEsqueciSenha() {
  return useMutation({
    mutationFn: (corpo: EsqueciSenhaRequest) =>
      api<MensagemResposta>("/api/identidade/esqueci-senha", { method: "POST", json: corpo }),
  });
}

/** POST /api/identidade/redefinir-senha: 204; link invalido/usado/vencido sai como ApiError (TokenInvalido/TokenExpirado). */
export function useRedefinirSenha() {
  return useMutation({
    mutationFn: (corpo: RedefinirSenhaRequest) =>
      api<null>("/api/identidade/redefinir-senha", { method: "POST", json: corpo }),
  });
}
