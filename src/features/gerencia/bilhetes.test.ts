import { describe, expect, it } from "vitest";
import type { BilheteResposta } from "@/lib/api/tipos";
import { bilhetesDoCliente, montarLiquidacao, OPCOES_RESULTADO, resultadosJaApurados } from "./bilhetes";

const ANA = "98ca156a-cf7c-49ce-813b-3b6f887b6a35";
const BRUNO = "2f7133db-4dfb-48a4-93e0-f4f800499234";

function bilhete(id: string, clienteId: string, criadoEm: string, selecoes: string[] = ["fla-cor:1x2:casa"]): BilheteResposta {
  return {
    id,
    clienteId,
    tipo: selecoes.length > 1 ? "Multipla" : "Simples",
    valor: 10,
    oddTotal: 1.85,
    premioPotencial: 18.5,
    status: "Aberto",
    mesaDeRisco: false,
    criadoEm,
    liquidadoEm: null,
    selecoes: selecoes.map((s) => ({ selecao: s, mercado: s.split(":").slice(0, 2).join(":"), jogo: s.split(":")[0], odd: 1.85, aguardandoManual: false })),
  };
}

const todos = [
  bilhete("b1", ANA, "2026-11-24T10:00:00Z"),
  bilhete("b2", BRUNO, "2026-11-24T11:00:00Z"),
  bilhete("b3", ANA, "2026-11-24T12:00:00Z"),
  bilhete("b4", ANA, "2026-11-23T09:00:00Z"),
];

describe("bilhetesDoCliente", () => {
  it("devolve so os bilhetes do cliente, do mais recente ao mais antigo", () => {
    expect(bilhetesDoCliente(todos, ANA).map((b) => b.id)).toEqual(["b3", "b1", "b4"]);
    expect(bilhetesDoCliente(todos, BRUNO).map((b) => b.id)).toEqual(["b2"]);
  });

  it("compara o Guid sem diferenciar maiusculas", () => {
    expect(bilhetesDoCliente(todos, BRUNO.toUpperCase()).map((b) => b.id)).toEqual(["b2"]);
  });

  it("cliente sem bilhetes: lista vazia", () => {
    expect(bilhetesDoCliente(todos, "00000000-0000-0000-0000-000000000000")).toEqual([]);
  });

  it("nao altera a lista recebida", () => {
    const copia = [...todos];
    bilhetesDoCliente(todos, ANA);
    expect(todos).toEqual(copia);
  });
});

describe("montarLiquidacao", () => {
  const multipla = bilhete("m1", ANA, "2026-11-24T10:00:00Z", ["fla-cor:1x2:casa", "pal-sao:1x2:fora"]);

  it("com resultado para todas as selecoes, monta o corpo", () => {
    expect(montarLiquidacao(multipla, { "fla-cor:1x2:casa": "Won", "pal-sao:1x2:fora": "Lost" })).toEqual({
      resultados: { "fla-cor:1x2:casa": "Won", "pal-sao:1x2:fora": "Lost" },
    });
  });

  it("falta resultado de alguma selecao: null", () => {
    expect(montarLiquidacao(multipla, { "fla-cor:1x2:casa": "Won" })).toBeNull();
  });

  it("ignora resultados de selecoes que nao sao do bilhete", () => {
    expect(montarLiquidacao(bilhete("s1", ANA, "2026-11-24T10:00:00Z"), { "fla-cor:1x2:casa": "Lost", outra: "Won" })).toEqual({
      resultados: { "fla-cor:1x2:casa": "Lost" },
    });
  });
});

describe("liquidacao manual: opcoes e pernas ja apuradas", () => {
  it("o gerente pode marcar ganho, perda, devolvida e as metades de linha de quarto", () => {
    expect(OPCOES_RESULTADO.map(([v]) => v)).toEqual(["Won", "Lost", "Void", "HalfWon", "HalfLost"]);
  });

  it("perna ja apurada entra no corpo com o resultado dela; so a pendente falta escolher", () => {
    const b = bilhete("m1", ANA, "2026-11-24T10:00:00Z", ["fla-cor:escanteios_9.5:mais", "pal-sao:1x2:casa"]);
    b.selecoes[0] = { ...b.selecoes[0], aguardandoManual: true, placarCasa: 2, placarFora: 0 };
    b.selecoes[1] = { ...b.selecoes[1], resultado: "Won" };

    const iniciais = resultadosJaApurados(b);
    expect(iniciais).toEqual({ "pal-sao:1x2:casa": "Won" });
    expect(montarLiquidacao(b, iniciais)).toBeNull();
    expect(montarLiquidacao(b, { ...iniciais, "fla-cor:escanteios_9.5:mais": "HalfWon" })).toEqual({
      resultados: { "fla-cor:escanteios_9.5:mais": "HalfWon", "pal-sao:1x2:casa": "Won" },
    });
  });

  it("resultado desconhecido (ex.: Pending) nao entra como ja apurado", () => {
    const b = bilhete("m2", ANA, "2026-11-24T10:00:00Z");
    b.selecoes[0] = { ...b.selecoes[0], resultado: "Pending" };
    expect(resultadosJaApurados(b)).toEqual({});
  });
});
