import { describe, expect, it } from "vitest";
import { corDoStatus, maisRecentesPrimeiro, premioDoBilhete, rotuloDoTipo } from "./apresentacao";

describe("corDoStatus", () => {
  it("Aberto azul, Ganho verde, Perdido vermelho", () => {
    expect(corDoStatus("Aberto")).toContain("sky");
    expect(corDoStatus("Ganho")).toContain("emerald");
    expect(corDoStatus("Perdido")).toContain("rose");
  });

  it("status desconhecido fica neutro", () => {
    expect(corDoStatus("Cancelado")).toBe("bg-muted text-muted-foreground");
  });
});

describe("rotuloDoTipo", () => {
  it("acentua Multipla e mantem Simples", () => {
    expect(rotuloDoTipo("Multipla")).toBe("Múltipla");
    expect(rotuloDoTipo("Simples")).toBe("Simples");
  });
});

describe("premioDoBilhete", () => {
  it("Aberto: premio potencial", () => {
    expect(premioDoBilhete({ status: "Aberto", premioPotencial: 92.5 })).toEqual({ rotulo: "Prêmio potencial", valor: 92.5 });
  });

  it("Ganho: premio creditado", () => {
    expect(premioDoBilhete({ status: "Ganho", premioPotencial: 92.5 })).toEqual({ rotulo: "Prêmio creditado", valor: 92.5 });
  });

  it("Perdido: sem premio", () => {
    expect(premioDoBilhete({ status: "Perdido", premioPotencial: 92.5 })).toEqual({ rotulo: "Prêmio", valor: null });
  });
});

describe("maisRecentesPrimeiro", () => {
  it("ordena pelo criadoEm, do mais recente ao mais antigo, sem alterar a entrada", () => {
    const entrada = [
      { id: "a", criadoEm: "2026-11-24T10:00:00Z" },
      { id: "b", criadoEm: "2026-11-24T12:00:00Z" },
      { id: "c", criadoEm: "2026-11-23T09:00:00Z" },
    ];
    expect(maisRecentesPrimeiro(entrada).map((b) => b.id)).toEqual(["b", "a", "c"]);
    expect(entrada.map((b) => b.id)).toEqual(["a", "b", "c"]);
  });
});
