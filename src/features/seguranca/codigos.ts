import { codigoLoginValido, codigoTotpValido, normalizarCodigo } from "@/features/identidade/dois-fatores";
import { ApiError } from "@/lib/api/client";

// Codigos de recuperacao do 2FA: exibicao unica (com a trava "guardei meus codigos"), arquivo .txt
// e o fluxo de regenerar. Regras puras, testaveis sem tela.

export const AVISO_EXIBICAO_UNICA = "Guarde agora. Eles não vão aparecer de novo.";

/** De onde vieram os codigos mostrados: a ativacao do 2FA ou uma regeneracao (que invalida os antigos). */
export type OrigemCodigos = "ativacao" | "regeneracao";

/**
 * Painel de codigos: "oculto" antes; "mostrando" com os codigos e a caixa "guardei"; "concluido"
 * depois de continuar. Ao concluir, os codigos saem do estado: nao ha como mostra-los de novo.
 */
export type EstadoPainelCodigos =
  | { tipo: "oculto" }
  | { tipo: "mostrando"; codigos: readonly string[]; origem: OrigemCodigos; guardei: boolean }
  | { tipo: "concluido"; origem: OrigemCodigos };

export type AcaoPainelCodigos =
  | { tipo: "mostrar"; codigos: readonly string[]; origem: OrigemCodigos }
  | { tipo: "marcar-guardei"; guardei: boolean }
  | { tipo: "continuar" };

export const PAINEL_INICIAL: EstadoPainelCodigos = { tipo: "oculto" };

export function painelCodigos(estado: EstadoPainelCodigos, acao: AcaoPainelCodigos): EstadoPainelCodigos {
  switch (acao.tipo) {
    case "mostrar":
      return { tipo: "mostrando", codigos: [...acao.codigos], origem: acao.origem, guardei: false };
    case "marcar-guardei":
      return estado.tipo === "mostrando" ? { ...estado, guardei: acao.guardei } : estado;
    case "continuar":
      // Trava: so continua quem confirmou que guardou. Os codigos sao descartados aqui.
      return estado.tipo === "mostrando" && estado.guardei ? { tipo: "concluido", origem: estado.origem } : estado;
  }
}

export function podeContinuar(estado: EstadoPainelCodigos): boolean {
  return estado.tipo === "mostrando" && estado.guardei;
}

/** Conteudo do .txt para baixar: cabecalho, conta, data e um codigo por linha. */
export function textoDosCodigos(codigos: readonly string[], conta: string | null, geradoEm: Date): string {
  return [
    "Dupla Chance - códigos de recuperação do 2FA",
    conta ? `Conta: ${conta}` : null,
    `Gerados em: ${geradoEm.toISOString()}`,
    "",
    "Cada código vale UMA vez, no lugar do código do app autenticador.",
    "Gerar novos códigos invalida estes.",
    "",
    ...codigos,
    "",
  ]
    .filter((l) => l !== null)
    .join("\n");
}

/**
 * Regenerar os codigos: exige um TOTP atual (6 digitos; codigo de recuperacao nao serve). O envio
 * e injetado. Formato invalido nem chega a enviar. Recusa da API (400 codigo errado, 409 2FA nao
 * ativo, 429 bloqueado): erro com a mensagem da API.
 */
export async function regenerarCodigos(
  codigoTotp: string,
  enviar: (corpo: { codigo: string }) => Promise<{ codigosRecuperacao: string[] }>,
): Promise<string[]> {
  if (!codigoTotpValido(codigoTotp)) throw new Error("Informe o código de 6 dígitos do app autenticador.");
  try {
    return (await enviar({ codigo: normalizarCodigo(codigoTotp) })).codigosRecuperacao;
  } catch (e) {
    if (e instanceof ApiError) throw new Error(e.message);
    throw e;
  }
}

/** Qual card mostrar em /seguranca pelo status do 2FA: carregando (neutro), erro, ativar ou regenerar. */
export type CardSeguranca = "carregando" | "erro" | "ativar" | "regenerar";

export function cardSeguranca(status: { isPending: boolean; isError: boolean; data?: { ativo: boolean } }): CardSeguranca {
  if (status.isPending) return "carregando";
  if (status.isError || !status.data) return "erro";
  return status.data.ativo ? "regenerar" : "ativar";
}

/** Codigo do 409 quando o Admin tenta desativar o proprio 2FA. */
export const FALHA_PROIBIDO_PARA_ADMIN = "ProibidoParaAdmin";

/** O Admin nao desativa o proprio 2FA (obrigatorio): a tela nem mostra o botao. */
export function podeDesativarDoisFatores(perfil: string | null | undefined): boolean {
  return perfil !== "Admin";
}

/**
 * Desativar o proprio 2FA: exige a senha atual e um codigo (TOTP ou de recuperacao). O envio e
 * injetado. Campos invalidos nem enviam. Recusa da API (400 senha ou codigo errado, 409 nao ativo ou
 * proibido para Admin, 429 bloqueado): erro com a mensagem da API.
 */
export async function desativarDoisFatores(
  senha: string,
  codigo: string,
  enviar: (corpo: { senha: string; codigo: string }) => Promise<unknown>,
): Promise<void> {
  if (!senha) throw new Error("Informe a senha atual.");
  if (!codigoLoginValido(codigo))
    throw new Error("Informe o código do app autenticador (6 dígitos) ou um código de recuperação.");
  try {
    await enviar({ senha, codigo: codigo.replace(/\s+/g, "") });
  } catch (e) {
    if (e instanceof ApiError) throw new Error(e.message);
    throw e;
  }
}
