import { ApiError } from "@/lib/api/client";

// Regras do formulario "Criar gerente" (so Admin). Puras, para testar. A senha nunca vai para log.

/** Mesmo minimo do backend (CadastroService.CadastrarGerente). */
export const SENHA_MINIMA = 8;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Erro de validacao local, ou null se pode enviar. O backend valida de novo. */
export function validarNovoGerente(email: string, senha: string): string | null {
  if (!EMAIL.test(email.trim())) return "Informe um e-mail válido.";
  if (senha.length < SENHA_MINIMA) return `A senha temporária precisa de pelo menos ${SENHA_MINIMA} caracteres.`;
  return null;
}

/** Recusa da API: 409 = e-mail ja cadastrado (cliente ou gerente); 403 = so o Admin cria; resto, a mensagem da API. */
export function mensagemErroCriarGerente(e: unknown): string {
  if (e instanceof ApiError) {
    if (e.status === 409) return "Esse e-mail já está cadastrado.";
    if (e.status === 403) return "Só o Admin pode criar gerentes.";
    return e.message;
  }
  return e instanceof Error ? e.message : "Não foi possível criar o gerente.";
}
