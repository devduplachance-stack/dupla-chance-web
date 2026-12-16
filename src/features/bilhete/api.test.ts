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

  it("Odd Turbinada: com o bilhete igual a oferta, envia o id e a odd turbinada", () => {
    const turbo = { ...flaCasa, odd: 2.12, turbinada: { id: "tb-1", oddOriginal: 1.85 } };
    const req = montarAposta({ clienteId: "c-1", selecoes: [turbo], valor: 10, requestId: "r-t" });
    expect(req.turbinada).toBe("tb-1");
    expect(req.selecoes?.[0].odd).toBe(2.12);
  });

  it("Odd Turbinada misturada com outra selecao: nao envia o id", () => {
    const turbo = { ...flaCasa, odd: 2.12, turbinada: { id: "tb-1", oddOriginal: 1.85 } };
    const outra: SelecaoBilhete = { ...flaCasa, jogo: "pal-sao", mercado: "pal-sao:1x2", selecao: "pal-sao:1x2:fora", odd: 3.2 };
    expect("turbinada" in montarAposta({ clienteId: "c-1", selecoes: [turbo, outra], valor: 10, requestId: "r-m" })).toBe(false);
  });
});
