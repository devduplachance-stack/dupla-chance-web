import { TAMANHO_MINIMO_SENHA, emailValido } from "./validacao-cadastro";

// Regras do "esqueci minha senha" (as mesmas do backend: senha com ao menos 8 caracteres, como no cadastro).

/** Resposta unica do pedido: igual exista ou nao a conta (a API nunca revela quais e-mails estao cadastrados). */
export const MENSAGEM_PEDIDO_ENVIADO =
  "Se o e-mail estiver cadastrado, enviamos um link para redefinir a senha. Confira também a caixa de spam.";

export const MENSAGENS_REDEFINICAO = {
  emailInvalido: "Informe um e-mail válido",
  senhaCurta: `A senha precisa de ao menos ${TAMANHO_MINIMO_SENHA} caracteres`,
  confirmacaoDiferente: "As senhas não conferem",
  semToken: "Link de redefinição incompleto. Abra o link do e-mail de novo ou peça um novo.",
  sucesso: "Senha redefinida. Entre com a nova senha.",
} as const;

export function erroEmailPedido(email: string): string | null {
  return emailValido(email) ? null : MENSAGENS_REDEFINICAO.emailInvalido;
}

export function erroNovaSenha(senha: string): string | null {
  return senha.length >= TAMANHO_MINIMO_SENHA ? null : MENSAGENS_REDEFINICAO.senhaCurta;
}

export function erroConfirmacao(senha: string, confirmacao: string): string | null {
  return senha === confirmacao ? null : MENSAGENS_REDEFINICAO.confirmacaoDiferente;
}

/** Erros do formulario de nova senha; vazio = pode enviar. */
export function errosRedefinicao(senha: string, confirmacao: string): { novaSenha?: string; confirmacao?: string } {
  const erros: { novaSenha?: string; confirmacao?: string } = {};
  const e1 = erroNovaSenha(senha);
  if (e1) erros.novaSenha = e1;
  const e2 = erroConfirmacao(senha, confirmacao);
  if (e2) erros.confirmacao = e2;
  return erros;
}

/** Token do ?token= do link (sem espacos); ausente ou vazio: null. */
export function tokenDaUrl(busca: string | URLSearchParams | null | undefined): string | null {
  if (!busca) return null;
  const params = typeof busca === "string" ? new URLSearchParams(busca) : busca;
  const token = params.get("token")?.trim();
  return token ? token : null;
}

/** Recusas do link (token desconhecido, usado ou vencido): o formulario oferece pedir um novo. */
export function erroDeLink(codigo: string | null | undefined): boolean {
  return codigo === "TokenInvalido" || codigo === "TokenExpirado";
}
