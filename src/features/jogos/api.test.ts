import { describe, expect, it } from "vitest";
import { oddClicavel } from "./api";

describe("oddClicavel", () => {
  const aberta = { odd: 1.85, estado: "Open" };

  it("odd aberta, mercado aberto e conta liberada: clicavel", () => {
    expect(oddClicavel(aberta, true, false)).toBe(true);
  });

  it("conta bloqueada: nenhuma odd e clicavel, mesmo aberta", () => {
    expect(oddClicavel(aberta, true, true)).toBe(false);
  });

  it("mercado fechado, sem preco ou preco suspenso: nao clicavel", () => {
    expect(oddClicavel(aberta, false, false)).toBe(false);
    expect(oddClicavel({ odd: null, estado: null }, true, false)).toBe(false);
    expect(oddClicavel({ odd: 1.85, estado: "Suspended" }, true, false)).toBe(false);
  });
});
