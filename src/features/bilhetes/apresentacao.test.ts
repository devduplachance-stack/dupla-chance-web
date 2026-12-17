import { describe, expect, it } from "vitest";
import {
  corDoStatus,
  descricaoDaSelecao,
  desfechoDaSelecao,
  maisRecentesPrimeiro,
  placarFinal,
  premioDoBilhete,
  resultadoDaSelecao,
  rotuloDoPlacar,
  rotuloDoTipo,
} from "./apresentacao";

describe("corDoStatus", () => {
  it("Aberto azul, Ganho verde, Perdido vermelho", () => {
    expect(corDoStatus("Aberto")).toBe("pill-wait");
    expect(corDoStatus("Ganho")).toBe("pill-ok");
    expect(corDoStatus("Perdido")).toBe("pill-bad");
    expect(corDoStatus("Devolvido")).toBe("pill-info");
    expect(corDoStatus("Cashout")).toBe("pill-gold");
  });

  it("status desconhecido fica neutro", () => {
    expect(corDoStatus("Cancelado")).toBe("pill-neutral");
  });
});

describe("rotuloDoTipo", () => {
  it("acentua Multipla e mantem Simples", () => {
    expect(rotuloDoTipo("Multipla")).toBe("Múltipla");
    expect(rotuloDoTipo("Simples")).toBe("Simples");
  });

  it("mostra o Criar Aposta (combo do mesmo jogo) por extenso", () => {
    expect(rotuloDoTipo("CriarAposta")).toBe("Criar aposta");
  });
});

describe("premioDoBilhete", () => {
  const base = { premioPotencial: 92.5, valor: 50 };

  it("Aberto: premio potencial", () => {
    expect(premioDoBilhete({ ...base, status: "Aberto" })).toEqual({ rotulo: "Prêmio potencial", valor: 92.5 });
  });

  it("Ganho: o valor pago pela API (multipla com perna devolvida paga menos que o potencial)", () => {
    expect(premioDoBilhete({ ...base, status: "Ganho", valorPago: 92.5 })).toEqual({
      rotulo: "Valor pago",
      valor: 92.5,
    });
    expect(premioDoBilhete({ ...base, status: "Ganho", valorPago: 61 })).toEqual({ rotulo: "Valor pago", valor: 61 });
  });

  it("Ganho sem valor pago (liquidado antes): premio potencial", () => {
    expect(premioDoBilhete({ ...base, status: "Ganho", valorPago: null })).toEqual({
      rotulo: "Valor pago",
      valor: 92.5,
    });
  });

  it("Perdido: paga zero", () => {
    expect(premioDoBilhete({ ...base, status: "Perdido", valorPago: 0 })).toEqual({ rotulo: "Valor pago", valor: 0 });
    expect(premioDoBilhete({ ...base, status: "Perdido" })).toEqual({ rotulo: "Valor pago", valor: 0 });
  });

  it("Linha de quarto: meio ganho paga a metade da odd; meio perdido devolve metade (status Perdido)", () => {
    expect(premioDoBilhete({ ...base, status: "Ganho", valorPago: 155 })).toEqual({ rotulo: "Valor pago", valor: 155 });
    expect(premioDoBilhete({ ...base, status: "Perdido", valorPago: 25 })).toEqual({ rotulo: "Valor pago", valor: 25 });
  });

  it("Cashout: o valor pago no encerramento", () => {
    expect(premioDoBilhete({ ...base, status: "Cashout", valorPago: 42.1 })).toEqual({
      rotulo: "Valor do cashout",
      valor: 42.1,
    });
  });

  it("Devolvido: o valor apostado volta", () => {
    expect(premioDoBilhete({ ...base, status: "Devolvido", valorPago: 50 })).toEqual({
      rotulo: "Valor devolvido",
      valor: 50,
    });
    expect(premioDoBilhete({ ...base, status: "Devolvido" })).toEqual({ rotulo: "Valor devolvido", valor: 50 });
  });
});

