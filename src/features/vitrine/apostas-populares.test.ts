import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Node, sem localStorage: um em memoria antes de importar os stores (o persist captura o storage na criacao).
vi.hoisted(() => {
  const dados = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return dados.size;
    },
    clear: () => dados.clear(),
    getItem: (k) => dados.get(k) ?? null,
    key: (i) => [...dados.keys()][i] ?? null,
    removeItem: (k) => void dados.delete(k),
    setItem: (k, v) => void dados.set(k, String(v)),
  };
  Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
});

import { useBilhete } from "@/store/bilhete";
import { apostaPopularSchema, contextoDaPopular, selecaoDaPopular, type ApostaPopular } from "./api";
import { CartaoAposta } from "./aposta-sugerida";
import { adicionarPopular, CartaoPopular, popularNoBilhete } from "./apostas-populares";
import { SecaoPopulares } from "./vitrine";

const popular = (selecao: string, origem = "volume", apostas: number | null = 12): ApostaPopular => ({
  jogo: "j1",
  mercado: "j1:1x2",
  selecao,
  rotulo: "Arsenal",
  nomeMercado: "Resultado final",
  descricaoJogo: "Arsenal x Chelsea",
  competicao: "Premier League",
  inicio: "2026-12-20T15:00:00Z",
  odd: 1.85,
  versao: 7,
  apostas,
  origem,
});

beforeEach(() => useBilhete.getState().limpar());

describe("apostas populares", () => {
  it("o schema aceita a resposta do backend (fallback com apostas null)", () => {
    expect(apostaPopularSchema.parse({ ...popular("j1:1x2:casa", "destaque", null), competicao: null })).toMatchObject({
      origem: "destaque",
      apostas: null,
    });
  });

  it("renderiza o trilho com os cartoes, a odd e o volume", () => {
    const html = renderToStaticMarkup(
      createElement(SecaoPopulares, {
        populares: [popular("j1:1x2:casa"), { ...popular("j2:1x2:fora"), jogo: "j2", descricaoJogo: "Milan x Inter" }],
        bloqueada: false,
      }),
    );
    expect(html).toContain("Apostas populares");
    expect(html).toContain("Arsenal x Chelsea");
    expect(html).toContain("Milan x Inter");
    expect(html).toContain("1,85");
    expect(html).toContain("12 apostas recentes");
    expect(html.match(/Adicionar/g)).toHaveLength(2);
  });

  it("sem volume, os cartoes do fallback aparecem como Em destaque; lista vazia nao renderiza nada", () => {
    const html = renderToStaticMarkup(
      createElement(CartaoPopular, { aposta: popular("j1:1x2:casa", "destaque", null), bloqueada: false }),
    );
    expect(html).toContain("Em destaque");
    expect(contextoDaPopular(popular("x", "volume", 1))).toBe("1 aposta recente");
    expect(renderToStaticMarkup(createElement(SecaoPopulares, { populares: [], bloqueada: false }))).toBe("");
  });

  it("clicar em Adicionar coloca a selecao no bilhete, no preco do book, e o cartao vira No bilhete", () => {
    const p = popular("j1:1x2:casa");
    adicionarPopular(p);
    adicionarPopular(p); // segundo clique nao tira nem duplica

    expect(useBilhete.getState().selecoes).toEqual([{ ...selecaoDaPopular(p), sameGame: false }]);
    expect(useBilhete.getState().selecoes[0]).toMatchObject({
      odd: 1.85,
      versao: 7,
      descricaoJogo: "Arsenal x Chelsea",
    });
    expect(popularNoBilhete(useBilhete.getState().selecoes, p)).toBe(true);
    expect(popularNoBilhete(useBilhete.getState().selecoes, popular("j1:1x2:fora"))).toBe(false);
    // (o SSR do zustand le o estado inicial: o cartao com noBilhete vem direto do CartaoAposta)
    const html = renderToStaticMarkup(
      createElement(CartaoAposta, {
        rotulo: "x",
        cabecalho: "x",
        pernas: [p],
        odd: p.odd,
        noBilhete: true,
        bloqueada: false,
        onAdicionar: () => {},
      }),
    );
    expect(html).toContain("No bilhete");
    expect(html).toMatch(/<button[^>]*disabled=""/);
  });

  it("conta bloqueada: botao desabilitado com o aviso", () => {
    const html = renderToStaticMarkup(
      createElement(CartaoPopular, { aposta: popular("j1:1x2:casa"), bloqueada: true }),
    );
    expect(html).toContain("Conta bloqueada: procure seu gerente");
    expect(html).toMatch(/<button[^>]*disabled=""/);
  });
});
