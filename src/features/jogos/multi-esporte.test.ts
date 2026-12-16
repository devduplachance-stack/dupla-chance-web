import { describe, expect, it } from "vitest";
import { multiplasSugeridas } from "@/features/vitrine/destaques";
import {
  agruparPorLiga,
  contarPorEsporte,
  esporteDoJogo,
  ligasPopulares,
  mercadoPrincipal,
  rotuloCurto,
  semEscudo,
} from "./agrupamento";
import type { Jogo, Mercado } from "./api";

// NBA/NFL (The Odds API): esporte no jogo, mercado "vencedor" de 2 selecoes (sem empate).

const vencedor = (id: string, casa: number, fora: number): Mercado => ({
  mercado: `${id}:vencedor`,
  nome: "Vencedor",
  aberto: true,
  selecoes: [
    { selecao: `${id}:vencedor:casa`, rotulo: "Lakers", odd: casa, estado: "Open", versao: 1 },
    { selecao: `${id}:vencedor:fora`, rotulo: "Celtics", odd: fora, estado: "Open", versao: 1 },
  ],
});

const totalPontos = (id: string): Mercado => ({
  mercado: `${id}:total_pontos_220.5`,
  nome: "Total de pontos 220.5",
  aberto: true,
  selecoes: [
    { selecao: `${id}:total_pontos_220.5:mais`, rotulo: "Mais de 220.5", odd: 1.91, estado: "Open", versao: 1 },
    { selecao: `${id}:total_pontos_220.5:menos`, rotulo: "Menos de 220.5", odd: 1.91, estado: "Open", versao: 1 },
  ],
});

const umX2 = (id: string, fora: number): Mercado => ({
  mercado: `${id}:1x2`,
  nome: "Resultado final",
  aberto: true,
  selecoes: [
    { selecao: `${id}:1x2:casa`, rotulo: "Flamengo", odd: 1.85, estado: "Open", versao: 1 },
    { selecao: `${id}:1x2:empate`, rotulo: "Empate", odd: 3.4, estado: "Open", versao: 1 },
    { selecao: `${id}:1x2:fora`, rotulo: "Corinthians", odd: fora, estado: "Open", versao: 1 },
  ],
});

function jogo(id: string, esporte: string | null | undefined, liga: string | null, mercados: Mercado[], logo?: string): Jogo {
  return {
    jogo: id,
    mandante: "A",
    visitante: "B",
    inicio: "2026-12-10T00:00:00Z",
    status: "Scheduled",
    mercados,
    liga,
    pais: null,
    esporte,
    ligaLogoUrl: logo ?? null,
  };
}

const nba = jogo("oa-1", "basquete", "NBA", [totalPontos("oa-1"), vencedor("oa-1", 1.65, 2.3)], "/api/escudos/liga/nba");
const nfl = jogo("oa-2", "futebol-americano", "NFL", [vencedor("oa-2", 1.4, 3.1)], "/api/escudos/liga/nfl");
const fut = jogo("fla-cor", "futebol", "Champions League", [umX2("fla-cor", 4.5)], "/api/escudos/liga/champions-league");

describe("esporte do jogo", () => {
  it("le o campo e cai em futebol quando falta ou e desconhecido", () => {
    expect(esporteDoJogo(nba)).toBe("basquete");
    expect(esporteDoJogo(nfl)).toBe("futebol-americano");
    expect(esporteDoJogo({ esporte: undefined })).toBe("futebol");
    expect(esporteDoJogo({ esporte: "curling" })).toBe("futebol");
  });

  it("conta os jogos por esporte (o menu ativa o esporte com jogos)", () => {
    expect(contarPorEsporte([fut, nba, nfl, nba])).toEqual({ futebol: 1, basquete: 2, "futebol-americano": 1, tenis: 0 });
    expect(contarPorEsporte([fut])).toEqual({ futebol: 1, basquete: 0, "futebol-americano": 0, tenis: 0 });
  });
});

describe("agrupamento com NBA/NFL", () => {
  it("agrupa NBA e NFL em grupos proprios, depois do futebol, na ordem futebol > basquete > americano", () => {
    const grupos = agruparPorLiga([nfl, nba, fut]);

    expect(grupos.map((g) => [g.liga, g.esporte])).toEqual([
      ["Champions League", "futebol"],
      ["NBA", "basquete"],
      ["NFL", "futebol-americano"],
    ]);
  });

  it("NBA e NFL entram nas Ligas populares pelo slug do badge", () => {
    expect(ligasPopulares([fut, nba, nfl]).map((l) => l.slug).sort()).toEqual(["champions-league", "nba", "nfl"]);
  });
});

