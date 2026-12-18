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
      "Fechamento da semana",
      "Pendência quitada",
      "2FA desativado",
      "Fator de odds alterado",
      "Liquidação manual pendente",
      "Cashout",
      "Gerente criado",
      "Relatório semanal enviado",
    ]);
    expect(corDaAcao("CreditoLiberado")).toBe("pill-ok");
    expect(corDaAcao("BilheteLiquidado")).toBe("pill-info");
    expect(corDaAcao("ContaBloqueada")).toBe("pill-bad");
    expect(corDaAcao("ContaDesbloqueada")).toBe("pill-wait");
    expect(corDaAcao("FechamentoSemana")).toBe("pill-neutral");
    expect(corDaAcao("LiquidacaoPendenteManual")).toBe("pill-alerta");
    // A paleta tem 9 pills: as 9 acoes originais tem cor propria; as novas reusam a de uma acao parecida.
    expect(new Set(ACOES.slice(0, 9).map((a) => a.cor)).size).toBe(9);
    expect(corDaAcao("Cashout")).toBe(corDaAcao("PendenciaQuitada")); // dinheiro pago ao cliente
    expect(corDaAcao("GerenteCriado")).toBe("pill-info");
    expect(corDaAcao("RelatorioSemanalEnviado")).toBe("pill-neutral");
  });

  it("acao desconhecida: o proprio nome e cor neutra", () => {
    expect(rotuloDaAcao("FechamentoSemanal")).toBe("FechamentoSemanal");
    expect(corDaAcao("FechamentoSemanal")).toBe("pill-neutral");
  });
});

describe("detalhesLegiveis", () => {
  it("RelatorioSemanalEnviado: a semana e quantos destinatarios", () => {
    expect(
      detalhesLegiveis({
        acao: "RelatorioSemanalEnviado",
        detalhes: { inicio: "2026-12-07T08:00:00-03:00", fim: "2026-12-14T08:00:00-03:00", destinatarios: "2" },
      }),
    ).toBe("Semana 07/12/2026 a 14/12/2026 · 2 destinatário(s)");
  });

  it("LiquidacaoPendenteManual: a selecao e o placar final", () => {
    expect(
      detalhesLegiveis({
        acao: "LiquidacaoPendenteManual",
        detalhes: { jogo: "fla-cor", placar: "2-0", selecao: "fla-cor:escanteios_9.5:mais", mercado: "escanteios_9.5" },
      }),
    ).toBe("fla-cor:escanteios_9.5:mais · placar 2-0");
  });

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
    expect(
      detalhesLegiveis({ acao: "BilheteLiquidado", detalhes: { resultado: "Perdido", premioCreditado: "0.00" } }),
    ).toBe(`Perdido, prêmio ${formatoReais.format(0)}`);
  });

  it("ContaBloqueada: o motivo", () => {
    expect(
      detalhesLegiveis({
        acao: "ContaBloqueada",
        detalhes: { motivo: "conferencia de documentos", estadoAnterior: "Ativa" },
      }),
    ).toBe("conferencia de documentos");
  });

  it("ContaDesbloqueada: traco, ou o motivo opcional quando houver", () => {
    expect(
      detalhesLegiveis({ acao: "ContaDesbloqueada", detalhes: { motivo: null, estadoAnterior: "Bloqueada" } }),
    ).toBe("—");
    expect(detalhesLegiveis({ acao: "ContaDesbloqueada", detalhes: { motivo: "acerto recebido" } })).toBe(
      "acerto recebido",
    );
  });

  it("valor nao numerico aparece como veio; acao desconhecida mostra os pares", () => {
    expect(detalhesLegiveis({ acao: "CreditoLiberado", detalhes: { valor: "abc" } })).toBe("abc");
    expect(detalhesLegiveis({ acao: "Outra", detalhes: { a: "1", b: null } })).toBe("a: 1 · b: –");
  });
});

describe("nomeDoCliente", () => {
  const clientes: ClienteResposta[] = [
    {
      clientId: ANA,
      usuarioId: "u-ana",
      nome: "Ana Lima",
      email: "ana@exemplo.com",
      cpf: "52998224725",
      cadastradoEm: "2026-11-24T13:00:00Z",
    },
  ];

  it("resolve o clientId pelo nome da lista (sem diferenciar maiusculas)", () => {
    expect(nomeDoCliente(ANA, clientes)).toBe("Ana Lima");
    expect(nomeDoCliente(ANA.toUpperCase(), clientes)).toBe("Ana Lima");
  });

  it("fora da lista (ou lista ainda nao carregada): o id", () => {
    expect(nomeDoCliente("ffffffff-0000-4000-8000-000000000009", clientes)).toBe(
      "ffffffff-0000-4000-8000-000000000009",
    );
    expect(nomeDoCliente(ANA, undefined)).toBe(ANA);
  });

  it("evento sem cliente: traco", () => {
    expect(nomeDoCliente(null, clientes)).toBe("–");
  });
});

