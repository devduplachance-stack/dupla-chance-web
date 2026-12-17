import { describe, expect, it } from "vitest";
import { ApiError, ErroDeRede } from "./client";
import { campoDoErro, MENSAGEM_SEM_CONEXAO, mensagemAmigavel } from "./erros";

describe("mensagem amigavel do erro da API", () => {
  it.each([
    [400, { codigo: "CpfInvalido", motivo: "CPF inválido", campo: "cpf" }, "CPF inválido", "cpf"],
    [400, { codigo: "MenorDeIdade", motivo: "x", campo: "dataNascimento" }, "Você precisa ter 18 anos ou mais", "dataNascimento"],
    [409, { codigo: "CpfEmUso", motivo: "CPF ja cadastrado" }, "Já existe uma conta com esse CPF", "cpf"],
    [409, { codigo: "LoginEmUso", motivo: "login ja cadastrado" }, "Esse e-mail já está em uso", "login"],
    [400, { codigo: "DadosInvalidos", motivo: "A senha precisa de ao menos 8 caracteres", campo: "senha" }, "A senha precisa de ao menos 8 caracteres", "senha"],
    [400, { codigo: "DadosInvalidos", campo: "senha" }, "A senha precisa de ao menos 8 caracteres", "senha"],
    [400, { codigo: "RegulamentoNaoAceito", motivo: "x" }, "É preciso aceitar o regulamento", "aceiteRegulamento"],
    [400, { codigo: "RequisicaoInvalida", motivo: "Data de nascimento inválida", campo: "dataNascimento" }, "Data de nascimento inválida", "dataNascimento"],
    [400, { codigo: "RequisicaoInvalida", campo: "dataNascimento" }, "Data de nascimento inválida", "dataNascimento"],
  ])("%i %j -> %s (campo %s)", (status, corpo, mensagem, campo) => {
    expect(mensagemAmigavel(status, corpo)).toBe(mensagem);
    expect(campoDoErro(corpo)).toBe(campo);
    const e = new ApiError(status, corpo);
    expect(e.message).toBe(mensagem);
    expect(e.campo).toBe(campo);
  });

  it("motivo legivel da API (aposta, carteira, 2FA) passa como veio", () => {
    expect(new ApiError(429, { codigo: "DoisFatoresBloqueado", motivo: "muitas tentativas de código: tente novamente em 15 min" }).message).toBe(
      "muitas tentativas de código: tente novamente em 15 min",
    );
    expect(new ApiError(404, { codigo: "NaoEncontrado", motivo: "bilhete não encontrado" }).message).toBe("bilhete não encontrado");
  });

  it("nunca o status nem texto tecnico: sem corpo, corpo vazio, ProblemDetails em ingles", () => {
    const casos: [number, unknown][] = [
      [400, null],
      [400, { title: "One or more validation errors occurred.", status: 400, errors: { x: ["bad"] } }],
      [401, null],
      [403, ""],
      [404, null],
      [409, {}],
      [422, null],
      [429, null],
      [500, { title: "Internal Server Error", detail: "System.NullReferenceException at ..." }],
      [503, "Service Unavailable"],
    ];
    for (const [status, corpo] of casos) {
      const m = new ApiError(status, corpo).message;
      expect(m).not.toMatch(/API respondeu|\b\d{3}\b|Exception|validation errors|Internal Server/);
      expect(m.length).toBeGreaterThan(10);
    }
    expect(new ApiError(500, null).message).toBe("Tivemos um problema do nosso lado. Tente de novo em instantes.");
    expect(new ApiError(429, null).message).toBe("Muitas tentativas seguidas. Aguarde um pouco e tente de novo.");
    expect(new ApiError(403, null).message).toBe("Você não tem permissão para isso.");
  });

  it("falha de rede: frase legivel no lugar do 'Failed to fetch'", () => {
    const e = new ErroDeRede(new TypeError("Failed to fetch"));
    expect(e.message).toBe(MENSAGEM_SEM_CONEXAO);
  });
});
