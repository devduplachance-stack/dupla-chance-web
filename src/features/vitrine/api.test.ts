import { describe, expect, it } from "vitest";
import { pernasDoBilhete } from "@/store/bilhete";
import { pernasDaTurbinada, vitrineSchema, type OfertaTurbinada } from "./api";

const perna = (selecao: string, mercado: string, odd: number) => ({
  jogo: "ars-che",
  mercado,
  selecao,
  rotulo: selecao,
  nomeMercado: mercado,
  descricaoJogo: "Arsenal x Chelsea",
  oddOriginal: odd,
  oddTurbinada: odd,
  versao: 3,
});

const oferta = (fator: number): OfertaTurbinada => ({
  id: fator > 1 ? "tb-1" : "sg-1",
  titulo: "Arsenal x Chelsea",
  criterio: "Arsenal vence + Ambas marcam",
  oddOriginal: 5.65,
  oddTurbinada: fator > 1 ? 6.5 : 5.65,
  fator,
  valorMaximo: 7692.3,
  jogo: "ars-che",
  pernas: [perna("ars-che:1x2:casa", "ars-che:1x2", 2.05), perna("ars-che:ambas_marcam:sim", "ars-che:ambas_marcam", 1.85)],
});

describe("ofertas same-game da vitrine (turbinada e sugerida)", () => {
  it("as pernas viram UM bloco same-game do jogo, com a odd da oferta (as pernas seguem na odd do book)", () => {
    const pernas = pernasDaTurbinada(oferta(1.15));
    expect(pernas.every((p) => p.sameGame && p.jogo === "ars-che")).toBe(true);
    expect(pernas.map((p) => p.odd)).toEqual([2.05, 1.85]);
    expect(pernas[0].turbinada).toEqual({ id: "tb-1", oddBloco: 6.5, oddBlocoOriginal: 5.65 });
    expect(pernasDoBilhete(pernas)).toHaveLength(1);
  });

  it("a aposta sugerida (preco normal do Criar aposta) entra como bloco comum, sem id de oferta", () => {
    const pernas = pernasDaTurbinada(oferta(1));
    expect(pernas.every((p) => p.sameGame && p.turbinada === undefined)).toBe(true);
    expect(pernasDoBilhete(pernas)).toHaveLength(1);
  });

  it("valida a resposta de GET /api/vitrine", () => {
    expect(vitrineSchema.parse({ ligasPrincipais: ["soccer_epl"], turbinadas: [oferta(1.15)] }).turbinadas[0].pernas).toHaveLength(2);
  });
});
