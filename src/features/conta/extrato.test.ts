import { describe, expect, it } from "vitest";
import { rotuloLancamento, sentidoLancamento } from "./extrato";

describe("rotuloLancamento", () => {
  it("premio e aposta devolvida tem rotulos distintos", () => {
    expect(rotuloLancamento("Premio")).toBe("Prêmio");
    expect(rotuloLancamento("ApostaDevolvida")).toBe("Aposta devolvida");
  });

  it("os demais tipos da carteira", () => {
    expect(
      ["CreditoLiberado", "Aposta", "Estorno", "AjusteGerente", "ZeragemFechamento"].map(rotuloLancamento),
    ).toEqual(["Crédito liberado", "Aposta", "Estorno", "Ajuste", "Fechamento semanal"]);
  });

  it("tipo desconhecido aparece como veio", () => {
    expect(rotuloLancamento("Bonus")).toBe("Bonus");
  });
});

describe("sentidoLancamento", () => {
  it("negativo e saida; positivo e entrada", () => {
    expect(sentidoLancamento({ valor: -100 })).toBe("saida");
    expect(sentidoLancamento({ valor: 145 })).toBe("entrada");
  });
});
