import { describe, expect, it } from "vitest";
import { acimaDoLimite, oddClicavel, type Mercado } from "./api";
import { categoriasDoTipo, gradePlacar, linhaDoTipo, montarBlocos } from "./blocos-mercado";
import { selecaoCoberta } from "@/features/criar-aposta/regras";

// Placar exato do modelo da casa: "{jogo}:placar_exato:{casa}-{fora}" de 0-0 a 4-4 + "outro".
function placar(max = 4): Mercado {
  const selecoes = [];
  for (let c = 0; c <= max; c++)
    for (let f = 0; f <= max; f++)
      selecoes.push({ selecao: `j:placar_exato:${c}-${f}`, rotulo: `Arsenal ${c} x ${f} Chelsea`, odd: 5 + c + f, estado: "Open", versao: 1 });
  selecoes.push({ selecao: "j:placar_exato:outro", rotulo: "Outro placar", odd: 40, estado: "Open", versao: 1 });
  return { mercado: "j:placar_exato", nome: "Placar exato", aberto: true, selecoes };
}

describe("placar exato em grade", () => {
  it("monta a grade casa x fora com o outro placar separado", () => {
    const g = gradePlacar(placar());
    expect(g.celulas).toHaveLength(5);
    expect(g.celulas.every((l) => l.length === 5)).toBe(true);
    expect(g.celulas[2][1]?.selecao).toBe("j:placar_exato:2-1");
    expect(g.celulas[0][3]?.rotulo).toBe("Arsenal 0 x 3 Chelsea");
    expect(g.outro?.selecao).toBe("j:placar_exato:outro");
  });

  it("opcao ausente vira celula vazia", () => {
    const m = placar(2);
    m.selecoes = m.selecoes.filter((s) => !s.selecao.endsWith(":1-1"));
    const g = gradePlacar(m);
    expect(g.celulas[1][1]).toBeNull();
    expect(g.celulas[1][0]?.selecao).toBe("j:placar_exato:1-0");
  });

  it("vira um bloco proprio de placar no detalhe", () => {
    const blocos = montarBlocos({ jogo: "j", esporte: "futebol" }, [placar()]);
    expect(blocos).toHaveLength(1);
    expect(blocos[0].tipo).toBe("placar");
  });

  it("placar exato (inclusive o outro placar) entra no Criar aposta; escanteios nao", () => {
    expect(selecaoCoberta("j", "j:placar_exato")).toBe(true);
    expect(selecaoCoberta("j", "j:placar_exato")).toBe(true);
    expect(selecaoCoberta("j", "j:gols_exatos")).toBe(true);
    expect(selecaoCoberta("j", "j:escanteios_total_9.5")).toBe(false);
    expect(selecaoCoberta("j", "j:1x2")).toBe(true);
  });
});

describe("mercados novos do modelo e de tempo", () => {
  it("categorias", () => {
    expect(categoriasDoTipo("placar_exato")).toEqual(["populares", "gols"]);
    expect(categoriasDoTipo("empate_anula")).toEqual(["populares"]);
    for (const t of ["gols_exatos", "par_impar", "total_casa_1.5", "sem_sofrer_fora", "margem_vitoria", "times_marcam", "primeiro_marcar"])
      expect(categoriasDoTipo(t)).toEqual(["gols"]);
    expect(categoriasDoTipo("hcp_europeu_-1")).toEqual(["asiaticos"]);
    for (const t of ["primeiro_tempo_1x2", "segundo_tempo_total_1.5", "intervalo_final"]) expect(categoriasDoTipo(t)).toEqual(["tempo"]);
  });

  it("total do time e handicap europeu viram blocos com seletor de linha (linha com sinal +)", () => {
    expect(linhaDoTipo("hcp_europeu_+1")).toBe(1);
    expect(linhaDoTipo("handicap_+0.5")).toBe(0.5);
    const mk = (tipo: string, nome: string): Mercado => ({
      mercado: `j:${tipo}`, nome, aberto: true,
      selecoes: [{ selecao: `j:${tipo}:mais`, rotulo: "Mais", odd: 1.9, estado: "Open", versao: 1 }],
    });
    const blocos = montarBlocos({ jogo: "j", esporte: "futebol" }, [
      mk("total_casa_0.5", "Total de gols Arsenal 0.5"), mk("total_casa_1.5", "Total de gols Arsenal 1.5"),
      mk("hcp_europeu_-1", "Handicap europeu (Arsenal -1)"), mk("hcp_europeu_+1", "Handicap europeu (Arsenal +1)"),
    ]);
    expect(blocos.map((b) => [b.tipo, b.titulo])).toEqual([["linhas", "Total de gols Arsenal"], ["linhas", "Handicap europeu"]]);
  });
});

// Cap de Risco:OddMaximaPorSelecao (GET /api/risco/limites). O aceite recusa odd > cap; no cap exato aceita.
const recusadaNoAceite = (odd: number, cap: number) => odd > cap;

describe("placar exato acima do limite da casa", () => {
  function placarComCauda(): Mercado {
    const m = placar();
    // Cauda do modelo: placares improvaveis acima de 500.
    m.selecoes = m.selecoes.map((s) => (s.selecao.endsWith(":4-4") ? { ...s, odd: 900 } : s.selecao.endsWith(":0-4") ? { ...s, odd: 500 } : s.selecao.endsWith(":4-0") ? { ...s, odd: 500.5 } : s));
    return m;
  }

  it("a grade continua completa: as celulas acima do cap aparecem (cinza), nao somem", () => {
    const g = gradePlacar(placarComCauda());
    expect(g.celulas.flat().filter(Boolean)).toHaveLength(25);
    expect(g.celulas[4][4]?.odd).toBe(900);
    expect(acimaDoLimite(g.celulas[4][4]!.odd, 500)).toBe(true);
    expect(acimaDoLimite(g.celulas[4][0]!.odd, 500)).toBe(true);
    expect(acimaDoLimite(g.celulas[0][4]!.odd, 500)).toBe(false); // no cap exato: clicavel (o aceite aceita)
  });

  it("nenhuma celula clicavel gera recusa por odd maxima por selecao", () => {
    const g = gradePlacar(placarComCauda());
    const cap = 500;
    const celulas = [...g.celulas.flat(), g.outro].filter((s): s is NonNullable<typeof s> => s !== null);
    const clicaveis = celulas.filter((s) => oddClicavel(s, true, false) && !acimaDoLimite(s.odd, cap));
    expect(clicaveis.length).toBe(24);
    expect(clicaveis.some((s) => recusadaNoAceite(s.odd!, cap))).toBe(false);
    // E toda celula que o aceite recusaria esta desabilitada.
    expect(celulas.filter((s) => recusadaNoAceite(s.odd!, cap)).every((s) => acimaDoLimite(s.odd, cap))).toBe(true);
  });

  it("sem o limite carregado nada e marcado; odd nula nunca e 'acima'", () => {
    expect(acimaDoLimite(900, undefined)).toBe(false);
    expect(acimaDoLimite(null, 500)).toBe(false);
  });
});
