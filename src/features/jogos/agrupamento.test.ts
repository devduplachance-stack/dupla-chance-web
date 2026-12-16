import { describe, expect, it } from "vitest";
import { agruparPorLiga, chaveLiga, ligasPopulares, mercadoPrincipal, monograma, posicaoNaWhitelist, rotuloCurto, slugDaLigaPorLogo } from "./agrupamento";
import type { Jogo, Mercado } from "./api";

function jogo(id: string, liga: string | null, pais: string | null, mercados: Mercado[] = []): Jogo {
  return { jogo: id, mandante: "A", visitante: "B", inicio: "2026-12-04T19:00:00Z", status: "Scheduled", mercados, liga, pais };
}

const m1x2: Mercado = {
  mercado: "j:1x2",
  nome: "Resultado final",
  aberto: true,
  selecoes: [
    { selecao: "j:1x2:casa", rotulo: "Flamengo", odd: 1.85, estado: "Open", versao: 1 },
    { selecao: "j:1x2:empate", rotulo: "Empate", odd: 3.4, estado: "Open", versao: 1 },
    { selecao: "j:1x2:fora", rotulo: "Corinthians", odd: 4.5, estado: "Open", versao: 1 },
  ],
};
const mAmbas: Mercado = {
  mercado: "j:ambas_marcam",
  nome: "Ambas marcam",
  aberto: true,
  selecoes: [{ selecao: "j:ambas_marcam:sim", rotulo: "Sim", odd: 1.9, estado: "Open", versao: 1 }],
};

describe("agruparPorLiga", () => {
  it("agrupa por pais + liga, em ordem alfabetica estavel, mantendo a ordem dos jogos no grupo", () => {
    const grupos = agruparPorLiga([
      jogo("fla-cor", "Brasileirão Série A", "Brasil"),
      jogo("ars-che", "Premier League", "Inglaterra"),
      jogo("pal-sao", "Brasileirão Série A", "Brasil"),
      jogo("liv-mci", "Premier League", "Inglaterra"),
    ]);

    expect(grupos.map((g) => g.chave)).toEqual(["Brasil|Brasileirão Série A", "Inglaterra|Premier League"]);
    expect(grupos[0].jogos.map((j) => j.jogo)).toEqual(["fla-cor", "pal-sao"]);
    expect(grupos[1].jogos.map((j) => j.jogo)).toEqual(["ars-che", "liv-mci"]);
  });

  it("a ordem dos grupos nao depende da ordem dos jogos", () => {
    const a = agruparPorLiga([jogo("1", "Premier League", "Inglaterra"), jogo("2", "Série A", "Brasil")]);
    const b = agruparPorLiga([jogo("2", "Série A", "Brasil"), jogo("1", "Premier League", "Inglaterra")]);
    expect(a.map((g) => g.chave)).toEqual(b.map((g) => g.chave));
  });

  it("jogos sem metadados vao para um grupo so, no fim", () => {
    const grupos = agruparPorLiga([jogo("x", null, null), jogo("y", "Premier League", "Inglaterra"), jogo("z", null, null)]);
    expect(grupos.map((g) => g.liga)).toEqual(["Premier League", null]);
    expect(grupos[1].jogos.map((j) => j.jogo)).toEqual(["x", "z"]);
  });

  it("aceita jogo sem os campos (resposta antiga do backend)", () => {
    const antigo: Jogo = { jogo: "v", mandante: "A", visitante: "B", inicio: "", status: "Scheduled", mercados: [] };
    expect(chaveLiga(antigo)).toBe("|");
    expect(agruparPorLiga([antigo])[0].logoUrl).toBeNull();
  });
});

describe("monograma", () => {
  it.each([
    ["Premier League", "PL"],
    ["Brasileirão Série A", "BSA"],
    ["Copa do Brasil", "CB"],
    ["Bundesliga", "BUN"],
    [null, "?"],
  ])("%s -> %s", (liga, esperado) => {
    expect(monograma(liga)).toBe(esperado);
  });
});

describe("mercadoPrincipal e rotuloCurto", () => {
  it("o principal e o 1x2, mesmo que nao venha primeiro", () => {
    expect(mercadoPrincipal(jogo("j", null, null, [mAmbas, m1x2]))?.mercado).toBe("j:1x2");
  });

  it("sem 1x2 usa o primeiro mercado; sem mercados, null", () => {
    expect(mercadoPrincipal(jogo("j", null, null, [mAmbas]))?.mercado).toBe("j:ambas_marcam");
    expect(mercadoPrincipal(jogo("j", null, null, []))).toBeNull();
  });

  it("no 1x2 o rotulo curto e Casa / Empate / Fora; nos outros, o rotulo da selecao", () => {
    expect(m1x2.selecoes.map((s) => rotuloCurto(m1x2, s))).toEqual(["Casa", "Empate", "Fora"]);
    expect(rotuloCurto(mAmbas, mAmbas.selecoes[0])).toBe("Sim");
  });
});

