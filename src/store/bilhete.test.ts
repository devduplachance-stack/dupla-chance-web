import { beforeEach, describe, expect, it } from "vitest";
import { jogosRepetidos, mensagemJogoRepetido, useBilhete, type PrecoVigente, type SelecaoBilhete } from "./bilhete";

const bilhete = () => useBilhete.getState();

function selecao(selecao: string, mercado: string, odd: number, jogo = mercado.split(":")[0]): SelecaoBilhete {
  return {
    jogo,
    mercado,
    selecao,
    odd,
    versao: 1,
    descricaoJogo: jogo,
    nomeMercado: mercado,
    rotulo: selecao,
  };
}

const flaCasa = selecao("fla-cor:1x2:casa", "fla-cor:1x2", 1.85);
const flaEmpate = selecao("fla-cor:1x2:empate", "fla-cor:1x2", 3.4);
const flaAmbasSim = selecao("fla-cor:ambas_marcam:sim", "fla-cor:ambas_marcam", 1.9);
const palFora = selecao("pal-sao:1x2:fora", "pal-sao:1x2", 3.6);

describe("store do bilhete", () => {
  beforeEach(() => bilhete().limpar());

  it("comeca vazio e em Simples", () => {
    expect(bilhete().selecoes).toEqual([]);
    expect(bilhete().tipo).toBe("Simples");
  });

  it("adiciona selecoes de mercados diferentes", () => {
    bilhete().adicionar(flaCasa);
    bilhete().adicionar(palFora);

    expect(bilhete().selecoes.map((s) => s.selecao)).toEqual(["fla-cor:1x2:casa", "pal-sao:1x2:fora"]);
  });

  it("trocar a selecao no mesmo mercado substitui a anterior", () => {
    bilhete().adicionar(flaCasa);
    bilhete().adicionar(palFora);

    bilhete().adicionar(flaEmpate);

    expect(bilhete().selecoes.map((s) => s.selecao)).toEqual(["pal-sao:1x2:fora", "fla-cor:1x2:empate"]);
  });

  it("mercados diferentes do mesmo jogo convivem no store (a regra de multipla e da casa)", () => {
    bilhete().adicionar(flaCasa);
    bilhete().adicionar(flaAmbasSim);

    expect(bilhete().selecoes).toHaveLength(2);
  });

  it("remove pela selecao", () => {
    bilhete().adicionar(flaCasa);
    bilhete().adicionar(palFora);

    bilhete().remover("fla-cor:1x2:casa");

    expect(bilhete().selecoes.map((s) => s.selecao)).toEqual(["pal-sao:1x2:fora"]);
  });

  it("remover selecao que nao esta no bilhete nao faz nada", () => {
    bilhete().adicionar(flaCasa);

    bilhete().remover("nao-existe");

    expect(bilhete().selecoes).toHaveLength(1);
  });

  it("alternarSelecao adiciona e, na segunda vez, remove", () => {
    bilhete().alternarSelecao(flaCasa);
    expect(bilhete().selecoes).toHaveLength(1);

    bilhete().alternarSelecao(flaCasa);
    expect(bilhete().selecoes).toHaveLength(0);
  });

  it("alternarSelecao com outra selecao do mesmo mercado troca, nao remove", () => {
    bilhete().alternarSelecao(flaCasa);

    bilhete().alternarSelecao(flaEmpate);

    expect(bilhete().selecoes.map((s) => s.selecao)).toEqual(["fla-cor:1x2:empate"]);
  });

  it("alterna entre Simples e Multipla", () => {
    bilhete().alternarTipo();
    expect(bilhete().tipo).toBe("Multipla");

    bilhete().alternarTipo();
    expect(bilhete().tipo).toBe("Simples");
  });

  it("definirTipo fixa o tipo e nao mexe nas selecoes", () => {
    bilhete().adicionar(flaCasa);

    bilhete().definirTipo("Multipla");

    expect(bilhete().tipo).toBe("Multipla");
    expect(bilhete().selecoes).toHaveLength(1);
  });

  it("limpar zera selecoes e volta para Simples", () => {
    bilhete().adicionar(flaCasa);
    bilhete().definirTipo("Multipla");

    bilhete().limpar();

    expect(bilhete().selecoes).toEqual([]);
    expect(bilhete().tipo).toBe("Simples");
  });

  describe("atualizarOdds (depois de um 'odd mudou')", () => {
    const precos = (entradas: [string, PrecoVigente][]) => new Map(entradas);

    it("troca a odd e a versao e devolve o que mudou", () => {
      bilhete().adicionar(flaCasa);
      bilhete().adicionar(palFora);

      const alteradas = bilhete().atualizarOdds(
        precos([
          ["fla-cor:1x2:casa", { odd: 1.75, versao: 2 }],
          ["pal-sao:1x2:fora", { odd: 3.6, versao: 1 }],
        ]),
      );

      expect(alteradas).toEqual([{ selecao: "fla-cor:1x2:casa", rotulo: "fla-cor:1x2:casa", de: 1.85, para: 1.75 }]);
      expect(bilhete().selecoes.find((s) => s.selecao === "fla-cor:1x2:casa")).toMatchObject({ odd: 1.75, versao: 2 });
      expect(bilhete().selecoes).toHaveLength(2);
    });

    it("selecao sem preco vigente sai do bilhete", () => {
      bilhete().adicionar(flaCasa);
      bilhete().adicionar(palFora);

      const alteradas = bilhete().atualizarOdds(precos([["pal-sao:1x2:fora", { odd: 3.6, versao: 1 }]]));

      expect(alteradas).toEqual([{ selecao: "fla-cor:1x2:casa", rotulo: "fla-cor:1x2:casa", de: 1.85, para: null }]);
      expect(bilhete().selecoes.map((s) => s.selecao)).toEqual(["pal-sao:1x2:fora"]);
    });

    it("sem mudanca de preco nao muda nada", () => {
      bilhete().adicionar(flaCasa);

      expect(bilhete().atualizarOdds(precos([["fla-cor:1x2:casa", { odd: 1.85, versao: 1 }]]))).toEqual([]);
      expect(bilhete().selecoes).toEqual([flaCasa]);
    });
  });
});

