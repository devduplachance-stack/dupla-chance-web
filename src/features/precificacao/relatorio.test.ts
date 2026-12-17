import { describe, expect, it } from "vitest";
import type { LinhaRelatorioPrecificacao } from "@/lib/api/tipos";
import { nomeGrupoMercado, pct, sinal, textoCoberturaModelo } from "./relatorio";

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
    expect(nomeGrupoMercado("tempos_mais_gols")).toBe("Tempo com mais gols");
    expect(nomeGrupoMercado("resultado_total")).toBe("Resultado + total");
    expect(nomeGrupoMercado("tempos_menos_1.5_ambos")).toBe("Menos de 1,5 em cada tempo");
  });
});

describe("cobertura do modelo de gols", () => {
  it("resume jogos com modelo e os motivos de quem nao calibrou", () => {
    expect(textoCoberturaModelo({ jogosFutebolPreJogo: 52, comModelo: 41, semUmXDois: 8, semLinhaMeia: 3, em: "2026-12-16T18:00:00Z" })).toBe(
      "Modelo de gols em 41 de 52 jogos (79%) · 8 sem 1x2 justo · 3 sem linha .5",
    );
    expect(textoCoberturaModelo({ jogosFutebolPreJogo: 4, comModelo: 4, semUmXDois: 0, semLinhaMeia: 0, em: "x" })).toBe("Modelo de gols em 4 de 4 jogos (100%)");
  });

  it("sem ciclo do feed real (ou sem jogos), nada", () => {
    expect(textoCoberturaModelo(null)).toBeNull();
    expect(textoCoberturaModelo(undefined)).toBeNull();
    expect(textoCoberturaModelo({ jogosFutebolPreJogo: 0, comModelo: 0, semUmXDois: 0, semLinhaMeia: 0, em: "x" })).toBeNull();
  });
});
