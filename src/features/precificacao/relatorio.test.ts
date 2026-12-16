import { describe, expect, it } from "vitest";
import type { LinhaRelatorioPrecificacao } from "@/lib/api/tipos";
import { nomeGrupoMercado, pct, sinal } from "./relatorio";

const base: LinhaRelatorioPrecificacao = {
  grupo: "1x2", selecoes: 100, comProbAceite: 100, holdTeorico: 0.05, simplesLiquidadas: 100, apostado: 10000,
  pago: 9500, ggr: 500, holdReal: 0.05, comClv: 100, clvMedio: -0.02, variacaoProbMedia: -0.01,
};

describe("relatorio de precificacao", () => {
  it("formata percentual e ausencia", () => {
    expect(pct(0.0412)).toBe("4,12%");
    expect(pct(null)).toBe("—");
  });

  it("sinaliza CLV positivo ou hold real muito abaixo do teorico, com volume", () => {
    expect(sinal(base)).toBe("ok");
    expect(sinal({ ...base, clvMedio: 0.03 })).toBe("alerta");
    expect(sinal({ ...base, holdReal: -0.02 })).toBe("alerta");
    expect(sinal({ ...base, clvMedio: 0.03, comClv: 5 })).toBe("ok"); // pouco volume: nao alerta
    expect(sinal({ ...base, comClv: 0, simplesLiquidadas: 0, clvMedio: null, holdReal: null })).toBe("sem-dados");
  });

  it("nomeia os grupos de mercado", () => {
    expect(nomeGrupoMercado("placar_exato")).toBe("Placar exato");
    expect(nomeGrupoMercado("desconhecido")).toBe("desconhecido");
  });
});