describe("mercado de 2 selecoes (sem empate)", () => {
  it("o vencedor e o mercado principal, mesmo nao sendo o primeiro, e tem so Casa e Fora", () => {
    const principal = mercadoPrincipal(nba)!;

    expect(principal.mercado).toBe("oa-1:vencedor");
    expect(principal.selecoes.map((s) => rotuloCurto(principal, s))).toEqual(["Casa", "Fora"]);
  });

  it("Multiplas sugeridas (Favoritos) consideram o vencedor junto do 1x2", () => {
    const favoritos = multiplasSugeridas([fut, nba, nfl]).find((m) => m.titulo === "Favoritos")!;
    expect(favoritos.pernas.map((p) => p.jogo).sort()).toEqual(["fla-cor", "oa-1", "oa-2"]);
  });
});

// Tenis ATP: jogadores (sem escudo), Vencedor de 2 vias ("vencedor_partida", sem Dupla chance) e os
// mercados de games (Total de games, Handicap de games) com os rotulos vindos da API.

const vencedorPartida = (id: string): Mercado => ({
  mercado: `${id}:vencedor_partida`,
  nome: "Vencedor",
  aberto: true,
  selecoes: [
    { selecao: `${id}:vencedor_partida:casa`, rotulo: "Rafael Moreira", odd: 1.72, estado: "Open", versao: 1 },
    { selecao: `${id}:vencedor_partida:fora`, rotulo: "Nikolai Varga", odd: 2.08, estado: "Open", versao: 1 },
  ],
});

const totalGames = (id: string): Mercado => ({
  mercado: `${id}:total_games_22.5`,
  nome: "Total de games 22.5",
  aberto: true,
  selecoes: [
    { selecao: `${id}:total_games_22.5:mais`, rotulo: "Mais de 22.5 games", odd: 1.87, estado: "Open", versao: 1 },
    { selecao: `${id}:total_games_22.5:menos`, rotulo: "Menos de 22.5 games", odd: 1.93, estado: "Open", versao: 1 },
  ],
});

const tenis = jogo("atp-sim-1", "tenis", "ATP Finals", [totalGames("atp-sim-1"), vencedorPartida("atp-sim-1")]);

describe("tenis", () => {
  it("e um esporte do book, contado e agrupado depois dos outros", () => {
    expect(esporteDoJogo(tenis)).toBe("tenis");
    expect(contarPorEsporte([fut, tenis, tenis])).toEqual({ futebol: 1, basquete: 0, "futebol-americano": 0, tenis: 2 });
    expect(agruparPorLiga([tenis, nba, fut]).map((g) => [g.liga, g.esporte])).toEqual([
      ["Champions League", "futebol"],
      ["NBA", "basquete"],
      ["ATP Finals", "tenis"],
    ]);
  });

  it("nao tem escudo (jogadores): so o tenis fica sem", () => {
    expect(semEscudo("tenis")).toBe(true);
    expect(semEscudo("futebol")).toBe(false);
    expect(semEscudo("basquete")).toBe(false);
    expect(ligasPopulares([tenis])).toEqual([
      { chave: "|ATP Finals", slug: "|ATP Finals", liga: "ATP Finals", logoUrl: null, quantidade: 1, esporte: "tenis" },
    ]);
  });

  it("o Vencedor de 2 vias e o principal (sem Dupla chance), com rotulos 1 e 2", () => {
    const principal = mercadoPrincipal(tenis)!;

    expect(principal.mercado).toBe("atp-sim-1:vencedor_partida");
    expect(principal.selecoes).toHaveLength(2);
    expect(principal.selecoes.map((s) => rotuloCurto(principal, s))).toEqual(["1", "2"]);
  });

  it("os mercados de games mantem o rotulo completo com 'games'", () => {
    const total = totalGames("atp-sim-1");

    expect(total.selecoes.map((s) => rotuloCurto(total, s))).toEqual(["Mais de 22.5 games", "Menos de 22.5 games"]);
  });
});
