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
});
