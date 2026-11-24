import { describe, expect, it } from "vitest";
import { linksDoPerfil, rotaInicial } from "./perfis";

describe("linksDoPerfil", () => {
  it("Cliente: Jogos, Minhas apostas, Minha conta", () => {
    expect(linksDoPerfil("Cliente").map((l) => l.rotulo)).toEqual(["Jogos", "Minhas apostas", "Minha conta"]);
  });

  it.each(["Gerente", "Admin"] as const)("%s: so Gerência", (perfil) => {
    expect(linksDoPerfil(perfil)).toEqual([{ href: "/gerencia", rotulo: "Gerência" }]);
  });

  it("sem sessao: nenhum link", () => {
    expect(linksDoPerfil(null)).toEqual([]);
  });
});

describe("rotaInicial", () => {
  it("Cliente vai para /jogos; Gerente e Admin para /gerencia; sem sessao para /login", () => {
    expect(rotaInicial("Cliente")).toBe("/jogos");
    expect(rotaInicial("Gerente")).toBe("/gerencia");
    expect(rotaInicial("Admin")).toBe("/gerencia");
    expect(rotaInicial(undefined)).toBe("/login");
  });
});
