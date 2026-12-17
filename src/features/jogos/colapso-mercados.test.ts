import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Node, sem localStorage: um em memoria antes de importar o store (o persist captura o storage na criacao).
const memoria = vi.hoisted(() => {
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
  return storage;
});

import { CHAVE_MERCADOS_ABERTOS, useMercadosAbertos } from "@/store/mercados-abertos";
import type { Jogo, Mercado } from "./api";
import { montarBlocos, type Bloco } from "./blocos-mercado";
import { ABERTOS_SEM_TOPO, blocoAberto, tipoDoBloco, tiposAbertosPorPadrao, TIPOS_TOPO } from "./colapso-mercados";
import { BlocoMercado, CLASSE_LISTA_MERCADOS, MercadosDoJogo } from "./detalhe-jogo";

function mercado(tipo: string, nome: string, ops: [string, string, number][]): Mercado {
  return {
    mercado: `j:${tipo}`,
    nome,
    aberto: true,
    selecoes: ops.map(([op, rotulo, odd]) => ({ selecao: `j:${tipo}:${op}`, rotulo, odd, estado: "Open", versao: 1 })),
  };
}

const ml = mercado("1x2", "Resultado final", [
  ["casa", "Fortaleza", 2.1],
  ["empate", "Empate", 3.3],
  ["fora", "Ceará", 3.6],
]);
const dc = mercado("dupla_chance", "Dupla chance", [
  ["1x", "Fortaleza ou empate", 1.3],
  ["x2", "Empate ou Ceará", 1.7],
]);
const ea = mercado("empate_anula", "Empate anula", [
  ["casa", "Fortaleza", 1.5],
  ["fora", "Ceará", 2.5],
]);
const btts = mercado("ambas_marcam", "Ambas marcam", [
  ["sim", "Sim", 1.9],
  ["nao", "Não", 1.85],
]);
const t25 = mercado("total_gols_2.5", "Total de gols 2.5", [
  ["mais", "Mais de 2.5", 1.95],
  ["menos", "Menos de 2.5", 1.85],
]);
const t35 = mercado("total_gols_3.5", "Total de gols 3.5", [
  ["mais", "Mais de 3.5", 3.1],
  ["menos", "Menos de 3.5", 1.36],
]);
const h = mercado("handicap_-0.75", "Handicap", [
  ["casa", "Fortaleza -0.75", 2.05],
  ["fora", "Ceará +0.75", 1.8],
]);
const esc = mercado("escanteios_total_9.5", "Total de escanteios 9.5", [
  ["mais", "Mais de 9.5", 1.9],
  ["menos", "Menos de 9.5", 1.9],
]);
const par = mercado("par_impar", "Par ou ímpar", [
  ["par", "Par", 1.9],
  ["impar", "Ímpar", 1.9],
]);

const jogo = (mercados: Mercado[], esporte = "futebol") =>
  ({ jogo: "j", esporte, mercados, mandante: "Fortaleza", visitante: "Ceará" }) as unknown as Jogo;

const futebol = jogo([ml, dc, ea, btts, t25, t35, h, esc, par]);
const blocos = montarBlocos(futebol, futebol.mercados);
const padrao = tiposAbertosPorPadrao("j", blocos);

/** Renderiza o bloco como a pagina faz (estado do store) e diz se o <details> saiu aberto. */
function renderAberto(b: Bloco): boolean {
  const tipo = tipoDoBloco("j", b);
  const aberto = blocoAberto(tipo, padrao, useMercadosAbertos.getState().preferencias);
  const html = renderToStaticMarkup(
    createElement(BlocoMercado, {
      jogo: futebol,
      bloco: b,
      bloqueada: false,
      aberto,
      onAlternar: () => useMercadosAbertos.getState().alternar(tipo, aberto),
    }),
  );
  return /^<details[^>]*\bopen=""/.test(html);
}

/** O clique no cabecalho chama onAlternar com o estado atual (o que o summary faz). */
function clicarCabecalho(b: Bloco) {
  const tipo = tipoDoBloco("j", b);
  useMercadosAbertos.getState().alternar(tipo, blocoAberto(tipo, padrao, useMercadosAbertos.getState().preferencias));
}

const bloco = (titulo: string) => blocos.find((b) => b.titulo === titulo)!;

beforeEach(() => {
  memoria.clear();
  useMercadosAbertos.setState({ preferencias: {} });
});