describe("ligasPopulares", () => {
  const comLogo = (id: string, liga: string, pais: string | null, slug: string | null): Jogo => ({
    ...jogo(id, liga, pais),
    ligaLogoUrl: slug ? `/api/escudos/liga/${slug}` : null,
  });

  it("distingue pelo slug do badge, ignora jogo sem liga e ordena por quantidade de jogos e nome", () => {
    const ligas = ligasPopulares([
      comLogo("a", "Serie A", null, "serie-a-italia"),
      comLogo("b", "Premier League", "Inglaterra", "premier-league"),
      comLogo("c", "Premier League", "Inglaterra", "premier-league"),
      comLogo("d", "LaLiga", null, "laliga"),
      jogo("e", null, null),
    ]);

    expect(ligas.map((l) => [l.slug, l.quantidade])).toEqual([
      ["premier-league", 2],
      ["laliga", 1],
      ["serie-a-italia", 1],
    ]);
    expect(ligas[0]).toMatchObject({ chave: "Inglaterra|Premier League", liga: "Premier League", logoUrl: "/api/escudos/liga/premier-league" });
  });

  it("liga sem badge (feed simulado) usa a chave do grupo e fica sem logo", () => {
    const ligas = ligasPopulares([jogo("x", "Brasileirão Série A", "Brasil")]);

    expect(ligas).toEqual([
      { chave: "Brasil|Brasileirão Série A", slug: "Brasil|Brasileirão Série A", liga: "Brasileirão Série A", logoUrl: null, quantidade: 1, esporte: "futebol" },
    ]);
  });

  it("sem nenhuma liga no book, lista vazia", () => {
    expect(ligasPopulares([jogo("x", null, null)])).toEqual([]);
  });
  describe("com a whitelist da vitrine (Vitrine:LigasPrincipais)", () => {
    const comp = (id: string, liga: string, competicao: string): Jogo => ({ ...jogo(id, liga, null), competicao });
    const whitelist = ["soccer_epl", "soccer_brazil_campeonato", "basketball_nba", "tennis_atp_wimbledon*"];

    it("so ligas da whitelist com jogo, na ordem da whitelist (nao pela quantidade)", () => {
      const ligas = ligasPopulares(
        [
          comp("a", "Brasileirão Série A", "soccer_brazil_campeonato"),
          comp("b", "Brasileirão Série A", "soccer_brazil_campeonato"),
          comp("c", "Liga MX", "soccer_mexico_ligamx"), // fora da whitelist: so na lista completa
          comp("d", "Wimbledon", "tennis_atp_wimbledon"),
          comp("e", "Premier League", "soccer_epl"),
          jogo("f", "Sem competicao", null),
        ],
        whitelist,
      );

      // NBA esta na whitelist mas nao tem jogo: nao aparece.
      expect(ligas.map((l) => l.liga)).toEqual(["Premier League", "Brasileirão Série A", "Wimbledon"]);
    });

    it("entrada com * casa por prefixo; sem *, so igual", () => {
      expect(posicaoNaWhitelist("tennis_atp_wimbledon_2027", whitelist)).toBe(3);
      expect(posicaoNaWhitelist("soccer_epl_2", whitelist)).toBe(-1);
      expect(posicaoNaWhitelist("SOCCER_EPL", whitelist)).toBe(0);
      expect(posicaoNaWhitelist(null, whitelist)).toBe(-1);
    });

    it("whitelist vazia: nenhuma liga popular", () => {
      expect(ligasPopulares([comp("e", "Premier League", "soccer_epl")], [])).toEqual([]);
    });
  });
});

describe("slugDaLigaPorLogo", () => {
  it("extrai o slug so de URL de badge de liga", () => {
    expect(slugDaLigaPorLogo("/api/escudos/liga/champions-league")).toBe("champions-league");
    expect(slugDaLigaPorLogo("https://api.exemplo/api/escudos/liga/liga-europa")).toBe("liga-europa");
    expect(slugDaLigaPorLogo("/api/escudos/flamengo")).toBeNull();
    expect(slugDaLigaPorLogo(null)).toBeNull();
  });
});
