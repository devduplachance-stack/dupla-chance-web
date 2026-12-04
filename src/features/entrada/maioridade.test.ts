import { describe, expect, it } from "vitest";
import { CHAVE_MAIORIDADE, SCRIPT_MAIORIDADE, guardarMaioridade, maioridadeConfirmada } from "./maioridade";

function memoria() {
  const dados = new Map<string, string>();
  return {
    getItem: (k: string) => dados.get(k) ?? null,
    setItem: (k: string, v: string) => void dados.set(k, v),
  };
}

const quebrado = {
  getItem: () => {
    throw new Error("bloqueado");
  },
  setItem: () => {
    throw new Error("cota");
  },
};

describe("maioridade", () => {
  it("comeca sem confirmacao e lembra depois de guardar", () => {
    const s = memoria();
    expect(maioridadeConfirmada(s)).toBe(false);
    expect(guardarMaioridade(s)).toBe(true);
    expect(maioridadeConfirmada(s)).toBe(true);
  });

  it("ignora valor diferente do esperado", () => {
    const s = memoria();
    s.setItem(CHAVE_MAIORIDADE, "talvez");
    expect(maioridadeConfirmada(s)).toBe(false);
  });

  it("com o localStorage indisponivel ou lancando, nao quebra e trata como nao confirmado", () => {
    expect(maioridadeConfirmada(null)).toBe(false);
    expect(guardarMaioridade(null)).toBe(false);
    expect(maioridadeConfirmada(quebrado)).toBe(false);
    expect(guardarMaioridade(quebrado)).toBe(false);
  });

  it("o script do head usa a mesma chave e engole erros", () => {
    expect(SCRIPT_MAIORIDADE).toContain(JSON.stringify(CHAVE_MAIORIDADE));
    expect(SCRIPT_MAIORIDADE.startsWith("try{")).toBe(true);
  });
});
