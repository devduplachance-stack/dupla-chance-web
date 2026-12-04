import { describe, expect, it } from "vitest";
import { CHAVE_FAVORITOS, SEM_FAVORITOS, alternarFavorito, gravarFavoritos, lerFavoritos } from "./favoritos";

function memoria() {
  const dados = new Map<string, string>();
  return {
    dados,
    getItem: (k: string) => dados.get(k) ?? null,
    setItem: (k: string, v: string) => void dados.set(k, v),
  };
}

const quebrado = {
  getItem: () => {
    throw new Error("bloqueado");
  },
  setItem: () => {
    throw new Error("cota");
  },
};

describe("favoritos", () => {
  it("alterna jogos e ligas sem mutar o original", () => {
    const um = alternarFavorito(SEM_FAVORITOS, "jogos", "fla-cor");
    const dois = alternarFavorito(um, "ligas", "Brasil|Brasileirão Série A");
    expect(SEM_FAVORITOS).toEqual({ jogos: [], ligas: [] });
    expect(dois).toEqual({ jogos: ["fla-cor"], ligas: ["Brasil|Brasileirão Série A"] });
    expect(alternarFavorito(dois, "jogos", "fla-cor").jogos).toEqual([]);
  });

  it("grava e le de volta", () => {
    const s = memoria();
    const fav = { jogos: ["fla-cor", "ars-che"], ligas: ["Inglaterra|Premier League"] };
    expect(gravarFavoritos(s, fav)).toBe(true);
    expect(lerFavoritos(s)).toEqual(fav);
  });

  it("conteudo invalido ou estranho vira vazio, sem lancar", () => {
    const s = memoria();
    s.setItem(CHAVE_FAVORITOS, "{nao e json");
    expect(lerFavoritos(s)).toEqual(SEM_FAVORITOS);
    s.setItem(CHAVE_FAVORITOS, JSON.stringify({ jogos: ["a", 3, "a", null], ligas: "x" }));
    expect(lerFavoritos(s)).toEqual({ jogos: ["a"], ligas: [] });
    s.setItem(CHAVE_FAVORITOS, "null");
    expect(lerFavoritos(s)).toEqual({ jogos: [], ligas: [] });
  });

  it("localStorage indisponivel ou lancando nao quebra", () => {
    expect(lerFavoritos(null)).toEqual(SEM_FAVORITOS);
    expect(lerFavoritos(quebrado)).toEqual(SEM_FAVORITOS);
    expect(gravarFavoritos(null, SEM_FAVORITOS)).toBe(false);
    expect(gravarFavoritos(quebrado, SEM_FAVORITOS)).toBe(false);
  });
});
