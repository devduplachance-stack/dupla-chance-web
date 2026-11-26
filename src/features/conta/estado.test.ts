import { describe, expect, it } from "vitest";
import type { ContaResposta } from "@/lib/api/tipos";
import {
  contaBloqueada,
  corDoEstado,
  detalhesDoBloqueio,
  mensagemContaBloqueada,
  podeQuitarPendencia,
  rotuloDoEstado,
} from "./estado";

const CLIENTE = "9d351f8c-6ab4-4576-ae54-4adcafe725ab";
const GERENTE = "7f120793-45de-4488-8877-b059e96703bb";
const EM = "2026-11-24T15:55:40.6388391+00:00"; // 12:55 em Brasilia

// As duas formas que GET /api/carteira/{id}/conta devolve para uma conta bloqueada.
const bloqueadaVistaPelaGestao: ContaResposta = {
  clienteId: CLIENTE,
  estado: "Bloqueada",
  podeApostar: false,
  bloqueio: { em: EM, motivo: "conferencia de documentos", bloqueadoPor: GERENTE, bloqueadoPorEmail: "gerente@duplachance.dev", bloqueadoPorSistema: false },
};
const bloqueadaVistaPeloCliente: ContaResposta = {
  clienteId: CLIENTE,
  estado: "Bloqueada",
  podeApostar: false,
  bloqueio: { em: EM, motivo: null, bloqueadoPor: null, bloqueadoPorEmail: null, bloqueadoPorSistema: null },
};

describe("corDoEstado e rotuloDoEstado", () => {
  it("Ativa verde, Pendente amarelo, Bloqueada vermelho", () => {
    expect(corDoEstado("Ativa")).toContain("emerald");
    expect(corDoEstado("Pendente")).toContain("amber");
    expect(corDoEstado("Bloqueada")).toContain("rose");
  });

  it("estado desconhecido fica neutro e com o proprio nome", () => {
    expect(corDoEstado("Encerrada")).toBe("bg-muted text-muted-foreground");
    expect(rotuloDoEstado("Encerrada")).toBe("Encerrada");
  });

  it("rotulos", () => {
    expect(rotuloDoEstado("Ativa")).toBe("Ativa");
    expect(rotuloDoEstado("Pendente")).toBe("Pendente (pagamento em aberto)");
    expect(rotuloDoEstado("Bloqueada")).toBe("Bloqueada");
  });
});

describe("detalhesDoBloqueio (visibilidade pelo que a API manda)", () => {
  it("gestao ve data, motivo e quem bloqueou", () => {
    expect(detalhesDoBloqueio(bloqueadaVistaPelaGestao)).toEqual({
      em: EM,
      motivo: "conferencia de documentos",
      bloqueadoPor: GERENTE,
      bloqueadoPorEmail: "gerente@duplachance.dev",
      bloqueadoPorSistema: false,
    });
  });

  it("cliente ve so a data: motivo e quem ficam de fora", () => {
    expect(detalhesDoBloqueio(bloqueadaVistaPeloCliente)).toEqual({
      em: EM,
      motivo: null,
      bloqueadoPor: null,
      bloqueadoPorEmail: null,
      bloqueadoPorSistema: false,
    });
  });

  it("bloqueio sem registro manual (pendencia vencida): sem data", () => {
    expect(detalhesDoBloqueio({ clienteId: CLIENTE, estado: "Bloqueada", podeApostar: false, bloqueio: null })).toEqual({
      em: null,
      motivo: null,
      bloqueadoPor: null,
      bloqueadoPorEmail: null,
      bloqueadoPorSistema: false,
    });
  });

  it("conta nao bloqueada: nenhum detalhe", () => {
    expect(detalhesDoBloqueio({ clienteId: CLIENTE, estado: "Ativa", podeApostar: true, bloqueio: null })).toBeNull();
    expect(contaBloqueada({ estado: "Pendente" })).toBe(false);
    expect(contaBloqueada(undefined)).toBe(false);
  });
});

describe("mensagemContaBloqueada", () => {
  it("com a data do bloqueio, no horario de Brasilia", () => {
    expect(mensagemContaBloqueada(EM)).toBe("Sua conta está bloqueada desde 24/11/2026 12:55. Procure seu gerente.");
  });

  it("sem data conhecida", () => {
    expect(mensagemContaBloqueada(null)).toBe("Sua conta está bloqueada. Procure seu gerente.");
  });
});

describe("podeQuitarPendencia (botao 'Quitar pendência')", () => {
  it("so aparece com a conta Pendente", () => {
    expect(podeQuitarPendencia({ estado: "Pendente" })).toBe(true);
  });

  it.each(["Ativa", "Bloqueada", "Desconhecido"])("nao aparece com a conta %s", (estado) => {
    expect(podeQuitarPendencia({ estado })).toBe(false);
  });

  it("nao aparece enquanto a conta nao carregou", () => {
    expect(podeQuitarPendencia(undefined)).toBe(false);
  });
});

describe("bloqueio automatico sinalizado pelo backend", () => {
  it("bloqueadoPorSistema true vira o sinal do detalhe; sem o campo, false", () => {
    const automatico: ContaResposta = {
      clienteId: CLIENTE,
      estado: "Bloqueada",
      podeApostar: false,
      bloqueio: {
        em: EM,
        motivo: "pendência vencida",
        bloqueadoPor: "5157e3a0-0000-4000-8000-000000000001",
        bloqueadoPorEmail: "sistema@duplachance",
        bloqueadoPorSistema: true,
      },
    };
    expect(detalhesDoBloqueio(automatico)?.bloqueadoPorSistema).toBe(true);
    expect(detalhesDoBloqueio(bloqueadaVistaPelaGestao)?.bloqueadoPorSistema).toBe(false);
  });
});
