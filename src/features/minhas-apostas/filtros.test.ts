import { describe, expect, it } from "vitest";
import { chaveBilhetes, chaveBilhetesDe, queryDoFiltro } from "@/features/bilhetes/api";
import { filtroDaTela, intervaloDoPeriodo, temFiltro } from "./filtros";

const agora = new Date(2026, 11, 16, 15, 30); // 16/12/2026 15:30 local

describe("intervaloDoPeriodo", () => {
  it("tudo: sem limites", () => expect(intervaloDoPeriodo("tudo", agora)).toEqual({ de: null, ate: null }));

  it("hoje, 7 e 30 dias contam a partir da meia-noite local", () => {
    expect(intervaloDoPeriodo("hoje", agora).de).toBe(new Date(2026, 11, 16).toISOString());
    expect(intervaloDoPeriodo("7d", agora).de).toBe(new Date(2026, 11, 10).toISOString());
    expect(intervaloDoPeriodo("30d", agora).de).toBe(new Date(2026, 10, 17).toISOString());
    expect(intervaloDoPeriodo("7d", agora).ate).toBeNull();
  });

  it("personalizado: inclui o dia final inteiro e troca as datas invertidas", () => {
    expect(intervaloDoPeriodo("personalizado", agora, "2026-12-01", "2026-12-05")).toEqual({
      de: new Date(2026, 11, 1).toISOString(),
      ate: new Date(2026, 11, 6).toISOString(),
    });
    expect(intervaloDoPeriodo("personalizado", agora, "2026-12-05", "2026-12-01")).toEqual({
      de: new Date(2026, 11, 1).toISOString(),
      ate: new Date(2026, 11, 6).toISOString(),
    });
    expect(intervaloDoPeriodo("personalizado", agora, "", "2026-12-31").de).toBeNull();
    expect(intervaloDoPeriodo("personalizado", agora, "lixo", null)).toEqual({ de: null, ate: null });
  });
});

describe("filtro -> requisicao", () => {
  it("monta a query do GET /api/bilhetes so com o que foi escolhido", () => {
    const f = filtroDaTela({ status: "Ganho", periodo: "hoje", agora });
    expect(queryDoFiltro(f)).toBe(`status=Ganho&de=${encodeURIComponent(new Date(2026, 11, 16).toISOString())}`);
    expect(queryDoFiltro({})).toBe("");
    expect(temFiltro(filtroDaTela({ status: null, periodo: "tudo", agora }))).toBe(false);
  });

  it("cada filtro tem a sua chave, todas sob o prefixo que o tempo real invalida", () => {
    expect(chaveBilhetesDe({})).toEqual(chaveBilhetes);
    const k = chaveBilhetesDe({ status: "Perdido" });
    expect(k[0]).toBe(chaveBilhetes[0]);
    expect(k).not.toEqual(chaveBilhetesDe({ status: "Ganho" }));
  });
});
