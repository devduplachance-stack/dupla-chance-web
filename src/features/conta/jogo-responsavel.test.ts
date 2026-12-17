import { describe, expect, it } from "vitest";
import type { JogoResponsavelResposta } from "@/lib/api/tipos";
import { corpoLimites, descreverPendente, lerValorLimite, rotuloPeriodoPerda, textoDoLimite } from "./jogo-responsavel";

describe("lerValorLimite", () => {
  it.each([
    ["50", 50],
    ["50,5", 50.5],
    ["1.234,56", 1234.56],
    ["R$ 20", 20],
    ["  ", null],
    ["", null],
  ])("%j -> %j", (texto, valor) => expect(lerValorLimite(texto)).toBe(valor));

  it.each(["0", "-5", "abc", "1,234", "10,999", "12.34"])("%j e invalido", (texto) =>
    expect(lerValorLimite(texto)).toBeUndefined(),
  );
});

describe("corpoLimites", () => {
  it("monta o corpo do PUT com vazio = sem limite", () => {
    expect(corpoLimites("50", "", 7)).toEqual({ limitePorAposta: 50, limitePerda: null, periodoPerdaDias: 7 });
  });
  it("valor invalido nao envia", () => expect(corpoLimites("x", "10", 1)).toBeNull());
});

describe("textos", () => {
  it("formata o campo e o periodo", () => {
    expect(textoDoLimite(20)).toBe("20,00");
    expect(textoDoLimite(null)).toBe("");
    expect(rotuloPeriodoPerda(30)).toBe("por mês");
  });

  it("descreve o afrouxamento pendente", () => {
    const estado = {
      autoexcluido: false,
      limitePorAposta: 20,
      limitePerda: 100,
      periodoPerdaDias: 7,
      perdaNoPeriodo: 0,
      pendente: {
        limitePorAposta: null,
        removerLimitePorAposta: true,
        limitePerda: 300,
        removerLimitePerda: false,
        periodoPerdaDias: 30,
        vigoraEm: "2026-12-17T15:00:00Z",
      },
    } as JogoResponsavelResposta;
    const frases = descreverPendente(estado, () => "17/12, 12:00");
    expect(frases[0]).toBe("O limite por aposta será removido em 17/12, 12:00.");
    expect(frases[1]).toMatch(/^O limite de perda passa a R\$\s300,00 por mês em 17\/12, 12:00\.$/);
  });
});
