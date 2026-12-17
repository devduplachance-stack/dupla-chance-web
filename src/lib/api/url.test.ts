import { describe, expect, it } from "vitest";
import { urlDaApi } from "./url";

const BASE = "http://localhost:5080";

describe("urlDaApi", () => {
  it("caminho relativo da API vai contra a URL da API, nao do site (borda desligada)", () => {
    expect(urlDaApi("/api/escudos/flamengo", BASE, false)).toBe("http://localhost:5080/api/escudos/flamengo");
    expect(urlDaApi("/api/escudos/sao-paulo", "https://api.exemplo.dev/", false)).toBe("https://api.exemplo.dev/api/escudos/sao-paulo");
  });

  it("com a borda ligada, escudo da API vem pelo proxy /borda do site (CDN da Vercel)", () => {
    expect(urlDaApi("/api/escudos/flamengo", BASE, true)).toBe("/borda/escudos/flamengo");
    expect(urlDaApi("/api/escudos/liga/premier-league", BASE, true)).toBe("/borda/escudos/liga/premier-league");
    expect(urlDaApi("/api/outra-coisa", BASE, true)).toBe("http://localhost:5080/api/outra-coisa");
  });

  it("URL absoluta fica como veio", () => {
    expect(urlDaApi("https://cdn.exemplo.dev/x.png", BASE)).toBe("https://cdn.exemplo.dev/x.png");
  });

  it("vazio, protocolo relativo, esquema estranho ou sem base: null (cai no monograma)", () => {
    expect(urlDaApi(null, BASE)).toBeNull();
    expect(urlDaApi(undefined, BASE)).toBeNull();
    expect(urlDaApi("", BASE)).toBeNull();
    expect(urlDaApi("//evil.dev/x.png", BASE)).toBeNull();
    expect(urlDaApi("javascript:alert(1)", BASE)).toBeNull();
    expect(urlDaApi("escudos/flamengo", BASE)).toBeNull();
    expect(urlDaApi("/api/escudos/flamengo", undefined)).toBeNull();
  });
});
