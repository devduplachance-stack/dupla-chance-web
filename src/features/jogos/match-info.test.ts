import { describe, expect, it } from "vitest";
import { itensMatchInfo } from "./match-info";

const completo = {
  inicio: "2026-12-05T19:00:00Z",
  estadio: "Maracanã",
  cidade: "Rio de Janeiro",
  arbitro: "Wilton Pereira Sampaio",
  arbitroPais: "BRA",
  rodada: "Rodada 32",
};

describe("itensMatchInfo", () => {
  it("com tudo preenchido: data (Brasilia), local, arbitro e rodada", () => {
    expect(itensMatchInfo(completo)).toEqual([
      { tipo: "data", destaque: "sáb., 05/12", resto: "16:00" },
      { tipo: "local", destaque: "Maracanã", resto: "Rio de Janeiro" },
      { tipo: "arbitro", destaque: "Wilton Pereira Sampaio", resto: "BRA" },
      { tipo: "rodada", destaque: "Rodada 32", resto: null },
    ]);
  });

  it("esconde cada item que vier null (ou vazio)", () => {
    const itens = itensMatchInfo({ inicio: completo.inicio, estadio: null, cidade: " ", arbitro: null, rodada: undefined });
    expect(itens.map((i) => i.tipo)).toEqual(["data"]);
  });

  it("so a cidade vira o destaque do local; arbitro sem nacionalidade fica sem o resto", () => {
    const itens = itensMatchInfo({ ...completo, estadio: null, arbitroPais: null });
    expect(itens.find((i) => i.tipo === "local")).toEqual({ tipo: "local", destaque: "Rio de Janeiro", resto: null });
    expect(itens.find((i) => i.tipo === "arbitro")).toEqual({ tipo: "arbitro", destaque: "Wilton Pereira Sampaio", resto: null });
  });

  it("data invalida nao vira item", () => {
    expect(itensMatchInfo({ inicio: "" }).map((i) => i.tipo)).toEqual([]);
  });
});
