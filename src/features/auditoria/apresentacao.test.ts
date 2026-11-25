import { describe, expect, it } from "vitest";
import type { ClienteResposta } from "@/lib/api/tipos";
import { formatarDataHora, formatoReais } from "@/lib/formatos";
import {
  ACOES,
  corDaAcao,
  detalhesLegiveis,
  FILTRO_INICIAL,
  montarConsultaAuditoria,
  nomeDoCliente,
  rotuloDaAcao,
  rotuloDoAtor,
} from "./apresentacao";

const ANA = "5ae9be18-0000-4000-8000-000000000001";
const GERENTE = "7f120793-45de-4488-8877-b059e96703bb";
const ADMIN = "1b2c3d4e-0000-4000-8000-000000000002";

describe("rotulo e cor por acao", () => {
  it("cada acao valida tem rotulo legivel e cor propria", () => {
    expect(ACOES.map((a) => rotuloDaAcao(a.valor))).toEqual([
      "Crédito liberado",
      "Bilhete liquidado",
      "Conta bloqueada",
      "Conta desbloqueada",
    ]);
    expect(corDaAcao("CreditoLiberado")).toContain("emerald");
    expect(corDaAcao("BilheteLiquidado")).toContain("sky");
    expect(corDaAcao("ContaBloqueada")).toContain("rose");
    expect(corDaAcao("ContaDesbloqueada")).toContain("amber");
    expect(new Set(ACOES.map((a) => a.cor)).size).toBe(ACOES.length);
  });

  it("acao desconhecida: o proprio nome e cor neutra", () => {
    expect(rotuloDaAcao("FechamentoSemanal")).toBe("FechamentoSemanal");
    expect(corDaAcao("FechamentoSemanal")).toBe("bg-muted text-muted-foreground");
  });
});

describe("detalhesLegiveis", () => {
  it("CreditoLiberado: o valor em reais", () => {
    expect(detalhesLegiveis({ acao: "CreditoLiberado", detalhes: { valor: "200.00", idLiberacao: "lib-1" } })).toBe(
      formatoReais.format(200),
    );
  });

  it("BilheteLiquidado: resultado e premio", () => {
    expect(
      detalhesLegiveis({
        acao: "BilheteLiquidado",
        detalhes: { resultado: "Ganho", premioCreditado: "92.50", selecoes: "fla-cor:1x2:casa=Won" },
      }),
    ).toBe(`Ganho, prêmio ${formatoReais.format(92.5)}`);
    expect(detalhesLegiveis({ acao: "BilheteLiquidado", detalhes: { resultado: "Perdido", premioCreditado: "0.00" } })).toBe(
      `Perdido, prêmio ${formatoReais.format(0)}`,
    );
  });

  it("ContaBloqueada: o motivo", () => {
    expect(
      detalhesLegiveis({ acao: "ContaBloqueada", detalhes: { motivo: "conferencia de documentos", estadoAnterior: "Ativa" } }),
    ).toBe("conferencia de documentos");
  });

  it("ContaDesbloqueada: traco, ou o motivo opcional quando houver", () => {
    expect(detalhesLegiveis({ acao: "ContaDesbloqueada", detalhes: { motivo: null, estadoAnterior: "Bloqueada" } })).toBe("—");
    expect(detalhesLegiveis({ acao: "ContaDesbloqueada", detalhes: { motivo: "acerto recebido" } })).toBe("acerto recebido");
  });

  it("valor nao numerico aparece como veio; acao desconhecida mostra os pares", () => {
    expect(detalhesLegiveis({ acao: "CreditoLiberado", detalhes: { valor: "abc" } })).toBe("abc");
    expect(detalhesLegiveis({ acao: "Outra", detalhes: { a: "1", b: null } })).toBe("a: 1 · b: –");
  });
});

describe("nomeDoCliente", () => {
  const clientes: ClienteResposta[] = [
    { clientId: ANA, nome: "Ana Lima", email: "ana@exemplo.com", cpf: "52998224725", cadastradoEm: "2026-11-24T13:00:00Z" },
  ];

  it("resolve o clientId pelo nome da lista (sem diferenciar maiusculas)", () => {
    expect(nomeDoCliente(ANA, clientes)).toBe("Ana Lima");
    expect(nomeDoCliente(ANA.toUpperCase(), clientes)).toBe("Ana Lima");
  });

  it("fora da lista (ou lista ainda nao carregada): o id", () => {
    expect(nomeDoCliente("ffffffff-0000-4000-8000-000000000009", clientes)).toBe("ffffffff-0000-4000-8000-000000000009");
    expect(nomeDoCliente(ANA, undefined)).toBe(ANA);
  });

  it("evento sem cliente: traco", () => {
    expect(nomeDoCliente(null, clientes)).toBe("–");
  });
});

describe("rotuloDoAtor", () => {
  it("perfil + 'você' para o proprio usuario, mesmo com e-mail", () => {
    expect(rotuloDoAtor({ atorPerfil: "Gerente", atorUsuarioId: GERENTE, atorEmail: "gerente@duplachance.dev" }, GERENTE)).toEqual({
      texto: "Gerente · você",
      tipo: "voce",
    });
  });

  it("perfil + e-mail para os outros", () => {
    expect(rotuloDoAtor({ atorPerfil: "Admin", atorUsuarioId: ADMIN, atorEmail: "admin@duplachance.dev" }, GERENTE)).toEqual({
      texto: "Admin · admin@duplachance.dev",
      tipo: "email",
    });
  });

  it("evento antigo sem e-mail: perfil + id", () => {
    expect(rotuloDoAtor({ atorPerfil: "Admin", atorUsuarioId: ADMIN, atorEmail: null }, GERENTE)).toEqual({
      texto: `Admin · ${ADMIN}`,
      tipo: "id",
    });
  });
});

describe("data do evento em Brasilia", () => {
  it("o instante UTC da API aparece no horario de Brasilia", () => {
    expect(formatarDataHora("2026-11-24T16:23:56.123+00:00")).toBe("24/11/2026 13:23");
    expect(formatarDataHora("2026-11-25T02:10:00Z")).toBe("24/11/2026 23:10");
  });
});

describe("montarConsultaAuditoria", () => {
  it("so o limite quando nao ha filtro", () => {
    expect(montarConsultaAuditoria(FILTRO_INICIAL)).toBe("limite=200");
  });

  it("acao, cliente e periodo cobrindo os dias inteiros em Brasilia", () => {
    const q = new URLSearchParams(
      montarConsultaAuditoria({ acao: "ContaBloqueada", clienteId: ANA, de: "2026-11-20", ate: "2026-11-24", limite: 50 }),
    );
    expect(q.get("acao")).toBe("ContaBloqueada");
    expect(q.get("clienteId")).toBe(ANA);
    expect(q.get("de")).toBe("2026-11-20T00:00:00-03:00");
    expect(q.get("ate")).toBe("2026-11-24T23:59:59.999-03:00");
    expect(q.get("limite")).toBe("50");
  });
});
