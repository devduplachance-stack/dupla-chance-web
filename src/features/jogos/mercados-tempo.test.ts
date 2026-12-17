import { describe, expect, it } from "vitest";
import type { Mercado } from "./api";
import { categoriasDoTipo, montarBlocos } from "./blocos-mercado";

function mercado(tipo: string, nome: string, ops: [string, string][]): Mercado {
  return {
    mercado: `j:${tipo}`,
    nome,
    aberto: true,
    selecoes: ops.map(([op, rotulo]) => ({ selecao: `j:${tipo}:${op}`, rotulo, odd: 1.9, estado: "Open", versao: 1 })),
  };
}

const maisMenos = (l: string): [string, string][] => [
  ["mais", `Mais de ${l}`],
  ["menos", `Menos de ${l}`],
];

describe("mercados de tempo e combinados do modelo", () => {
  it("tempos_* e os de 1o/2o tempo caem na categoria Tempo; 1x2 + total em Gols", () => {
    for (const t of [
      "tempos_gol_em_ambos",
      "tempos_mais_gols",
      "tempos_menos_1.5_ambos",
      "primeiro_tempo_dupla_chance",
      "segundo_tempo_par_impar",
    ])
      expect(categoriasDoTipo(t)).toEqual(["tempo"]);
    expect(categoriasDoTipo("resultado_total_2.5")).toEqual(["gols"]);
  });

  it("total do time no 1o tempo nao se mistura com o total do 1o tempo", () => {
    const blocos = montarBlocos({ jogo: "j", esporte: "futebol" }, [
      mercado("primeiro_tempo_total_0.5", "Total de gols do 1º tempo 0.5", maisMenos("0.5")),
      mercado("primeiro_tempo_total_1.5", "Total de gols do 1º tempo 1.5", maisMenos("1.5")),
      mercado("primeiro_tempo_total_casa_0.5", "Total de gols Arsenal no 1º tempo 0.5", maisMenos("0.5")),
      mercado("primeiro_tempo_total_casa_1.5", "Total de gols Arsenal no 1º tempo 1.5", maisMenos("1.5")),
      mercado("primeiro_tempo_total_fora_0.5", "Total de gols Chelsea no 1º tempo 0.5", maisMenos("0.5")),
      mercado("resultado_total_2.5", "Resultado + total de gols 2.5", [["casa_mais", "Arsenal & Mais de 2.5"]]),
      mercado("resultado_total_3.5", "Resultado + total de gols 3.5", [["casa_mais", "Arsenal & Mais de 3.5"]]),
    ]);
    expect(blocos.map((b) => [b.titulo, b.tipo === "linhas" ? b.linhas.map((l) => l.linha) : null])).toEqual([
      ["Total de gols do 1º tempo", [0.5, 1.5]],
      ["Total de gols Arsenal no 1º tempo", [0.5, 1.5]],
      ["Total de gols Chelsea no 1º tempo", [0.5]],
      ["Resultado + total de gols", [2.5, 3.5]],
    ]);
  });
});
