import { describe, expect, it } from "vitest";
import type { Jogo } from "@/features/jogos/api";
import {
  alternarPerna,
  assinaturaPrecos,
  idPlacarExato,
  mercadoCoberto,
  mercadosCobertos,
  montarApostaCriarAposta,
  podeCriarAposta,
  type PernaCriarAposta,
} from "./regras";

function jogo(parcial: Partial<Jogo> = {}): Jogo {
  const mercado = (tipo: string, ops: [string, number][], aberto = true) => ({
    mercado: `fla-cor:${tipo}`,
    nome: tipo,
    aberto,
    selecoes: ops.map(([op, odd]) => ({ selecao: `fla-cor:${tipo}:${op}`, rotulo: op, odd, estado: "Open", versao: 1 })),
  });
  return {
    jogo: "fla-cor",
    mandante: "Flamengo",
    visitante: "Corinthians",
    inicio: "2026-12-20T20:00:00Z",
    status: "Scheduled",
    esporte: "futebol",
    mercados: [
      mercado("1x2", [["casa", 1.9], ["empate", 3.4], ["fora", 4.2]]),
      mercado("total_gols_2.5", [["mais", 1.95], ["menos", 1.85]]),
      mercado("handicap_-0.75", [["casa", 2.1], ["fora", 1.7]]),
      mercado("escanteios_9.5", [["mais", 1.9], ["menos", 1.9]]),
      mercado("ambas_marcam", [["sim", 1.8], ["nao", 2.0]], false),
    ],
    ...parcial,
  };
}

const perna = (selecao: string, mercado = selecao.slice(0, selecao.lastIndexOf(":"))): PernaCriarAposta => ({
  selecao,
  mercado,
  descricao: selecao,
});

describe("mercadoCoberto", () => {
  it("aceita resultado, total de gols e handicap de linha inteira ou .5, e ambas marcam", () => {
    expect(mercadoCoberto("fla-cor", "fla-cor:1x2")).toBe(true);
    expect(mercadoCoberto("fla-cor", "fla-cor:total_gols_2.5")).toBe(true);
    expect(mercadoCoberto("fla-cor", "fla-cor:total_gols_3")).toBe(true);
    expect(mercadoCoberto("fla-cor", "fla-cor:handicap_-1")).toBe(true);
    expect(mercadoCoberto("fla-cor", "fla-cor:handicap_-1.5")).toBe(true);
    expect(mercadoCoberto("fla-cor", "fla-cor:ambas_marcam")).toBe(true);
  });

  it("recusa linhas de quarto, escanteios, cartoes e dupla chance", () => {
    expect(mercadoCoberto("fla-cor", "fla-cor:handicap_-0.75")).toBe(false);
    expect(mercadoCoberto("fla-cor", "fla-cor:total_gols_2.25")).toBe(false);
    expect(mercadoCoberto("fla-cor", "fla-cor:escanteios_9.5")).toBe(false);
    expect(mercadoCoberto("fla-cor", "fla-cor:cartoes_4.5")).toBe(false);
    expect(mercadoCoberto("fla-cor", "fla-cor:dupla_chance")).toBe(false);
  });
});

describe("mercadosCobertos", () => {
  it("lista so os cobertos e abertos", () => {
    expect(mercadosCobertos(jogo()).map((m) => m.mercado)).toEqual(["fla-cor:1x2", "fla-cor:total_gols_2.5"]);
  });
});

describe("podeCriarAposta", () => {
  const agora = Date.parse("2026-12-20T12:00:00Z");
  it("so futebol pre-jogo", () => {
    expect(podeCriarAposta(jogo(), agora)).toBe(true);
    expect(podeCriarAposta(jogo({ esporte: "basquete" }), agora)).toBe(false);
    expect(podeCriarAposta(jogo({ status: "Live" }), agora)).toBe(false);
    expect(podeCriarAposta(jogo(), Date.parse("2026-12-20T20:00:01Z"))).toBe(false);
  });
});

describe("alternarPerna", () => {
  it("adiciona, troca dentro do mesmo mercado e remove", () => {
    let p = alternarPerna([], perna("fla-cor:1x2:casa"));
    p = alternarPerna(p, perna("fla-cor:total_gols_2.5:mais"));
    expect(p.map((x) => x.selecao)).toEqual(["fla-cor:1x2:casa", "fla-cor:total_gols_2.5:mais"]);

    p = alternarPerna(p, perna("fla-cor:1x2:empate"));
    expect(p.map((x) => x.selecao)).toEqual(["fla-cor:1x2:empate", "fla-cor:total_gols_2.5:mais"]);

    p = alternarPerna(p, perna("fla-cor:1x2:empate"));
    expect(p.map((x) => x.selecao)).toEqual(["fla-cor:total_gols_2.5:mais"]);
  });

  it("placar exato e um mercado so (troca de placar) e respeita o maximo de pernas", () => {
    let p = alternarPerna([], perna(idPlacarExato("fla-cor", 2, 1)));
    p = alternarPerna(p, perna(idPlacarExato("fla-cor", 1, 0)));
    expect(p.map((x) => x.selecao)).toEqual(["fla-cor:placar_exato:1-0"]);

    const cheio = alternarPerna([perna("a:x:1"), perna("b:y:1")], perna("c:z:1"), 2);
    expect(cheio).toHaveLength(2);
  });
});

describe("assinaturaPrecos", () => {
  it("muda quando a odd do 1x2 muda (refaz a cotacao)", () => {
    const pernas = [perna("fla-cor:1x2:casa"), perna("fla-cor:total_gols_2.5:mais")];
    const antes = assinaturaPrecos(jogo(), pernas);
    const j = jogo();
    j.mercados[0].selecoes[0].odd = 1.85;
    expect(assinaturaPrecos(j, pernas)).not.toBe(antes);
  });
});

describe("montarApostaCriarAposta", () => {
  it("manda tipo CriarAposta com a odd combinada vista", () => {
    const req = montarApostaCriarAposta({
      clienteId: "c1",
      jogo: "fla-cor",
      pernas: [perna("fla-cor:1x2:casa"), perna(idPlacarExato("fla-cor", 2, 0))],
      oddCombinada: 7.4,
      valor: 10,
      requestId: "r1",
    });
    expect(req.tipo).toBe("CriarAposta");
    expect(req.oddCombinada).toBe(7.4);
    expect(req.selecoes?.map((s) => [s.mercado, s.selecao])).toEqual([
      ["fla-cor:1x2", "fla-cor:1x2:casa"],
      ["fla-cor:placar_exato", "fla-cor:placar_exato:2-0"],
    ]);
  });
});
