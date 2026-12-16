import { describe, expect, it } from "vitest";
import type { Jogo, Mercado } from "./api";
import {
  categoriasDoJogo,
  categoriasDoTipo,
  linhaPadrao,
  mercadoNaCategoria,
  montarBlocos,
  rotuloComLinha,
  rotuloLinha,
  tipoDoMercado,
} from "./blocos-mercado";

function mercado(tipo: string, nome: string, ops: [string, string, number | null][]): Mercado {
  return {
    mercado: `j:${tipo}`,
    nome,
    aberto: true,
    selecoes: ops.map(([op, rotulo, odd]) => ({ selecao: `j:${tipo}:${op}`, rotulo, odd, estado: "Open", versao: 1 })),
  };
}

const ml = mercado("1x2", "Resultado final", [["casa", "Fortaleza", 2.1], ["empate", "Empate", 3.3], ["fora", "Ceará", 3.6]]);
const dc = mercado("dupla_chance", "Dupla chance", [["1x", "Fortaleza ou empate", 1.3], ["12", "Fortaleza ou Ceará", 1.33], ["x2", "Empate ou Ceará", 1.7]]);
const btts = mercado("ambas_marcam", "Ambas marcam", [["sim", "Sim", 1.9], ["nao", "Não", 1.85]]);
const t15 = mercado("total_gols_1.5", "Total de gols 1.5", [["mais", "Mais de 1.5", 1.3], ["menos", "Menos de 1.5", 3.4]]);
const t25 = mercado("total_gols_2.5", "Total de gols 2.5", [["mais", "Mais de 2.5", 1.95], ["menos", "Menos de 2.5", 1.85]]);
const t35 = mercado("total_gols_3.5", "Total de gols 3.5", [["mais", "Mais de 3.5", 3.1], ["menos", "Menos de 3.5", 1.36]]);
const h075 = mercado("handicap_-0.75", "Handicap (Fortaleza -0.75)", [["casa", "Fortaleza -0.75", 2.05], ["fora", "Ceará +0.75", 1.8]]);
const h025 = mercado("handicap_-0.25", "Handicap (Fortaleza -0.25)", [["casa", "Fortaleza -0.25", 1.75], ["fora", "Ceará +0.25", 2.1]]);
const esc = mercado("escanteios_total_9.5", "Total de escanteios 9.5", [["mais", "Mais de 9.5", 1.9], ["menos", "Menos de 9.5", 1.9]]);
const car = mercado("cartoes_total_4.5", "Total de cartões 4.5", [["mais", "Mais de 4.5", 1.9], ["menos", "Menos de 4.5", 1.9]]);

const jogo = (mercados: Mercado[], esporte = "futebol"): Pick<Jogo, "jogo" | "mercados" | "esporte"> => ({ jogo: "j", mercados, esporte });
const todos = [ml, t15, dc, t25, btts, t35, h075, h025, esc, car];

describe("categorias", () => {
  it("Populares = 1x2 + Dupla Chance + Over/Under 2.5 + Ambas Marcam", () => {
    const pop = todos.filter((m) => mercadoNaCategoria(tipoDoMercado("j", m.mercado), "populares")).map((m) => m.mercado);
    expect(pop).toEqual(["j:1x2", "j:dupla_chance", "j:total_gols_2.5", "j:ambas_marcam"]);
  });

  it("mapeia gols, asiaticos, escanteios, cartoes, jogadores e tempo", () => {
    expect(categoriasDoTipo("total_gols_3.5")).toEqual(["gols"]);
    expect(categoriasDoTipo("handicap_-0.75")).toEqual(["asiaticos"]);
    expect(categoriasDoTipo("escanteios_handicap_-1.5")).toEqual(["escanteios"]);
    expect(categoriasDoTipo("cartoes_total_4.5")).toEqual(["cartoes"]);
    expect(categoriasDoTipo("prop_lebron-james-points_25.5")).toEqual(["jogadores"]);
    expect(categoriasDoTipo("1t_total_gols_0.5")).toEqual(["tempo"]);
    expect(mercadoNaCategoria("handicap_games_-2.5", "todos")).toBe(true);
  });

  it("esconde categorias vazias (Todos sempre)", () => {
    expect(categoriasDoJogo(jogo(todos))).toEqual(["todos", "populares", "gols", "asiaticos", "escanteios", "cartoes"]);
    expect(categoriasDoJogo(jogo([]))).toEqual(["todos"]);
  });
});

