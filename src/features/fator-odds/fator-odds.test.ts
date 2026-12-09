import { describe, expect, it } from "vitest";
import { aplicarFator, efeitoDoFator, formatarFator, lerFator } from "./fator-odds";

describe("formatarFator", () => {
  it("mostra o sinal explicito e virgula decimal", () => {
    expect(formatarFator(10)).toBe("+10%");
    expect(formatarFator(-5)).toBe("−5%");
    expect(formatarFator(7.5)).toBe("+7,5%");
    expect(formatarFator(0)).toBe("0%");
  });
});

describe("aplicarFator (igual ao backend)", () => {
  it.each([
    [1.85, 0, 1.85],
    [1.85, 10, 2.04], // 2.035 -> 2.04
    [1.85, -10, 1.66], // 1.665 -> 1.66 (meio para o par)
    [2.0, -15, 1.7],
    [3.4, 15, 3.91],
    [4.5, 50, 6.75],
    [1.5, -50, 1.01], // piso
    [1.02, -5, 1.01],
    [1.0, 10, 1.0], // base invalida nao e consertada
  ])("%s com %s%% = %s", (base, fator, esperada) => {
    expect(aplicarFator(base, fator)).toBe(esperada);
  });
});

describe("lerFator", () => {
  it("aceita formatos comuns", () => {
    expect(lerFator("10")).toEqual({ ok: true, valor: 10 });
    expect(lerFator("+10%")).toEqual({ ok: true, valor: 10 });
    expect(lerFator("−5")).toEqual({ ok: true, valor: -5 });
    expect(lerFator(" 7,5 ")).toEqual({ ok: true, valor: 7.5 });
    expect(lerFator("-0")).toEqual({ ok: true, valor: 0 });
  });

  it("recusa vazio, texto, mais de 2 casas e fora da faixa", () => {
    expect(lerFator("").ok).toBe(false);
    expect(lerFator("abc").ok).toBe(false);
    expect(lerFator("1.234")).toEqual({ ok: false, erro: "Use no máximo 2 casas decimais." });
    expect(lerFator("60")).toMatchObject({ ok: false });
    expect(lerFator("-50.01")).toMatchObject({ ok: false });
    expect(lerFator("-50")).toEqual({ ok: true, valor: -50 });
    expect(lerFator("20", { minimo: -10, maximo: 10 }).ok).toBe(false);
  });
});

describe("efeitoDoFator", () => {
  it("explica o sentido do sinal", () => {
    expect(efeitoDoFator(5)).toMatch(/apostador/);
    expect(efeitoDoFator(-5)).toMatch(/margem da casa maior/);
    expect(efeitoDoFator(0)).toMatch(/Sem ajuste/);
  });
});
