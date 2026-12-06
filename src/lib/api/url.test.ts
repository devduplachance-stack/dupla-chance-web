import { describe, expect, it } from "vitest";
import { urlDaApi } from "./url";

const BASE = "http://localhost:5080";

describe("urlDaApi", () => {
  it("caminho relativo da API vai contra a URL da API, nao do site", () => {
    expect(urlDaApi("/api/escudos/flamengo", BASE)).toBe("http://localhost:5080/api/escudos/flamengo");
    expect(urlDaApi("/api/escudos/sao-paulo", "https://api.exemplo.dev/")).toBe("https://api.exemplo.dev/api/escudos/sao-paulo");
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