describe("montarBlocos", () => {
  it("total de gols vira UM bloco com as linhas do feed e 2.5 por padrao", () => {
    const blocos = montarBlocos(jogo(todos), todos);
    expect(blocos.map((b) => b.titulo)).toEqual([
      "Resultado final",
      "Total de Gols",
      "Dupla chance",
      "Ambas marcam",
      "Handicap Asiático",
      "Total de escanteios",
      "Total de cartões (pontos)",
    ]);
    const gols = blocos[1];
    expect(gols.tipo).toBe("linhas");
    if (gols.tipo !== "linhas") return;
    expect(gols.linhas.map((l) => l.linha)).toEqual([1.5, 2.5, 3.5]);
    expect(gols.padrao).toBe(2.5);
  });

  it("handicap: titulo sem parenteses, linhas em ordem e padrao na mais equilibrada", () => {
    const h = montarBlocos(jogo(todos), todos).find((b) => b.titulo === "Handicap Asiático");
    expect(h?.tipo).toBe("linhas");
    if (h?.tipo !== "linhas") return;
    expect(h.linhas.map((l) => l.linha)).toEqual([-0.75, -0.25]);
    expect(h.padrao).toBe(-0.75); // 2.05 x 1.80 (diferenca 0.25) e mais equilibrada que 1.75 x 2.10 (0.35)
  });

  it("Populares mostra o Total de Gols so com a linha 2.5", () => {
    const pop = todos.filter((m) => mercadoNaCategoria(tipoDoMercado("j", m.mercado), "populares"));
    const gols = montarBlocos(jogo(pop), pop).find((b) => b.titulo === "Total de Gols");
    expect(gols?.tipo === "linhas" && gols.linhas.map((l) => l.linha)).toEqual([2.5]);
  });

  it("handicap fora do futebol fica so 'Handicap'", () => {
    const nba = mercado("handicap_-2.5", "Handicap (Lakers -2.5)", [["casa", "Lakers -2.5", 1.9], ["fora", "Celtics +2.5", 1.9]]);
    expect(montarBlocos(jogo([nba], "basquete"), [nba])[0].titulo).toBe("Handicap");
  });
});

describe("linhas", () => {
  it("padrao sem principal: a mais equilibrada; sem odds, a do meio", () => {
    expect(linhaPadrao(null, [{ linha: -1, mercado: h075 }, { linha: 0, mercado: h025 }])).toBe(-1);
    const semOdd = mercado("handicap_0", "H", [["casa", "A", null], ["fora", "B", null]]);
    expect(linhaPadrao(null, [-1, 0, 1].map((linha) => ({ linha, mercado: semOdd })))).toBe(0);
  });

  it("rotulo do chip e da opcao com a linha", () => {
    expect(rotuloLinha(2.5, false)).toBe("2.5");
    expect(rotuloLinha(0.75, true)).toBe("+0.75");
    expect(rotuloLinha(-0.75, true)).toBe("-0.75");
    expect(rotuloComLinha(h075.selecoes[0], -0.75)).toBe("Fortaleza -0.75");
    expect(rotuloComLinha({ selecao: "j:handicap_-0.75:fora", rotulo: "Ceará", odd: 1.8, estado: "Open", versao: 1 }, -0.75)).toBe(
      "Ceará +0.75",
    );
  });
});
