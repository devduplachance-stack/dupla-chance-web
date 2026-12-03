import { describe, expect, it } from "vitest";
import type { Jogo } from "@/features/jogos/api";
import { maioresOdds, multiplasSugeridas } from "./destaques";

function jogo(id: string, casa: number, empate: number, fora: number, sim: number | null, aberto = true): Jogo {
  const sel = (m: string, c: string, rotulo: string, odd: number | null) => ({
    selecao: `${id}:${m}:${c}`,
    rotulo,
    odd,
    estado: odd === null ? null : "Open",
    versao: 1,
  });
  return {
    jogo: id,
    mandante: `${id}-casa`,
    visitante: `${id}-fora`,
    inicio: "2026-12-04T19:00:00Z",
    status: "Scheduled",
    mercados: [
      {
        mercado: `${id}:1x2`,
        nome: "Resultado final",
        aberto,
        selecoes: [sel("1x2", "casa", `${id}-casa`, casa), sel("1x2", "empate", "Empate", empate), sel("1x2", "fora", `${id}-fora`, fora)],
      },
      {
        mercado: `${id}:ambas_marcam`,
        nome: "Ambas marcam",
        aberto: true,
        selecoes: [sel("ambas_marcam", "sim", "Sim", sim), sel("ambas_marcam", "nao", "Não", 1.8)],
      },
    ],
  };
}

const jogos = [jogo("a", 1.85, 3.4, 4.5, 1.9), jogo("b", 2.1, 3.2, 3.6, 2.0), jogo("c", 2.4, 3.1, 3.0, 1.8), jogo("d", 1.5, 4.0, 6.0, null, false)];

describe("maioresOdds", () => {
  it("pega a maior odd do 1x2 de cada jogo, das maiores para as menores, so com mercado aberto", () => {
    const d = maioresOdds(jogos, 2);
    expect(d.map((x) => x.selecao.selecao)).toEqual(["a:1x2:fora", "b:1x2:fora"]);
  });
});

describe("multiplasSugeridas", () => {
  it("monta multiplas com uma perna por jogo e a odd total como produto", () => {
    const [favoritos, ambas] = multiplasSugeridas(jogos);

    expect(favoritos.titulo).toBe("Favoritos");
    expect(favoritos.pernas.map((p) => p.selecao)).toEqual(["a:1x2:casa", "b:1x2:casa", "c:1x2:casa"]);
    expect(new Set(favoritos.pernas.map((p) => p.jogo)).size).toBe(3);
    expect(favoritos.oddTotal).toBeCloseTo(1.85 * 2.1 * 2.4);

    // "d" tem o Sim sem preco: fica de fora.
    expect(ambas.pernas.map((p) => p.selecao)).toEqual(["c:ambas_marcam:sim", "a:ambas_marcam:sim", "b:ambas_marcam:sim"]);
  });

  it("nao sugere multipla com menos de duas pernas", () => {
    expect(multiplasSugeridas([jogos[0]])).toEqual([]);
  });
});
