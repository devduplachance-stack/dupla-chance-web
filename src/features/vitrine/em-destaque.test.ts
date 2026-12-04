import { describe, expect, it } from "vitest";
import type { Jogo } from "@/features/jogos/api";
import { jogosEmDestaque } from "./em-destaque";

function jogo(id: string, liga: string, dia: number, opcoes: { status?: string; aberto?: boolean; odd?: number | null } = {}): Jogo {
  const { status = "Scheduled", aberto = true, odd = 2 } = opcoes;
  return {
    jogo: id,
    mandante: "A",
    visitante: "B",
    inicio: `2026-12-${String(dia).padStart(2, "0")}T19:00:00Z`,
    status,
    liga,
    pais: liga === "Premier League" ? "Inglaterra" : "Brasil",
    mercados: [
      {
        mercado: `${id}:1x2`,
        nome: "Resultado final",
        aberto,
        selecoes: [{ selecao: `${id}:1x2:casa`, rotulo: "A", odd, estado: odd === null ? null : "Open", versao: 1 }],
      },
    ],
  };
}

const BR = "Brasileirão Série A";
const PL = "Premier League";
const ids = (js: Jogo[]) => js.map((j) => j.jogo);

describe("jogosEmDestaque", () => {
  it("garante o proximo jogo de cada liga e completa com os mais cedo, em ordem de inicio", () => {
    const jogos = [
      jogo("br1", BR, 4),
      jogo("br2", BR, 5),
      jogo("br3", BR, 6),
      jogo("br4", BR, 7),
      jogo("pl1", PL, 9), // a Premier comeca depois de todos os brasileiros, mas entra
    ];
    expect(ids(jogosEmDestaque(jogos))).toEqual(["br1", "br2", "br3", "pl1"]);
  });

  it("nao depende da ordem de entrada", () => {
    const jogos = [jogo("pl1", PL, 9), jogo("br2", BR, 5), jogo("br1", BR, 4)];
    expect(ids(jogosEmDestaque(jogos))).toEqual(["br1", "br2", "pl1"]);
  });

  it("deixa de fora jogo nao agendado, com 1x2 fechado ou sem odd", () => {
    const jogos = [
      jogo("vivo", BR, 3, { status: "Live" }),
      jogo("fechado", BR, 3, { aberto: false }),
      jogo("sem-odd", BR, 3, { odd: null }),
      jogo("ok1", BR, 4),
      jogo("ok2", PL, 5),
    ];
    expect(ids(jogosEmDestaque(jogos))).toEqual(["ok1", "ok2"]);
  });

  it("com menos de 2 candidatos a secao nao aparece", () => {
    expect(jogosEmDestaque([jogo("so", BR, 4)])).toEqual([]);
    expect(jogosEmDestaque([])).toEqual([]);
  });

  it("respeita o maximo", () => {
    const jogos = [1, 2, 3, 4, 5, 6].map((d) => jogo(`br${d}`, BR, d));
    expect(jogosEmDestaque(jogos, 4)).toHaveLength(4);
  });
});
