import { describe, expect, it } from "vitest";
import { landingSchema, resultadoBuscaSchema } from "./api";
import { hrefResultado, moverAtivo } from "./busca";

describe("busca do topo", () => {
  it("jogo leva a pagina do jogo; liga, a pagina da liga (ids escapados)", () => {
    expect(hrefResultado({ tipo: "jogo", id: "fla-cor" })).toBe("/jogo/fla-cor");
    expect(hrefResultado({ tipo: "liga", id: "soccer_epl" })).toBe("/liga/soccer_epl");
    expect(hrefResultado({ tipo: "liga", id: "liga:Brasil|Copa do Brasil" })).toBe("/liga/liga%3ABrasil%7CCopa%20do%20Brasil");
  });

  it("as setas circulam pela lista; sem resultados, nada ativo", () => {
    expect(moverAtivo(-1, 3, 1)).toBe(0);
    expect(moverAtivo(-1, 3, -1)).toBe(2);
    expect(moverAtivo(2, 3, 1)).toBe(0);
    expect(moverAtivo(0, 3, -1)).toBe(2);
    expect(moverAtivo(1, 0, 1)).toBe(-1);
  });

  it("o zod aceita o resultado e a landing do backend", () => {
    expect(
      resultadoBuscaSchema.parse({ tipo: "jogo", id: "fla-cor", titulo: "Flamengo x Corinthians", subtitulo: "Brasileirão", inicio: "2026-12-16T22:00:00Z", esporte: "futebol" }).id,
    ).toBe("fla-cor");
    const landing = landingSchema.parse({
      esporte: "futebol",
      quantidade: 8,
      ligasPopulares: [{ id: "soccer_epl", nome: "Premier League", pais: "Inglaterra", logoUrl: null, esporte: "futebol", quantidade: 2 }],
      turbinadas: [],
      destaque: ["ars-che"],
      aoVivo: 0,
    });
    expect(landing.ligasPopulares[0].id).toBe("soccer_epl");
  });
});
