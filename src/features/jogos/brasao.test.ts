import { describe, expect, it } from "vitest";
import { brasaoGerado, fontesEscudoTime } from "./brasao";
import { logoLocal, nomeNormalizado } from "./logos-locais";

describe("escudo de time sem buraco", () => {
  it("time sem logo (e sem pacote local) cai no brasao de iniciais, nunca em branco", () => {
    expect(fontesEscudoTime("Atlético-MG", null, "soccer_brazil_campeonato")).toEqual([]);
    const b = brasaoGerado("Atlético-MG");
    expect(b.iniciais).toBe("ATL");
    expect(b.fundo).toMatch(/^hsl\(\d+ 55% 34%\)$/);
    expect(brasaoGerado("Manchester City").iniciais).toBe("MC");
    // Sem nome: ainda desenha algo.
    expect(brasaoGerado(null).iniciais).toBe("?");
    expect(brasaoGerado("").iniciais).toBe("?");
  });

  it("a cor e deterministica pelo nome (acento e caixa nao mudam) e varia entre times", () => {
    expect(brasaoGerado("Grêmio").fundo).toBe(brasaoGerado("gremio").fundo);
    expect(brasaoGerado("Grêmio").fundo).toBe(brasaoGerado("Grêmio").fundo);
    const cores = new Set(["Flamengo", "Palmeiras", "Corinthians", "São Paulo", "Santos", "Vasco"].map((t) => brasaoGerado(t).fundo));
    expect(cores.size).toBeGreaterThan(3);
  });

  it("logo do feed vem primeiro; o pacote local da liga entra antes do brasao gerado", () => {
    const pacotes = { soccer_epl: { pasta: "premier", times: { arsenal: "arsenal.png" } } };
    expect(logoLocal("Arsenal", "soccer_epl", pacotes)).toBe("/escudos/premier/arsenal.png");
    expect(logoLocal("Chelsea", "soccer_epl", pacotes)).toBeNull();
    expect(logoLocal("Arsenal", "soccer_spain_la_liga", pacotes)).toBeNull();
    expect(fontesEscudoTime("Arsenal", "https://cdn.exemplo/arsenal.png", null)).toEqual(["https://cdn.exemplo/arsenal.png"]);
    expect(nomeNormalizado("Atlético-MG")).toBe("atletico-mg");
  });
});
