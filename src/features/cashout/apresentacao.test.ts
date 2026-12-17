import { describe, expect, it } from "vitest";
import { consultaCashout, MOTIVO_VALOR_MUDOU, reacaoARecusa, rotuloBotaoCashout, valorOfertado } from "./apresentacao";

const nbsp = (s: string) => s.replace(/ /g, " ");

describe("cashout: apresentacao", () => {
  it("so bilhete aberto consulta", () => {
    expect(consultaCashout("Aberto")).toBe(true);
    for (const s of ["Ganho", "Perdido", "Devolvido", "Cashout", null, undefined])
      expect(consultaCashout(s)).toBe(false);
  });

  it("valor ofertado so quando disponivel e positivo (senao o botao some)", () => {
    expect(valorOfertado({ disponivel: true, valor: 94.5, versao: "ab" })).toBe(94.5);
    expect(valorOfertado({ disponivel: false, valor: null, motivo: "uma seleção já perdeu" })).toBeNull();
    expect(valorOfertado({ disponivel: true, valor: 0 })).toBeNull();
    expect(valorOfertado({ disponivel: true, valor: null })).toBeNull();
    expect(valorOfertado(undefined)).toBeNull();
  });

  it("rotulo do botao em reais", () => {
    expect(nbsp(rotuloBotaoCashout(1234.5))).toBe("Encerrar por R$ 1.234,50");
  });

  it("valor mudou com nova cotacao: pede confirmacao de novo com o valor novo", () => {
    const r = reacaoARecusa({ motivo: MOTIVO_VALOR_MUDOU, novaCotacao: { disponivel: true, valor: 80, versao: "cd" } });
    expect(r.tipo).toBe("reconfirmar");
    if (r.tipo !== "reconfirmar") return;
    expect(r.valor).toBe(80);
    expect(r.cotacao.versao).toBe("cd");
    expect(nbsp(r.mensagem)).toBe("O valor mudou: agora R$ 80,00.");
  });

  it("valor mudou mas ficou indisponivel, ou outra recusa: mostra o motivo e fecha", () => {
    const suspenso = reacaoARecusa({
      motivo: MOTIVO_VALOR_MUDOU,
      novaCotacao: { disponivel: false, motivo: "mercado suspenso" },
    });
    expect(suspenso).toEqual({ tipo: "encerrar", mensagem: "Cashout indisponível: mercado suspenso." });
    expect(reacaoARecusa({ motivo: "aposta já encerrada", novaCotacao: null })).toEqual({
      tipo: "encerrar",
      mensagem: "Cashout indisponível: aposta já encerrada.",
    });
  });
});
