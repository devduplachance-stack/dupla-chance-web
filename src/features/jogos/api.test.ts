import { describe, expect, it } from "vitest";
import { chaveJogos, chaveJogosDe, manterPrecoMaisNovo, oddClicavel, queryDosJogos } from "./api";

describe("oddClicavel", () => {
  const aberta = { odd: 1.85, estado: "Open" };

  it("odd aberta, mercado aberto e conta liberada: clicavel", () => {
    expect(oddClicavel(aberta, true, false)).toBe(true);
  });

  it("conta bloqueada: nenhuma odd e clicavel, mesmo aberta", () => {
    expect(oddClicavel(aberta, true, true)).toBe(false);
  });

  it("mercado fechado, sem preco ou preco suspenso: nao clicavel", () => {
    expect(oddClicavel(aberta, false, false)).toBe(false);
    expect(oddClicavel({ odd: null, estado: null }, true, false)).toBe(false);
    expect(oddClicavel({ odd: 1.85, estado: "Suspended" }, true, false)).toBe(false);
  });
});

describe("consultas filtradas do /precos (home sem o board inteiro)", () => {
  it("monta a query string em ordem fixa (a mesma consulta = a mesma url e a mesma chave)", () => {
    expect(queryDosJogos()).toBe("");
    expect(queryDosJogos({})).toBe("");
    expect(queryDosJogos({ esporte: "futebol", destaque: true, limite: 6 })).toBe("?esporte=futebol&destaque=true&limite=6");
    expect(queryDosJogos({ jogo: ["b", "a"] })).toBe(queryDosJogos({ jogo: ["a", "b"] }));
    expect(queryDosJogos({ jogo: ["a", "b"] })).toBe("?jogo=a&jogo=b");
    expect(queryDosJogos({ liga: "liga:Brasil|Copa", limite: 31, offset: 0 })).toBe("?liga=liga%3ABrasil%7CCopa&limite=31");
  });

  it("toda consulta fica sob o prefixo do book (o tempo real e as invalidacoes pegam todas)", () => {
    expect(chaveJogosDe()).toEqual(chaveJogos);
    const chave = chaveJogosDe({ liga: "soccer_epl", limite: 31 });
    expect(chave.slice(0, chaveJogos.length)).toEqual([...chaveJogos]);
    expect(chave).not.toEqual(chaveJogosDe({ liga: "soccer_epl", limite: 61 }));
  });
});

describe("refetch pela borda nao desfaz preco mais novo do SSE", () => {
  const jogo = (versao: number | null, odd: number) => ({
    jogo: "fla-cor",
    mandante: "Flamengo",
    visitante: "Corinthians",
    inicio: "2026-12-16T22:00:00Z",
    status: "Scheduled",
    mercados: [{ mercado: "fla-cor:1x2", nome: "Resultado", aberto: true, selecoes: [{ selecao: "fla-cor:1x2:casa", rotulo: "Flamengo", odd, estado: "Open", versao }] }],
  });

  it("fica a versao maior; a nova vence quando e mais nova ou igual", () => {
    const tela = [jogo(8, 2.1)];
    expect(manterPrecoMaisNovo(tela, [jogo(7, 1.9)])[0].mercados[0].selecoes[0].odd).toBe(2.1);
    expect(manterPrecoMaisNovo(tela, [jogo(9, 2.3)])[0].mercados[0].selecoes[0].odd).toBe(2.3);
    expect(manterPrecoMaisNovo(tela, [jogo(8, 2.2)])[0].mercados[0].selecoes[0].odd).toBe(2.2);
    expect(manterPrecoMaisNovo(undefined, [jogo(7, 1.9)])[0].mercados[0].selecoes[0].odd).toBe(1.9);
  });
});