describe("resultadoDaSelecao", () => {
  it("Won/Lost/Void viram Ganhou/Perdeu/Devolvida com a cor do selo", () => {
    expect(resultadoDaSelecao("Won")).toEqual({ rotulo: "Ganhou", cor: "pill-ok" });
    expect(resultadoDaSelecao("Lost")).toEqual({ rotulo: "Perdeu", cor: "pill-bad" });
    expect(resultadoDaSelecao("Void")).toEqual({ rotulo: "Devolvida", cor: "pill-info" });
  });

  it("linha de quarto: HalfWon/HalfLost viram Meio ganho/Meio perdido", () => {
    expect(resultadoDaSelecao("HalfWon")).toEqual({ rotulo: "Meio ganho", cor: "pill-ok" });
    expect(resultadoDaSelecao("HalfLost")).toEqual({ rotulo: "Meio perdido", cor: "pill-bad" });
  });

  it("sem resultado (jogo nao terminou): null; desconhecido: neutro", () => {
    expect(resultadoDaSelecao(null)).toBeNull();
    expect(resultadoDaSelecao(undefined)).toBeNull();
    expect(resultadoDaSelecao("Pending")).toEqual({ rotulo: "Pending", cor: "pill-neutral" });
  });

  it("sem resultado e aguardando liquidacao manual: selo de alerta", () => {
    expect(resultadoDaSelecao(null, true)).toEqual({ rotulo: "Aguardando liquidação manual", cor: "pill-alerta" });
    expect(resultadoDaSelecao("Won", true)).toEqual({ rotulo: "Ganhou", cor: "pill-ok" }); // ja resolvida
  });
});

describe("descricaoDaSelecao", () => {
  it("usa o que o bilhete congelou no aceite (o jogo pode ja ter saido do book)", () => {
    expect(
      descricaoDaSelecao({
        selecao: "fla-cor:handicap_-0.75:casa",
        mandante: "Flamengo",
        visitante: "Corinthians",
        competicao: "Brasileirão Série A",
        nomeMercado: "Handicap asiático",
        rotuloSelecao: "Flamengo -0.75",
      }),
    ).toEqual({
      rotulo: "Flamengo -0.75",
      nomeMercado: "Handicap asiático",
      descricaoJogo: "Flamengo x Corinthians",
      competicao: "Brasileirão Série A",
    });
  });

  it("bilhete antigo sem descricao: o id da selecao, sem mercado nem jogo", () => {
    expect(descricaoDaSelecao({ selecao: "fla-cor:1x2:casa", mandante: null, visitante: null })).toEqual({
      rotulo: "fla-cor:1x2:casa",
      nomeMercado: null,
      descricaoJogo: null,
      competicao: null,
    });
  });
});

describe("placarFinal", () => {
  it("mostra casa x fora; sem placar, null", () => {
    expect(placarFinal({ placarCasa: 2, placarFora: 1 })).toBe("2 x 1");
    expect(placarFinal({ placarCasa: 0, placarFora: 0 })).toBe("0 x 0");
    expect(placarFinal({ placarCasa: null, placarFora: null })).toBeNull();
    expect(placarFinal({})).toBeNull();
  });
});

describe("maisRecentesPrimeiro", () => {
  it("ordena pelo criadoEm, do mais recente ao mais antigo, sem alterar a entrada", () => {
    const entrada = [
      { id: "a", criadoEm: "2026-11-24T10:00:00Z" },
      { id: "b", criadoEm: "2026-11-24T12:00:00Z" },
      { id: "c", criadoEm: "2026-11-23T09:00:00Z" },
    ];
    expect(maisRecentesPrimeiro(entrada).map((b) => b.id)).toEqual(["b", "a", "c"]);
    expect(entrada.map((b) => b.id)).toEqual(["a", "b", "c"]);
  });
});

describe("desfechoDaSelecao (desistencia no tenis, jogo cancelado/abandonado)", () => {
  it("desistencia: Vencedor liquidado pela desistencia; games devolvidos por partida incompleta", () => {
    expect(desfechoDaSelecao({ resultado: "Won", encerramentoJogo: "Desistencia" })).toBe("Liquidada pela desistência");
    expect(desfechoDaSelecao({ resultado: "Lost", encerramentoJogo: "Desistencia" })).toBe(
      "Liquidada pela desistência",
    );
    expect(desfechoDaSelecao({ resultado: "Void", encerramentoJogo: "Desistencia" })).toBe(
      "Desistência: partida incompleta",
    );
  });

  it("cancelado e abandonado ganham a nota; fim normal ou em aberto, nenhuma", () => {
    expect(desfechoDaSelecao({ resultado: "Void", encerramentoJogo: "Cancelado" })).toBe("Jogo cancelado");
    expect(desfechoDaSelecao({ resultado: "Void", encerramentoJogo: "Abandonado" })).toBe("Jogo abandonado");
    expect(desfechoDaSelecao({ resultado: "Won", encerramentoJogo: null })).toBeNull();
    expect(desfechoDaSelecao({ resultado: "Won" })).toBeNull();
    expect(desfechoDaSelecao({ resultado: null, encerramentoJogo: "Desistencia" })).toBeNull();
  });

  it("o placar da desistencia e o do momento em que ela aconteceu", () => {
    expect(rotuloDoPlacar({ encerramentoJogo: "Desistencia" })).toBe("na desistência");
    expect(rotuloDoPlacar({ encerramentoJogo: null })).toBe("final");
  });
});
