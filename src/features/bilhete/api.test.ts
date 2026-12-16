import { describe, expect, it } from "vitest";
import type { SelecaoBilhete } from "@/store/bilhete";
import { montarAposta } from "./api";

const flaCasa: SelecaoBilhete = {
  jogo: "fla-cor",
  mercado: "fla-cor:1x2",
  selecao: "fla-cor:1x2:casa",
  odd: 1.85,
  versao: 3,
  descricaoJogo: "Flamengo x Corinthians",
  nomeMercado: "Resultado final",
  rotulo: "Flamengo",
};

describe("montarAposta", () => {
  it("monta o corpo de POST /api/apostas com o cliente, o tipo e a odd que o cliente viu", () => {
    expect(
      montarAposta({ clienteId: "c-1", tipo: "Simples", selecoes: [flaCasa], valor: 25, requestId: "r-1" }),
    ).toEqual({
      requestId: "r-1",
      clienteId: "c-1",
      tipo: "Simples",
      valor: 25,
      selecoes: [{ evento: "fla-cor", mercado: "fla-cor:1x2", selecao: "fla-cor:1x2:casa", odd: 1.85, versao: 3 }],
    });
  });

  it("bloco same-game vai com a chave do bloco e a odd combinada vista; tipo automatico pelas pernas", () => {
    const flaBtts: SelecaoBilhete = { ...flaCasa, mercado: "fla-cor:ambas_marcam", selecao: "fla-cor:ambas_marcam:sim", odd: 1.9, sameGame: true };
    const palFora: SelecaoBilhete = { ...flaCasa, jogo: "pal-sao", mercado: "pal-sao:1x2", selecao: "pal-sao:1x2:fora", odd: 3.2 };
    const req = montarAposta({
      clienteId: "c-1",
      selecoes: [{ ...flaCasa, sameGame: true }, flaBtts, palFora],
      valor: 10,
      requestId: "r-2",
      oddsBlocos: new Map([["fla-cor", 3.05]]),
    });
    expect(req.tipo).toBe("Multipla");
    expect(req.selecoes).toEqual([
      { evento: "fla-cor", mercado: "fla-cor:1x2", selecao: "fla-cor:1x2:casa", odd: 1.85, versao: 3, bloco: "fla-cor", oddBloco: 3.05 },
      { evento: "fla-cor", mercado: "fla-cor:ambas_marcam", selecao: "fla-cor:ambas_marcam:sim", odd: 1.9, versao: 3, bloco: "fla-cor", oddBloco: 3.05 },
      { evento: "pal-sao", mercado: "pal-sao:1x2", selecao: "pal-sao:1x2:fora", odd: 3.2, versao: 3 },
    ]);
    // So o bloco: uma perna = Simples.
    expect(montarAposta({ clienteId: "c-1", selecoes: [{ ...flaCasa, sameGame: true }, flaBtts], valor: 10, requestId: "r-3" }).tipo).toBe("Simples");
  });

  it("Oferta da casa (turbinada): o bloco same-game vai com o id e a odd combinada da oferta", () => {
    const oferta = { id: "tb-1", oddBloco: 6.52, oddBlocoOriginal: 5.67, tipo: "turbinada" as const };
    const btts: SelecaoBilhete = { ...flaCasa, mercado: "fla-cor:ambas_marcam", selecao: "fla-cor:ambas_marcam:sim", odd: 1.9 };
    const selecoes = [flaCasa, btts].map((s) => ({ ...s, sameGame: true, turbinada: oferta }));
    const req = montarAposta({ clienteId: "c-1", selecoes, valor: 10, requestId: "r-t", oddsBlocos: new Map([["fla-cor", 6.52]]) });
    expect(req.turbinada).toBe("tb-1");
    expect(req.tipo).toBe("Simples");
    expect(req.selecoes?.every((s) => s.bloco === "fla-cor" && s.oddBloco === 6.52)).toBe(true);
  });

  it("Oferta misturada com outra selecao: nao envia o id", () => {
    const oferta = { id: "tb-1", oddBloco: 6.52, oddBlocoOriginal: 5.67, tipo: "turbinada" as const };
    const turbo = { ...flaCasa, sameGame: true, turbinada: oferta };
    const outra: SelecaoBilhete = { ...flaCasa, jogo: "pal-sao", mercado: "pal-sao:1x2", selecao: "pal-sao:1x2:fora", odd: 3.2 };
    expect("turbinada" in montarAposta({ clienteId: "c-1", selecoes: [turbo, outra], valor: 10, requestId: "r-m" })).toBe(false);
  });
});
