import { describe, expect, it } from "vitest";
import { ApiError } from "@/lib/api/client";
import { mensagemErroCriarGerente, validarNovoGerente } from "./gerentes";

describe("criar gerente", () => {
  it("valida e-mail e senha minima", () => {
    expect(validarNovoGerente("g@casa.com", "12345678")).toBeNull();
    expect(validarNovoGerente("  g@casa.com ", "12345678")).toBeNull();
    expect(validarNovoGerente("sem-arroba", "12345678")).toBe("Informe um e-mail válido.");
    expect(validarNovoGerente("g@casa.com", "1234567")).toMatch(/pelo menos 8/);
  });

  it("mensagens das recusas da API", () => {
    expect(mensagemErroCriarGerente(new ApiError(409, { motivo: "e-mail já cadastrado" }))).toBe(
      "Esse e-mail já está cadastrado.",
    );
    expect(mensagemErroCriarGerente(new ApiError(403, null))).toBe("Só o Admin pode criar gerentes.");
    expect(mensagemErroCriarGerente(new ApiError(400, { motivo: "senha curta" }))).toBe("senha curta");
    expect(mensagemErroCriarGerente(new Error("rede"))).toBe("rede");
  });
});
