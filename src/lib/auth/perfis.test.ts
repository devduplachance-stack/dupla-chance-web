import { describe, expect, it } from "vitest";
import { linksDoPerfil, quemFez, rotaInicial } from "./perfis";

describe("linksDoPerfil", () => {
  it("Cliente: Jogos, Minhas apostas, Minha conta, Segurança", () => {
    expect(linksDoPerfil("Cliente").map((l) => l.rotulo)).toEqual(["Jogos", "Minhas apostas", "Minha conta", "Segurança"]);
  });

  it.each(["Gerente", "Admin"] as const)("%s: Gerência e Segurança", (perfil) => {
    expect(linksDoPerfil(perfil)).toEqual([
      { href: "/gerencia", rotulo: "Gerência" },
      { href: "/seguranca", rotulo: "Segurança" },
    ]);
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

describe("quemFez (e-mail -> você -> id)", () => {
  const EU = "7f120793-45de-4488-8877-b059e96703bb";
  const OUTRO = "1b2c3d4e-0000-4000-8000-000000000002";

  it("outro usuario com e-mail: o e-mail", () => {
    expect(quemFez(OUTRO, "admin@duplachance.dev", EU)).toEqual({ texto: "admin@duplachance.dev", tipo: "email" });
  });

  it("o proprio usuario logado: 'você', mesmo havendo e-mail", () => {
    expect(quemFez(EU, "gerente@duplachance.dev", EU)).toEqual({ texto: "você", tipo: "voce" });
    expect(quemFez(EU, null, EU)).toEqual({ texto: "você", tipo: "voce" });
  });

  it("sem e-mail (registro antigo): o id, como ultimo recurso", () => {
    expect(quemFez(OUTRO, null, EU)).toEqual({ texto: OUTRO, tipo: "id" });
    expect(quemFez(OUTRO, "   ", EU)).toEqual({ texto: OUTRO, tipo: "id" });
  });

  it("sem usuario logado conhecido: nunca 'você'", () => {
    expect(quemFez(OUTRO, "admin@duplachance.dev", undefined)).toEqual({ texto: "admin@duplachance.dev", tipo: "email" });
  });

  it("sem id nem e-mail: null", () => {
    expect(quemFez(null, null, EU)).toBeNull();
  });
});

describe("quemFez com o Sistema", () => {
  it("o id fixo do Sistema aparece como 'Sistema', antes do e-mail", () => {
    expect(quemFez("5157e3a0-0000-4000-8000-000000000001", "sistema@duplachance", "outro")).toEqual({
      texto: "Sistema",
      tipo: "sistema",
    });
    expect(quemFez("5157E3A0-0000-4000-8000-000000000001", null, undefined)?.texto).toBe("Sistema");
  });
});