describe("aplicarPreco (tempo real)", () => {
  beforeEach(() => useBilhete.getState().limpar());

  it("troca odd e versao da selecao que esta no bilhete e ignora as outras", () => {
    useBilhete.getState().adicionar(selecao("j1:1x2:casa", "j1:1x2", 1.85));
    useBilhete.getState().adicionar(selecao("j2:1x2:fora", "j2:1x2", 3.1));

    useBilhete.getState().aplicarPreco("j1:1x2:casa", 2.05, 7);
    useBilhete.getState().aplicarPreco("j9:1x2:casa", 9.9, 1);

    const [a, b] = useBilhete.getState().selecoes;
    expect([a.odd, a.versao]).toEqual([2.05, 7]);
    expect(b.odd).toBe(3.1);
  });

  it("sem odd (suspensa/removida) nao mexe: o aceite recusa e a tela explica", () => {
    useBilhete.getState().adicionar(selecao("j1:1x2:casa", "j1:1x2", 1.85));
    const antes = useBilhete.getState().selecoes;

    useBilhete.getState().aplicarPreco("j1:1x2:casa", null, 8);

    expect(useBilhete.getState().selecoes).toBe(antes);
  });
});

describe("regra uma selecao por jogo (multipla padrao)", () => {
  it("aponta o jogo com 2+ selecoes e quantas", () => {
    expect(jogosRepetidos([flaCasa, flaAmbasSim, palFora])).toEqual([{ jogo: "fla-cor", descricaoJogo: "fla-cor", quantidade: 2 }]);
  });

  it("jogos diferentes nao repetem", () => {
    expect(jogosRepetidos([flaCasa, palFora])).toEqual([]);
  });

  it("mensagem clara, no mesmo texto do motivo da casa", () => {
    expect(mensagemJogoRepetido({ jogo: "fla-cor", descricaoJogo: "Flamengo x Corinthians", quantidade: 2 })).toBe(
      "Múltipla aceita uma seleção por jogo: Flamengo x Corinthians tem 2 seleções no bilhete. Remova uma ou aposte em simples (combinar seleções do mesmo jogo será o Criar Aposta).",
    );
  });
});
