import { describe, expect, it } from "vitest";
import { classeRealce, classeRealceTexto, direcaoOdd } from "./realce-odd";

describe("direcaoOdd", () => {
  it("sobe, desce ou nada", () => {
    expect(direcaoOdd(1.85, 2.1)).toBe("sobe");
    expect(direcaoOdd(2.1, 1.85)).toBe("desce");
    expect(direcaoOdd(2, 2)).toBeNull();
    expect(direcaoOdd(null, 2)).toBeNull();
    expect(direcaoOdd(2, null)).toBeNull();
  });

  it("classe do realce", () => {
    expect(classeRealce("sobe")).toBe("realce-sobe");
    expect(classeRealce("desce")).toBe("realce-desce");
    expect(classeRealce(null)).toBe("");
    expect(classeRealceTexto("sobe")).toBe("realce-texto-sobe");
    expect(classeRealceTexto(null)).toBe("");
  });
});
