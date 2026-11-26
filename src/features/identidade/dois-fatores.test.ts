import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import {
  classificarFalhaLogin,
  codigoLoginValido,
  codigoRecuperacaoValido,
  codigoTotpValido,
  DICA_CODIGO_LOGIN,
  filtrarDigitacaoCodigo,
  CODIGO_DOIS_FATORES_OBRIGATORIO,
  normalizarCodigo,
  tentarLogin,
} from "./dois-fatores";

// O que o backend responde no POST /api/identidade/login.
const pedeCodigo = () =>
  new ApiError(401, { codigo: CODIGO_DOIS_FATORES_OBRIGATORIO, motivo: "2FA obrigatório: informe o código do app autenticador" });
const codigoRecusado = () =>
  new ApiError(401, { codigo: CODIGO_DOIS_FATORES_OBRIGATORIO, motivo: "2FA obrigatório: código inválido, expirado ou já usado" });
const credenciaisErradas = () => new ApiError(401, null); // 401 generico, sem corpo

describe("classificarFalhaLogin", () => {
  it("401 com DoisFatoresObrigatorio: pedir o codigo, com a mensagem da API", () => {
    expect(classificarFalhaLogin(pedeCodigo())).toEqual({
      tipo: "pedir-codigo",
      mensagem: "2FA obrigatório: informe o código do app autenticador",
    });
  });

  it("401 generico: e-mail ou senha invalidos", () => {
    expect(classificarFalhaLogin(credenciaisErradas())).toEqual({
      tipo: "credenciais-invalidas",
      mensagem: "e-mail ou senha inválidos",
    });
  });

  it("outros erros nao sao falha de login", () => {
    expect(classificarFalhaLogin(new ApiError(500, null))).toBeNull();
    expect(classificarFalhaLogin(new Error("rede"))).toBeNull();
  });
});

describe("tentarLogin (dois passos)", () => {
  it("sem 2FA: entra no primeiro passo, sem mandar codigo", async () => {
    const enviar = vi.fn().mockResolvedValue({ token: "jwt" });

    expect(await tentarLogin({ login: " gerente@duplachance.dev ", senha: "Gerente@dev123" }, enviar)).toEqual({
      tipo: "ok",
      token: "jwt",
      deveAtivar2fa: false,
    });
    expect(enviar).toHaveBeenCalledWith({ login: "gerente@duplachance.dev", senha: "Gerente@dev123", codigo: null });
  });

  it("com 2FA: o primeiro passo pede o codigo e o segundo reenvia e-mail + senha + codigo", async () => {
    const enviar = vi.fn().mockRejectedValueOnce(pedeCodigo()).mockResolvedValueOnce({ token: "jwt-admin" });
    const credenciais = { login: "admin@duplachance.dev", senha: "Admin@dev123" };

    const passo1 = await tentarLogin(credenciais, enviar);
    expect(passo1).toEqual({ tipo: "pedir-codigo", mensagem: "2FA obrigatório: informe o código do app autenticador" });

    const passo2 = await tentarLogin({ ...credenciais, codigo: "512 154" }, enviar);
    expect(passo2).toEqual({ tipo: "ok", token: "jwt-admin", deveAtivar2fa: false });
    expect(enviar).toHaveBeenLastCalledWith({ login: "admin@duplachance.dev", senha: "Admin@dev123", codigo: "512154" });
  });

  it("codigo recusado no segundo passo: continua pedindo o codigo, com a mensagem da API", async () => {
    const enviar = vi.fn().mockRejectedValue(codigoRecusado());

    expect(await tentarLogin({ login: "admin@duplachance.dev", senha: "Admin@dev123", codigo: "000000" }, enviar)).toEqual({
      tipo: "pedir-codigo",
      mensagem: "2FA obrigatório: código inválido, expirado ou já usado",
    });
  });

  it("credenciais erradas: erro 'e-mail ou senha inválidos', sem passar para o codigo", async () => {
    const enviar = vi.fn().mockRejectedValue(credenciaisErradas());

    await expect(tentarLogin({ login: "admin@duplachance.dev", senha: "errada" }, enviar)).rejects.toThrow(
      "e-mail ou senha inválidos",
    );
  });

  it("erro de rede ou 500: sobe como veio", async () => {
    const enviar = vi.fn().mockRejectedValue(new ApiError(500, { motivo: "falhou" }));

    await expect(tentarLogin({ login: "a@b.com", senha: "x" }, enviar)).rejects.toThrow("falhou");
  });
});

describe("codigoTotpValido", () => {
  it.each(["123456", "000000", "123 456", " 123456 "])("aceita 6 digitos (%j)", (codigo) => {
    expect(codigoTotpValido(codigo)).toBe(true);
  });

  it.each(["", "12345", "1234567", "12a456", "abcdef", "12-456"])("recusa %j", (codigo) => {
    expect(codigoTotpValido(codigo)).toBe(false);
  });

  it("normaliza tirando os espacos", () => {
    expect(normalizarCodigo(" 512 154 ")).toBe("512154");
  });
});

describe("campo de codigo do login (TOTP ou recuperacao)", () => {
  it("a dica diz que vale o codigo do app ou um de recuperacao", () => {
    expect(DICA_CODIGO_LOGIN).toContain("app autenticador");
    expect(DICA_CODIGO_LOGIN).toContain("códigos de recuperação");
  });

  it.each(["123456", "123 456", "D8MNF-HSSKM", "d8mnfhsskm", "D8MNF HSSKM"])("aceita %j", (codigo) => {
    expect(codigoLoginValido(codigo)).toBe(true);
  });

  it.each(["", "12345", "D8MNF-HSSK", "D8MNF-HSSKMX", "D8MN!-HSSKM"])("recusa %j", (codigo) => {
    expect(codigoLoginValido(codigo)).toBe(false);
  });

  it("codigo de recuperacao: 10 letras/digitos, hifen e espacos opcionais", () => {
    expect(codigoRecuperacaoValido("ABCDE-FGHJK")).toBe(true);
    expect(codigoRecuperacaoValido("123456")).toBe(false);
  });

  it("a digitacao aceita letras, digitos, hifen e espaco, em maiusculas", () => {
    expect(filtrarDigitacaoCodigo("d8mnf-hs!skm")).toBe("D8MNF-HSSKM");
  });

  it("login travado (429 muitas tentativas) sai com a mensagem da API", async () => {
    const enviar = vi
      .fn()
      .mockRejectedValue(new ApiError(429, { codigo: "DoisFatoresBloqueado", motivo: "muitas tentativas de código: tente novamente em 15 min" }));

    await expect(tentarLogin({ login: "a@b.com", senha: "x", codigo: "000000" }, enviar)).rejects.toThrow(
      "muitas tentativas de código: tente novamente em 15 min",
    );
  });
});

describe("deveAtivar2fa no login", () => {
  it("Admin sem 2FA: o login traz deveAtivar2fa true", async () => {
    const enviar = vi.fn().mockResolvedValue({ token: "jwt-admin", deveAtivar2fa: true });

    expect(await tentarLogin({ login: "admin@novo.dev", senha: "x" }, enviar)).toEqual({
      tipo: "ok",
      token: "jwt-admin",
      deveAtivar2fa: true,
    });
  });
});
