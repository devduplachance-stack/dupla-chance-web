import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { TAMANHO_ESCUDO } from "./tamanho-escudo";

const FAIXA = { lista: [20, 24], evento: [40, 48], cupom: [16, 20] } as const;

describe("TAMANHO_ESCUDO", () => {
  it.each(Object.entries(TAMANHO_ESCUDO))("%s: quadrado, na faixa do contexto e com a classe batendo com o px", (ctx, t) => {
    const [min, max] = FAIXA[ctx as keyof typeof FAIXA];
    expect(t.px).toBeGreaterThanOrEqual(min);
    expect(t.px).toBeLessThanOrEqual(max);
    // size-N (escala de 4px do Tailwind) = largura E altura iguais: quadrado.
    expect(t.classe.split(" ")).toContain(`size-${t.px / 4}`);
    expect(t.classe).not.toMatch(/\b[wh]-/);
  });

  it("nenhum EscudoTime define tamanho na mao: todos usam um contexto", () => {
    for (const arquivo of ["lista-jogos.tsx", "detalhe-jogo.tsx"]) {
      const fonte = readFileSync(join(__dirname, arquivo), "utf8");
      const usos = fonte.match(/<EscudoTime[^>]*>/g) ?? [];
      expect(usos.length).toBeGreaterThan(0);
      for (const uso of usos) {
        expect(uso).toMatch(/contexto="(lista|evento|cupom)"/);
        expect(uso).not.toMatch(/className=/);
      }
    }
  });
});
