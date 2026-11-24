import { describe, expect, it } from "vitest";
import { descricoesPorSelecao, type Jogo } from "./api";

const jogos: Jogo[] = [
  {
    jogo: "fla-cor",
    mandante: "Flamengo",
    visitante: "Corinthians",
    inicio: "2026-11-28T19:00:00Z",
    status: "Scheduled",
    mercados: [
      {
        mercado: "fla-cor:1x2",
        nome: "Resultado final",
        aberto: true,
        selecoes: [
          { selecao: "fla-cor:1x2:casa", rotulo: "Flamengo", odd: 1.85, estado: "Open", versao: 1 },
          { selecao: "fla-cor:1x2:empate", rotulo: "Empate", odd: 3.4, estado: "Open", versao: 1 },
        ],
      },
      {
        mercado: "fla-cor:ambas_marcam",
        nome: "Ambas marcam",
        aberto: false,
        selecoes: [{ selecao: "fla-cor:ambas_marcam:sim", rotulo: "Sim", odd: null, estado: null, versao: null }],
      },
    ],
  },
];

describe("descricoesPorSelecao", () => {
  it("da a cada selecao do book o rotulo, o mercado e o jogo", () => {
    const d = descricoesPorSelecao(jogos);

    expect(d.get("fla-cor:1x2:casa")).toEqual({
      rotulo: "Flamengo",
      nomeMercado: "Resultado final",
      descricaoJogo: "Flamengo x Corinthians",
    });
    expect(d.get("fla-cor:1x2:empate")?.rotulo).toBe("Empate");
  });

  it("inclui selecoes de mercado fechado ou sem preco (o bilhete antigo ainda precisa do nome)", () => {
    expect(descricoesPorSelecao(jogos).get("fla-cor:ambas_marcam:sim")?.nomeMercado).toBe("Ambas marcam");
  });

  it("selecao fora do book nao tem descricao", () => {
    expect(descricoesPorSelecao(jogos).get("pal-sao:1x2:fora")).toBeUndefined();
  });
});