describe("mercados colapsados por padrao", () => {
  it("os 5 populares do topo comecam abertos; o resto, fechado", () => {
    expect(TIPOS_TOPO).toEqual(["1x2", "dupla_chance", "empate_anula", "ambas_marcam", "total_gols_"]);
    const estado = Object.fromEntries(blocos.map((b) => [b.titulo, renderAberto(b)]));
    expect(estado).toEqual({
      "Resultado final": true,
      "Dupla chance": true,
      "Empate anula": true,
      "Ambas marcam": true,
      "Total de Gols": true,
      "Handicap Asiático": false,
      "Total de escanteios": false,
      "Par ou ímpar": false,
    });
  });

  it("fechado: details sem open (o navegador mostra so o summary: nome + chevron)", () => {
    const html = renderToStaticMarkup(
      createElement(BlocoMercado, {
        jogo: futebol,
        bloco: bloco("Par ou ímpar"),
        bloqueada: false,
        aberto: false,
        onAlternar: () => {},
      }),
    );
    expect(html).toMatch(/^<details(?![^>]*\bopen)/);
    expect(html).toContain("Par ou ímpar");
    expect(html).toContain("lucide-chevron-down");
  });

  it("clicar no cabecalho expande e clicar de novo colapsa (topo e nao-topo)", () => {
    const fechado = bloco("Total de escanteios");
    expect(renderAberto(fechado)).toBe(false);
    clicarCabecalho(fechado);
    expect(renderAberto(fechado)).toBe(true);
    clicarCabecalho(fechado);
    expect(renderAberto(fechado)).toBe(false);

    const topo = bloco("Resultado final");
    clicarCabecalho(topo);
    expect(renderAberto(topo)).toBe(false);
    clicarCabecalho(topo);
    expect(renderAberto(topo)).toBe(true);
  });

  it("a escolha vale por tipo de mercado (outro jogo com escanteios tambem abre) e fica no store persistido", () => {
    clicarCabecalho(bloco("Total de escanteios"));
    expect(useMercadosAbertos.getState().preferencias).toEqual({ escanteios_total_: true });
    const outro = montarBlocos({ jogo: "k", esporte: "futebol" }, [
      { ...esc, mercado: "k:escanteios_total_8.5", selecoes: [] },
    ]);
    expect(blocoAberto(tipoDoBloco("k", outro[0]), new Set(), useMercadosAbertos.getState().preferencias)).toBe(true);
  });

  it("lembra no localStorage e volta ao reidratar (nova aba/recarga)", async () => {
    clicarCabecalho(bloco("Par ou ímpar"));
    clicarCabecalho(bloco("Dupla chance"));
    expect(JSON.parse(memoria.getItem(CHAVE_MERCADOS_ABERTOS)!).state).toEqual({
      preferencias: { par_impar: true, dupla_chance: false },
    });
    useMercadosAbertos.setState({ preferencias: {} }, false);
    memoria.setItem(
      CHAVE_MERCADOS_ABERTOS,
      JSON.stringify({ state: { preferencias: { par_impar: true } }, version: 0 }),
    );
    await useMercadosAbertos.persist.rehydrate();
    expect(renderAberto(bloco("Par ou ímpar"))).toBe(true);
    expect(renderAberto(bloco("Dupla chance"))).toBe(true);
  });

  it("o padrao nao depende do filtro de categoria (calculado sobre todos os blocos)", () => {
    const soGols = montarBlocos(futebol, [t25, t35, par]);
    expect(soGols.map((b) => blocoAberto(tipoDoBloco("j", b), padrao, {}))).toEqual([true, false]);
  });

  it("jogo sem nenhum mercado do topo (tenis/NBA): abrem os primeiros do book", () => {
    const tenis = ["vencedor", "total_games_22.5", "handicap_games_-3.5", "set_1", "set_2", "aces", "tiebreak"].map(
      (t) =>
        mercado(t, t, [
          ["a", "A", 1.9],
          ["b", "B", 1.9],
        ]),
    );
    const bs = montarBlocos({ jogo: "j", esporte: "tenis" }, tenis);
    const abertos = tiposAbertosPorPadrao("j", bs);
    expect(abertos.size).toBe(ABERTOS_SEM_TOPO);
    expect(bs.map((b) => abertos.has(tipoDoBloco("j", b)))).toEqual([true, true, true, true, true, false, false]);
  });

  it("desktop: coluna unica, um mercado por linha (sem grade de 2 colunas em nenhuma largura)", () => {
    expect(CLASSE_LISTA_MERCADOS.split(" ")).toContain("flex-col");
    expect(CLASSE_LISTA_MERCADOS).not.toMatch(/grid-cols|col-span/);

    const html = renderToStaticMarkup(
      createElement(MercadosDoJogo, {
        jogo: futebol,
        bloqueada: false,
        categoria: "todos",
        onCategoria: () => {},
        criarAposta: false,
        onCriarAposta: () => {},
      }),
    );
    const lista = /<div data-lista-mercados="[^"]*" class="([^"]*)">([\s\S]*)<\/div>$/.exec(html);
    expect(lista).not.toBeNull();
    expect(lista![1]).toBe(CLASSE_LISTA_MERCADOS);
    // Nenhum bloco ocupa "2 colunas" (o placar exato tinha md:col-span-2).
    expect(lista![2]).not.toMatch(/col-span/);
    // Os filhos da lista sao os blocos, na ordem do book: topo aberto, resto fechado.
    const blocosHtml = [...lista![2].matchAll(/<details( open="")? class="group cartao[^"]*">[\s\S]*?<h3[^>]*>([^<]*)<\/h3>/g)];
    expect(blocosHtml.map((m) => [m[2], m[1] !== undefined])).toEqual([
      ["Resultado final", true],
      ["Dupla chance", true],
      ["Empate anula", true],
      ["Ambas marcam", true],
      ["Total de Gols", true],
      ["Handicap Asiático", false],
      ["Total de escanteios", false],
      ["Par ou ímpar", false],
    ]);
  });
});
