import { describe, expect, it } from "vitest";
import { caminhoDaApi, caminhoNaBorda, permitidaNaBorda } from "./borda";

describe("cache de borda: so o publico e igual para todos", () => {
  it("vitrine, catalogo, busca, sugerida, /precos e escudos passam pela borda (com a query)", () => {
    expect(caminhoNaBorda("/api/vitrine/esportes")).toBe("/borda/vitrine/esportes");
    expect(caminhoNaBorda("/api/vitrine/esporte/futebol")).toBe("/borda/vitrine/esporte/futebol");
    expect(caminhoNaBorda("/api/vitrine/busca?q=fla&limite=12")).toBe("/borda/vitrine/busca?q=fla&limite=12");
    expect(caminhoNaBorda("/api/vitrine/jogos/fla-cor/sugerida")).toBe("/borda/vitrine/jogos/fla-cor/sugerida");
    expect(caminhoNaBorda("/api/ingestao/precos?liga=soccer_epl&limite=31")).toBe("/borda/ingestao/precos?liga=soccer_epl&limite=31");
    expect(caminhoNaBorda("/api/escudos/flamengo")).toBe("/borda/escudos/flamengo");
  });

  it("nunca: SSE, apostas, bilhetes, conta, identidade, gestao", () => {
    for (const c of [
      "/api/ingestao/precos/stream",
      "/api/apostas",
      "/api/bilhetes",
      "/api/carteira/x/saldo",
      "/api/identidade/eu",
      "/api/risco/parametros",
      "/api/backoffice/oddsapiio/diagnostico",
      "/api/ingestao/criar-aposta/cotar",
      "/api/escudos/../identidade/eu",
    ])
      expect(permitidaNaBorda(c), c).toBe(false);
  });

  it("o proxy so alcanca a lista (segmentos re-escapados: sem fugir da rota)", () => {
    expect(caminhoDaApi(["vitrine", "esportes"])).toBe("/api/vitrine/esportes");
    expect(caminhoDaApi(["vitrine", "jogos", "liga:x|y", "sugerida"])).toBe("/api/vitrine/jogos/liga%3Ax%7Cy/sugerida");
    expect(caminhoDaApi(["apostas"])).toBeNull();
    expect(caminhoDaApi(["vitrine", "..", "apostas"])).toBeNull();
    expect(caminhoDaApi(["ingestao", "precos", "stream"])).toBeNull();
  });
});
