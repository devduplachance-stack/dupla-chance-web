import { describe, expect, it } from "vitest";
import type { Jogo } from "./api";
import { aplicarMercado, aplicarSelecao, esperaReconexao, lerDelta, urlStream } from "./tempo-real";

const jogo = (id: string): Jogo => ({
  jogo: id,
  mandante: "A",
  visitante: "B",
  inicio: "2026-12-10T00:00:00Z",
  status: "Scheduled",
  mercados: [
    {
      mercado: `${id}:1x2`,
      nome: "Resultado final",
      aberto: true,
      selecoes: [
        { selecao: `${id}:1x2:casa`, rotulo: "A", odd: 1.85, estado: "Open", versao: 1 },
        { selecao: `${id}:1x2:fora`, rotulo: "B", odd: 4.5, estado: "Open", versao: 1 },
      ],
    },
    { mercado: `${id}:ambas`, nome: "Ambas", aberto: true, selecoes: [] },
  ],
});

const jogos = [jogo("j1"), jogo("j2")];

describe("aplicarSelecao", () => {
  it("troca so a selecao do delta e mantem a referencia do resto", () => {
    const r = aplicarSelecao(jogos, { selecao: "j1:1x2:casa", mercado: "j1:1x2", jogo: "j1", odd: 2.1, estado: "Open", versao: 2 });

    expect(r[0].mercados[0].selecoes[0]).toEqual({ selecao: "j1:1x2:casa", rotulo: "A", odd: 2.1, estado: "Open", versao: 2 });
    expect(r[0].mercados[0].selecoes[1]).toBe(jogos[0].mercados[0].selecoes[1]);
    expect(r[0].mercados[1]).toBe(jogos[0].mercados[1]);
    expect(r[1]).toBe(jogos[1]);
    expect(jogos[0].mercados[0].selecoes[0].odd).toBe(1.85); // nao muta o cache antigo
  });

  it("delta igual ou de selecao desconhecida devolve a mesma lista", () => {
    expect(aplicarSelecao(jogos, { selecao: "j1:1x2:casa", mercado: "j1:1x2", jogo: "j1", odd: 1.85, estado: "Open", versao: 1 })).toBe(jogos);
    expect(aplicarSelecao(jogos, { selecao: "x:1x2:casa", mercado: "x:1x2", jogo: "x", odd: 2, estado: "Open", versao: 2 })).toBe(jogos);
  });
});

describe("aplicarMercado", () => {
  it("fecha o mercado (os botoes desabilitam) e mantem o resto", () => {
    const r = aplicarMercado(jogos, { mercado: "j2:1x2", jogo: "j2", aberto: false });

    expect(r[1].mercados[0].aberto).toBe(false);
    expect(r[1].mercados[0].selecoes).toBe(jogos[1].mercados[0].selecoes);
    expect(r[0]).toBe(jogos[0]);
  });

  it("sem mudanca, a mesma lista", () => {
    expect(aplicarMercado(jogos, { mercado: "j2:1x2", jogo: "j2", aberto: true })).toBe(jogos);
  });
});

describe("lerDelta", () => {
  it("le os dois formatos e recusa o resto sem lancar", () => {
    expect(lerDelta("selecao", '{"selecao":"s","mercado":"m","jogo":"j","odd":2.1,"estado":"Open","versao":3}')).toEqual({
      selecao: "s",
      mercado: "m",
      jogo: "j",
      odd: 2.1,
      estado: "Open",
      versao: 3,
    });
    expect(lerDelta("selecao", '{"selecao":"s","mercado":"m","jogo":"j","odd":null,"estado":null,"versao":null}')?.odd).toBeNull();
    expect(lerDelta("mercado", '{"mercado":"m","jogo":"j","aberto":false}')).toEqual({ mercado: "m", jogo: "j", aberto: false });
    expect(lerDelta("mercado", '{"mercado":"m"}')).toBeNull();
    expect(lerDelta("selecao", "nao e json")).toBeNull();
  });
});

describe("reconexao", () => {
  it("backoff exponencial ate 30s", () => {
    expect([0, 1, 2, 3, 4, 5, 10].map(esperaReconexao)).toEqual([1000, 2000, 4000, 8000, 16000, 30000, 30000]);
  });

  it("URL com o ultimo id visto", () => {
    expect(urlStream("http://api", null)).toBe("http://api/api/ingestao/precos/stream");
    expect(urlStream("http://api", "ab12-7")).toBe("http://api/api/ingestao/precos/stream?ultimoId=ab12-7");
  });
});
