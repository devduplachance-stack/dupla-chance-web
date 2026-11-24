import { podeGerenciar, type Perfil } from "./jwt";

export type LinkNav = { href: string; rotulo: string };

/** Areas restritas por perfil (o backend aplica as mesmas regras nos endpoints). */
export const PERFIS_CLIENTE: readonly Perfil[] = ["Cliente"];
export const PERFIS_GESTAO: readonly Perfil[] = ["Gerente", "Admin"];

/** Links do cabecalho de cada perfil. Sem sessao: nenhum (as telas internas exigem login). */
export function linksDoPerfil(perfil: Perfil | null | undefined): LinkNav[] {
  if (perfil === "Cliente")
    return [
      { href: "/jogos", rotulo: "Jogos" },
      { href: "/minhas-apostas", rotulo: "Minhas apostas" },
      { href: "/conta", rotulo: "Minha conta" },
    ];
  if (podeGerenciar(perfil)) return [{ href: "/gerencia", rotulo: "Gerência" }];
  return [];
}

/** Para onde vai quem acabou de entrar, ou quem abriu uma rota que o perfil nao pode ver. */
export function rotaInicial(perfil: Perfil | null | undefined): string {
  if (perfil === "Cliente") return "/jogos";
  if (podeGerenciar(perfil)) return "/gerencia";
  return "/login";
}