describe("rotuloDoAtor", () => {
  it("perfil + 'você' para o proprio usuario, mesmo com e-mail", () => {
    expect(
      rotuloDoAtor(
        { atorPerfil: "Gerente", atorUsuarioId: GERENTE, atorEmail: "gerente@duplachance.dev", atorSistema: false },
        GERENTE,
      ),
    ).toEqual({
      texto: "Gerente · você",
      tipo: "voce",
    });
  });

  it("perfil + e-mail para os outros", () => {
    expect(
      rotuloDoAtor(
        { atorPerfil: "Admin", atorUsuarioId: ADMIN, atorEmail: "admin@duplachance.dev", atorSistema: false },
        GERENTE,
      ),
    ).toEqual({
      texto: "Admin · admin@duplachance.dev",
      tipo: "email",
    });
  });

  it("evento antigo sem e-mail: perfil + id", () => {
    expect(
      rotuloDoAtor({ atorPerfil: "Admin", atorUsuarioId: ADMIN, atorEmail: null, atorSistema: false }, GERENTE),
    ).toEqual({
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
      montarConsultaAuditoria({
        acao: "ContaBloqueada",
        clienteId: ANA,
        de: "2026-11-20",
        ate: "2026-11-24",
        limite: 50,
      }),
    );
    expect(q.get("acao")).toBe("ContaBloqueada");
    expect(q.get("clienteId")).toBe(ANA);
    expect(q.get("de")).toBe("2026-11-20T00:00:00-03:00");
    expect(q.get("ate")).toBe("2026-11-24T23:59:59.999-03:00");
    expect(q.get("limite")).toBe("50");
  });
});

describe("FechamentoSemana", () => {
  it("rotulo legivel, cor propria e opcao no dropdown do filtro", () => {
    expect(rotuloDaAcao("FechamentoSemana")).toBe("Fechamento da semana");
    expect(corDaAcao("FechamentoSemana")).toBe("pill-neutral");
    expect(ACOES.map((a) => a.valor)).toContain("FechamentoSemana");
    expect(
      new URLSearchParams(montarConsultaAuditoria({ ...FILTRO_INICIAL, acao: "FechamentoSemana" })).get("acao"),
    ).toBe("FechamentoSemana");
  });

  it("cliente ficou devendo: resultado, pendencia e estado final", () => {
    expect(
      detalhesLegiveis({
        acao: "FechamentoSemana",
        detalhes: {
          resultado: "-40.00",
          resultadoCasa: "40.00",
          aPagar: "0.00",
          somaAbertos: "0.00",
          pendencia: "40.00",
          estadoFinal: "Pendente",
        },
      }),
    ).toBe(
      `Resultado do cliente ${formatoReais.format(-40)} · casa ${formatoReais.format(40)} · pendência ${formatoReais.format(40)} · Pendente`,
    );
  });

  it("casa paga: resultado, a pagar e estado final", () => {
    expect(
      detalhesLegiveis({
        acao: "FechamentoSemana",
        detalhes: { resultado: "120.00", resultadoCasa: "-120.00", aPagar: "120.00", estadoFinal: "Ativa" },
      }),
    ).toBe(
      `Resultado do cliente ${formatoReais.format(120)} · casa ${formatoReais.format(-120)} · a pagar ${formatoReais.format(120)} · Ativa`,
    );
  });

  it("semana zerada: nada a acertar", () => {
    expect(
      detalhesLegiveis({
        acao: "FechamentoSemana",
        detalhes: { resultado: "0.00", aPagar: "0.00", estadoFinal: "Ativa" },
      }),
    ).toBe(`Resultado do cliente ${formatoReais.format(0)} · a pagar ${formatoReais.format(0)} · Ativa`);
  });

  it("o resultado e do cliente; o da casa vem com o sinal oposto (cliente ganha => casa negativa)", () => {
    const texto = detalhesLegiveis({
      acao: "FechamentoSemana",
      detalhes: { resultado: "24.50", resultadoCasa: "-24.50", aPagar: "24.50", estadoFinal: "Ativa" },
    });
    expect(texto).toContain(`Resultado do cliente ${formatoReais.format(24.5)}`);
    expect(texto).toContain(`casa ${formatoReais.format(-24.5)}`);
  });
});

describe("ator Sistema (pelo booleano atorSistema, sem id fixo)", () => {
  const SISTEMA = "5157e3a0-0000-4000-8000-000000000001";

  it("atorSistema true: aparece so como 'Sistema', sem 'você' nem id", () => {
    expect(
      rotuloDoAtor(
        { atorPerfil: "Sistema", atorUsuarioId: SISTEMA, atorEmail: "sistema@duplachance", atorSistema: true },
        GERENTE,
      ),
    ).toEqual({ texto: "Sistema", tipo: "sistema" });
    // Mesmo que o usuario logado tivesse o mesmo id (nao tem), continua "Sistema".
    expect(
      rotuloDoAtor({ atorPerfil: "Sistema", atorUsuarioId: SISTEMA, atorEmail: null, atorSistema: true }, SISTEMA)
        .texto,
    ).toBe("Sistema");
  });

  it("e o booleano que decide: qualquer id com atorSistema true e Sistema; o id antigo com false nao e", () => {
    expect(
      rotuloDoAtor({ atorPerfil: "Sistema", atorUsuarioId: ADMIN, atorEmail: null, atorSistema: true }, GERENTE).tipo,
    ).toBe("sistema");
    expect(
      rotuloDoAtor(
        { atorPerfil: "Gerente", atorUsuarioId: SISTEMA, atorEmail: "x@y.com", atorSistema: false },
        GERENTE,
      ),
    ).toEqual({ texto: "Gerente · x@y.com", tipo: "email" });
  });

  it("bloqueio automatico por pendencia vencida: ContaBloqueada com ator Sistema e o motivo", () => {
    const evento = {
      acao: "ContaBloqueada",
      atorPerfil: "Sistema",
      atorUsuarioId: SISTEMA,
      atorEmail: "sistema@duplachance",
      atorSistema: true,
      detalhes: { motivo: "pendência vencida", estadoAnterior: "Pendente", pendencia: "40.00" },
    };
    expect(rotuloDaAcao(evento.acao)).toBe("Conta bloqueada");
    expect(rotuloDoAtor(evento, GERENTE).texto).toBe("Sistema");
    expect(detalhesLegiveis(evento)).toBe("pendência vencida");
  });
});

describe("PendenciaQuitada", () => {
  it("rotulo legivel, cor propria e opcao no filtro", () => {
    expect(rotuloDaAcao("PendenciaQuitada")).toBe("Pendência quitada");
    expect(corDaAcao("PendenciaQuitada")).toBe("pill-gold");
    expect(ACOES.map((a) => a.valor)).toContain("PendenciaQuitada");
    expect(
      new URLSearchParams(montarConsultaAuditoria({ ...FILTRO_INICIAL, acao: "PendenciaQuitada" })).get("acao"),
    ).toBe("PendenciaQuitada");
  });

  it("detalhes: valor quitado e estado anterior", () => {
    expect(
      detalhesLegiveis({
        acao: "PendenciaQuitada",
        detalhes: { valor: "40.00", pendencias: "1", quitadaEm: "2026-11-25T23:06:27Z", estadoAnterior: "Pendente" },
      }),
    ).toBe(`${formatoReais.format(40)} quitados · conta estava Pendente`);
  });

  it("sem estado anterior: so o valor", () => {
    expect(detalhesLegiveis({ acao: "PendenciaQuitada", detalhes: { valor: "15.50" } })).toBe(
      `${formatoReais.format(15.5)} quitados`,
    );
  });
});

describe("DoisFatoresDesativado", () => {
  it("rotulo, cor propria e opcao no filtro", () => {
    expect(rotuloDaAcao("DoisFatoresDesativado")).toBe("2FA desativado");
    expect(corDaAcao("DoisFatoresDesativado")).toBe("pill-live");
    expect(ACOES.map((a) => a.valor)).toContain("DoisFatoresDesativado");
  });

  it("detalhes: modo (proprio usuario ou reset do admin) e o alvo", () => {
    expect(
      detalhesLegiveis({
        acao: "DoisFatoresDesativado",
        detalhes: {
          modo: "proprio usuario",
          usuarioAlvo: "u-1",
          loginAlvo: "gerente@duplachance.dev",
          perfilAlvo: "Gerente",
        },
      }),
    ).toBe("Pelo próprio usuário · gerente@duplachance.dev (Gerente)");
    expect(
      detalhesLegiveis({
        acao: "DoisFatoresDesativado",
        detalhes: { modo: "reset pelo admin", usuarioAlvo: "u-2", loginAlvo: "ana@exemplo.com", perfilAlvo: "Cliente" },
      }),
    ).toBe("Reset pelo admin · ana@exemplo.com (Cliente)");
  });

  it("sem login do alvo: cai para o id", () => {
    expect(
      detalhesLegiveis({ acao: "DoisFatoresDesativado", detalhes: { modo: "reset pelo admin", usuarioAlvo: "u-3" } }),
    ).toBe("Reset pelo admin · u-3");
  });
});

describe("FatorOddsAlterado", () => {
  it("tem rotulo, cor e entra no filtro", () => {
    expect(rotuloDaAcao("FatorOddsAlterado")).toBe("Fator de odds alterado");
    expect(corDaAcao("FatorOddsAlterado")).toBe("pill-odds");
    expect(ACOES.map((a) => a.valor)).toContain("FatorOddsAlterado");
  });

  it("mostra anterior → novo com sinal", () => {
    expect(detalhesLegiveis({ acao: "FatorOddsAlterado", detalhes: { anterior: "0.00", novo: "10.00" } })).toBe(
      "0% → +10%",
    );
    expect(detalhesLegiveis({ acao: "FatorOddsAlterado", detalhes: { anterior: "10.00", novo: "-7.50" } })).toBe(
      "+10% → −7,5%",
    );
  });
});
