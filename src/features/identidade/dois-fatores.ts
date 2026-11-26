import { ApiError } from "@/lib/api/client";

/**
 * Codigo do corpo do 401 do login quando a senha esta certa mas falta (ou falhou) o 2FA
 * (IdentidadeModule.CodigoDoisFatoresObrigatorio no backend).
 */
export const CODIGO_DOIS_FATORES_OBRIGATORIO = "DoisFatoresObrigatorio";

export const MENSAGEM_CREDENCIAIS_INVALIDAS = "e-mail ou senha inválidos";

/** O que fazer com uma falha do POST /api/identidade/login. */
export type FalhaLogin =
  /** 401 com corpo DoisFatoresObrigatorio: a senha estava certa; pedir (ou pedir de novo) o codigo. */
  | { tipo: "pedir-codigo"; mensagem: string }
  /** 401 generico (sem corpo): e-mail ou senha errados. Nao revela se havia 2FA. */
  | { tipo: "credenciais-invalidas"; mensagem: string };

/** Classifica o erro do login. Qualquer coisa que nao seja um 401 (rede, 500...): null, segue como erro. */
export function classificarFalhaLogin(erro: unknown): FalhaLogin | null {
  if (!(erro instanceof ApiError) || erro.status !== 401) return null;
  const corpo = erro.corpo;
  if (corpo && typeof corpo === "object" && "codigo" in corpo && corpo.codigo === CODIGO_DOIS_FATORES_OBRIGATORIO) {
    const motivo = "motivo" in corpo && typeof corpo.motivo === "string" ? corpo.motivo : null;
    return { tipo: "pedir-codigo", mensagem: motivo ?? "2FA obrigatório: informe o código do app autenticador" };
  }
  return { tipo: "credenciais-invalidas", mensagem: MENSAGEM_CREDENCIAIS_INVALIDAS };
}

/** Tira espacos (o app mostra "123 456"). */
export function normalizarCodigo(codigo: string): string {
  return codigo.replace(/\s+/g, "");
}

/** Codigo TOTP: exatamente 6 digitos (espacos sao ignorados). */
export function codigoTotpValido(codigo: string): boolean {
  return /^\d{6}$/.test(normalizarCodigo(codigo));
}

/** Resultado de uma tentativa de login: entrou, ou precisa do codigo (com a mensagem da API). */
export type ResultadoLogin =
  | { tipo: "ok"; token: string; deveAtivar2fa: boolean }
  | { tipo: "pedir-codigo"; mensagem: string };

/**
 * Uma tentativa de login (com ou sem codigo). O envio e injetado para o fluxo ser testavel sem rede.
 * - 200: { tipo: "ok", token, deveAtivar2fa } (Admin sem 2FA: deveAtivar2fa true)
 * - 401 DoisFatoresObrigatorio: { tipo: "pedir-codigo", mensagem } (1o passo, ou codigo invalido no 2o)
 * - 401 generico: lanca Error("e-mail ou senha inválidos")
 * - outros erros: relancados como vieram
 */
export async function tentarLogin(
  req: { login: string; senha: string; codigo?: string },
  enviar: (corpo: { login: string; senha: string; codigo?: string | null }) => Promise<{ token: string; deveAtivar2fa?: boolean }>,
): Promise<ResultadoLogin> {
  const corpo = { login: req.login.trim(), senha: req.senha, codigo: req.codigo ? normalizarCodigo(req.codigo) : null };
  try {
    const resposta = await enviar(corpo);
    return { tipo: "ok", token: resposta.token, deveAtivar2fa: resposta.deveAtivar2fa === true };
  } catch (e) {
    const falha = classificarFalhaLogin(e);
    if (falha?.tipo === "pedir-codigo") return falha;
    if (falha?.tipo === "credenciais-invalidas") throw new Error(falha.mensagem);
    throw e;
  }
}

/** Dica do campo de codigo no login: o do app ou um de recuperacao. */
export const DICA_CODIGO_LOGIN =
  "Use o código de 6 dígitos do app autenticador ou um dos seus códigos de recuperação (XXXXX-XXXXX).";

/** Codigo de recuperacao: 10 letras/digitos, com ou sem hifen e espacos (a API normaliza). */
export function codigoRecuperacaoValido(codigo: string): boolean {
  return /^[A-Za-z0-9]{10}$/.test(codigo.replace(/[\s-]/g, ""));
}

/** O campo de codigo do login aceita o TOTP (6 digitos) ou um codigo de recuperacao. */
export function codigoLoginValido(codigo: string): boolean {
  return codigoTotpValido(codigo) || codigoRecuperacaoValido(codigo);
}

/** Filtra o que o campo do login aceita digitar: letras, digitos, hifen e espaco; letras em maiusculas. */
export function filtrarDigitacaoCodigo(valor: string): string {
  return valor.replace(/[^A-Za-z0-9\s-]/g, "").toUpperCase();
}
