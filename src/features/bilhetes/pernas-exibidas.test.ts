import { describe, expect, it } from "vitest";
import type { BilheteSelecaoResposta } from "@/lib/api/tipos";
import { pernasExibidas } from "./apresentacao";

function sel(selecao: string, extra: Partial<BilheteSelecaoResposta> = {}): BilheteSelecaoResposta {
  const [jogo] = selecao.split(":");
  return { selecao, mercado: selecao.slice(0, selecao.lastIndexOf(":")), jogo, odd: 1, aguardandoManual: false, ...extra };
}

describe("Minhas apostas: bloco same-game agrupado", () => {
  it("junta as selecoes do mesmo bloco numa perna com a odd combinada, na posicao da primeira", () => {
    const pernas = pernasExibidas([
      sel("fla:1x2:casa", { pernaSameGame: 1, oddPerna: 3.45, mandante: "Flamengo", visitante: "Corinthians" }),
      sel("pal:1x2:casa", { odd: 1.8 }),
      sel("fla:total_gols_2.5:mais", { pernaSameGame: 1, oddPerna: 3.45 }),
      sel("san:placar_exato:2-1", { pernaSameGame: 2, oddPerna: 9.5 }),
    ]);
    expect(pernas.map((p) => p.tipo)).toEqual(["bloco", "simples", "bloco"]);
    const b = pernas[0];
    if (b.tipo !== "bloco") throw new Error();
    expect(b.odd).toBe(3.45);
    expect(b.descricaoJogo).toBe("Flamengo x Corinthians");
    expect(b.selecoes.map((s) => s.selecao)).toEqual(["fla:1x2:casa", "fla:total_gols_2.5:mais"]);
  });

  it("bilhete sem bloco fica como antes (uma perna por selecao)", () => {
    const pernas = pernasExibidas([sel("a:1x2:casa"), sel("b:1x2:fora", { pernaSameGame: null })]);
    expect(pernas.every((p) => p.tipo === "simples")).toBe(true);
  });
});

describe("Minhas apostas: bilhete Criar aposta agrupado", () => {
  it("o bilhete Criar aposta (sem bloco marcado) vira UM bloco com a odd do bilhete", async () => {
    const { pernasDoBilhete } = await import("./apresentacao");
    const pernas = pernasDoBilhete({
      tipo: "CriarAposta",
      oddTotal: 4.2,
      selecoes: [
        sel("fla:1x2:casa", { odd: 1.9, mandante: "Flamengo", visitante: "Corinthians" }),
        sel("fla:ambas:sim", { odd: 1.8 }),
      ],
    });
    expect(pernas).toHaveLength(1);
    const b = pernas[0];
    if (b.tipo !== "bloco") throw new Error();
    expect(b.odd).toBe(4.2);
    expect(b.descricaoJogo).toBe("Flamengo x Corinthians");
    expect(b.selecoes).toHaveLength(2);
  });

  it("simples e multipla seguem pelas marcas de bloco", async () => {
    const { pernasDoBilhete } = await import("./apresentacao");
    const pernas = pernasDoBilhete({ tipo: "Multipla", oddTotal: 3, selecoes: [sel("a:1x2:casa"), sel("b:1x2:fora")] });
    expect(pernas.map((p) => p.tipo)).toEqual(["simples", "simples"]);
  });
});
