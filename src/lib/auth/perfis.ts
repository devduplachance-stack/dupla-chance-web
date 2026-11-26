import { podeGerenciar, type Perfil } from "./jwt";

export type LinkNav = { href: string; rotulo: string };

/** Areas restritas por perfil (o backend aplica as mesmas regras nos endpoints). */
export const PERFIS_CLIENTE: readonly Perfil[] = ["Cliente"];
export const PERFIS_GESTAO: readonly Perfil[] = ["Gerente", "Admin"];

const SEGURANCA: LinkNav = { href: "/seguranca", rotulo: "Segurança" };

/**
 * Links do cabecalho de cada perfil; "Segurança" (2FA) para todos os logados. Sem sessao: nenhum
 * (as telas internas exigem login).
 */
export function linksDoPerfil(perfil: Perfil | null | undefined): LinkNav[] {
  if (perfil === "Cliente")
    return [
      { href: "/jogos", rotulo: "Jogos" },
      { href: "/minhas-apostas", rotulo: "Minhas apostas" },
      { href: "/conta", rotulo: "Minha conta" },
      SEGURANCA,
    ];
  if (podeGerenciar(perfil)) return [{ href: "/gerencia", rotulo: "Gerência" }, SEGURANCA];
  return [];
}

/** Para onde vai quem acabou de entrar, ou quem abriu uma rota que o perfil nao pode ver. */
export function rotaInicial(perfil: Perfil | null | undefined): string {
  if (perfil === "Cliente") return "/jogos";
  if (podeGerenciar(perfil)) return "/gerencia";
  return "/login";
}

/** Como mostrar quem fez uma acao. tipo "id" so quando nao ha nada melhor (a tela usa fonte mono). */
export type QuemFez = { texto: string; tipo: "sistema" | "voce" | "email" | "id" };

/** Como as acoes automaticas (fechamento, bloqueio por pendencia vencida) aparecem na tela. */
export const ROTULO_SISTEMA = "Sistema";

/**
 * Quem fez (auditoria, "bloqueado por"): acao automatica (o backend sinaliza com atorSistema /
 * bloqueadoPorSistema) aparece como "Sistema"; o proprio usuario logado como "você"; os outros, pelo
 * e-mail gravado no momento da acao; o id so como ultimo recurso (registros antigos, sem e-mail).
 * Sem id nem e-mail: null.
 */
export function quemFez(
  usuarioId: string | null | undefined,
  email: string | null | undefined,
  eu: string | null | undefined,
  sistema: boolean | null | undefined = false,
): QuemFez | null {
  if (sistema) return { texto: ROTULO_SISTEMA, tipo: "sistema" };
  if (usuarioId && eu && usuarioId === eu) return { texto: "você", tipo: "voce" };
  if (email && email.trim()) return { texto: email.trim(), tipo: "email" };
  if (usuarioId) return { texto: usuarioId, tipo: "id" };
  return null;
}

/** Tela de seguranca (2FA). */
export const ROTA_SEGURANCA = "/seguranca";

/** Para onde vai quem acabou de entrar: Admin sem 2FA vai ativar o 2FA; os demais, a rota do perfil. */
export function destinoAposLogin(perfil: Perfil | null | undefined, deveAtivar2fa: boolean): string {
  return deveAtivar2fa ? ROTA_SEGURANCA : rotaInicial(perfil);
}

/** Enquanto o admin deve ativar o 2FA, qualquer tela interna que nao seja /seguranca leva para la. */
export function precisaIrParaSeguranca(deveAtivar2fa: boolean, pathname: string | null): boolean {
  return deveAtivar2fa && pathname !== ROTA_SEGURANCA;
}
