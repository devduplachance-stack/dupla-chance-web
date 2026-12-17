import { describe, expect, it } from "vitest";
import {
  celularValido,
  cepCompleto,
  cpfValido,
  erroDataNascimento,
  limitesDataNascimento,
  mascararCelularDigitando,
  mascararCepDigitando,
  mascararCpfDigitando,
  MENSAGENS,
  prepararEnvio,
  tipoChavePix,
  validarCadastro,
  type DadosFormularioCadastro,
  type EnderecoFormulario,
} from "./validacao-cadastro";

const HOJE = "2026-12-17";
const endereco: EnderecoFormulario = {
  cep: "01310-100",
  rua: "Avenida Paulista",
  numero: "1000",
  complemento: "",
  bairro: "Bela Vista",
  cidade: "São Paulo",
  estado: "SP",
};
const valido: DadosFormularioCadastro = {
  nome: "Ana Souza",
  login: "ana@email.com",
  senha: "senha-forte",
  cpf: "529.982.247-25",
  dataNascimento: "1990-05-10",
  chavePix: "ana@email.com",
  aceiteRegulamento: true,
  celular: "(11) 91234-5678",
  endereco,
};
const com = (p: Partial<DadosFormularioCadastro>) => ({ ...valido, ...p });
const comEndereco = (p: Partial<EnderecoFormulario>) => com({ endereco: { ...endereco, ...p } });

describe("CPF", () => {
  it("valida os digitos verificadores", () => {
    expect(cpfValido("529.982.247-25")).toBe(true);
    expect(cpfValido("52998224725")).toBe(true);
    expect(cpfValido("529.982.247-24")).toBe(false); // ultimo DV errado
    expect(cpfValido("529.982.247-35")).toBe(false); // primeiro DV errado
    expect(cpfValido("111.111.111-11")).toBe(false); // todos iguais passam no DV, mas nao valem
    expect(cpfValido("5299822472")).toBe(false); // 10 digitos
  });

  it("mascara na digitacao: so digitos, no maximo 11, formatado aos poucos (letras nao entram)", () => {
    expect(mascararCpfDigitando("529")).toBe("529");
    expect(mascararCpfDigitando("5299")).toBe("529.9");
    expect(mascararCpfDigitando("5299822")).toBe("529.982.2");
    expect(mascararCpfDigitando("52998224725")).toBe("529.982.247-25");
    expect(mascararCpfDigitando("529abc982x247-25")).toBe("529.982.247-25");
    expect(mascararCpfDigitando("529.982.247-2599")).toBe("529.982.247-25");
    expect(mascararCpfDigitando("abc")).toBe("");
  });
});

describe("data de nascimento", () => {
  it("malformada ou fora de faixa: invalida (ano de 6 digitos, 30/02, formato errado)", () => {
    for (const d of ["102020-01-01", "1990-02-30", "31/12/1990", "1990-13-01", "abc"]) expect(erroDataNascimento(d, HOJE)).toBe(MENSAGENS.dataInvalida);
    expect(erroDataNascimento("1800-01-01", HOJE)).toBe(MENSAGENS.dataInvalida); // mais de 120 anos
    expect(erroDataNascimento("", HOJE)).toBe(MENSAGENS.dataObrigatoria);
    expect(erroDataNascimento("2027-01-01", HOJE)).toBe(MENSAGENS.dataFutura);
  });

  it("menor de 18: recusa com a frase pedida; quem faz 18 hoje pode", () => {
    expect(MENSAGENS.menorDeIdade).toBe("Você precisa ter 18 anos ou mais para se cadastrar");
    expect(erroDataNascimento("2008-12-18", HOJE)).toBe(MENSAGENS.menorDeIdade); // faz 18 amanha
    expect(erroDataNascimento("2010-01-01", HOJE)).toBe(MENSAGENS.menorDeIdade);
    expect(erroDataNascimento("2008-12-17", HOJE)).toBeNull(); // faz 18 hoje
    expect(erroDataNascimento("1990-05-10", HOJE)).toBeNull();
  });

  it("limites do input date: min 120 anos atras, max quem faz 18 hoje (29/02 vira 28/02)", () => {
    expect(limitesDataNascimento(HOJE)).toEqual({ min: "1906-12-17", max: "2008-12-17" });
    expect(limitesDataNascimento("2028-02-29").max).toBe("2010-02-28");
  });
});

describe("chave Pix", () => {
  it("aceita CPF, CNPJ, e-mail, telefone e chave aleatoria; recusa o resto", () => {
    expect(tipoChavePix("529.982.247-25")).toBe("cpf");
    expect(tipoChavePix("11.222.333/0001-81")).toBe("cnpj");
    expect(tipoChavePix("ana@email.com")).toBe("email");
    expect(tipoChavePix("(11) 91234-5678")).toBe("celular");
    expect(tipoChavePix("+55 11 91234-5678")).toBe("celular");
    expect(tipoChavePix("123e4567-e89b-42d3-a456-426614174000")).toBe("aleatoria");
    // Fixo nao e chave Pix (igual ao backend); DDD inexistente tambem nao.
    for (const c of ["", "   ", "abc", "ana@", "123", "+1 202 555 0100", "(11) 1234-5678", "(20) 91234-5678"])
      expect(tipoChavePix(c)).toBeNull();
  });
});

describe("validarCadastro / prepararEnvio (nada sai com erro)", () => {
  it("cadastro valido: sem erros e corpo normalizado (CPF so digitos, sem espacos nas pontas)", () => {
    expect(validarCadastro(valido, HOJE)).toEqual({});
    const r = prepararEnvio(com({ nome: "  Ana Souza ", login: " ana@email.com " }), HOJE);
    expect(r).toEqual({
      ok: true,
      corpo: {
        ...valido,
        cpf: "52998224725",
        celular: "11912345678",
        endereco: { ...endereco, cep: "01310100", complemento: null },
      },
    });
  });

  it.each([
    ["CPF invalido", { cpf: "529.982.247-24" }, "cpf", MENSAGENS.cpfInvalido],
    ["CPF incompleto", { cpf: "529.982" }, "cpf", MENSAGENS.cpfIncompleto],
    ["menor de 18", { dataNascimento: "2010-01-01" }, "dataNascimento", MENSAGENS.menorDeIdade],
    ["data malformada", { dataNascimento: "102020-01-01" }, "dataNascimento", MENSAGENS.dataInvalida],
    ["e-mail invalido", { login: "ana@email" }, "login", MENSAGENS.emailInvalido],
    ["nome vazio", { nome: "   " }, "nome", MENSAGENS.nomeObrigatorio],
    ["senha curta", { senha: "1234567" }, "senha", MENSAGENS.senhaCurta],
    ["Pix vazia", { chavePix: " " }, "chavePix", MENSAGENS.pixObrigatoria],
    ["Pix invalida", { chavePix: "minha-chave" }, "chavePix", MENSAGENS.pixInvalida],
    ["sem aceite", { aceiteRegulamento: false }, "aceiteRegulamento", MENSAGENS.aceiteObrigatorio],
    ["sem celular", { celular: "" }, "celular", MENSAGENS.celularInvalido],
    ["celular fixo", { celular: "(11) 1234-5678" }, "celular", MENSAGENS.celularInvalido],
    ["celular DDD invalido", { celular: "(20) 91234-5678" }, "celular", MENSAGENS.celularInvalido],
  ] as const)("%s: rejeita antes de enviar, com a mensagem no campo", (_, alteracao, campo, mensagem) => {
    const r = prepararEnvio(com(alteracao), HOJE);
    expect(r.ok).toBe(false);
    if (r.ok) return;
    expect(r.erros).toEqual({ [campo]: mensagem });
  });

  it("varios erros de uma vez: todos os campos com problema", () => {
    const r = prepararEnvio(com({ cpf: "000.000.000-00", login: "x", dataNascimento: "2015-01-01" }), HOJE);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(Object.keys(r.erros).sort()).toEqual(["cpf", "dataNascimento", "login"]);
  });
});

describe("celular, CEP e endereco", () => {
  it("mascara do celular: (99) 99999-9999, so digitos, no maximo 11", () => {
    expect(mascararCelularDigitando("1")).toBe("(1");
    expect(mascararCelularDigitando("11")).toBe("(11");
    expect(mascararCelularDigitando("11912")).toBe("(11) 912");
    expect(mascararCelularDigitando("11912345678")).toBe("(11) 91234-5678");
    expect(mascararCelularDigitando("11a9123b45678999")).toBe("(11) 91234-5678");
    expect(mascararCelularDigitando("abc")).toBe("");
  });

  it("celular valido: DDD em uso + 9 + 8 digitos (com ou sem mascara/+55)", () => {
    for (const c of ["(11) 91234-5678", "11912345678", "+55 21 98765-4321", "(85) 98888-7777"]) expect(celularValido(c)).toBe(true);
    for (const c of ["", "(11) 1234-5678", "(11) 81234-5678", "(10) 91234-5678", "(20) 91234-5678", "(11) 9123a-5678", "+1 11 91234-5678"])
      expect(celularValido(c)).toBe(false);
  });

  it("mascara do CEP: 00000-000, so digitos, no maximo 8; completo so com 8 digitos", () => {
    expect(mascararCepDigitando("01310")).toBe("01310");
    expect(mascararCepDigitando("013101")).toBe("01310-1");
    expect(mascararCepDigitando("01310100")).toBe("01310-100");
    expect(mascararCepDigitando("0131a0100999")).toBe("01310-100");
    expect(cepCompleto("01310-100")).toBe(true);
    expect(cepCompleto("01310-10")).toBe(false);
    expect(cepCompleto("00000-000")).toBe(false);
  });

  it.each([
    ["CEP incompleto", { cep: "01310-1" }, "endereco.cep", MENSAGENS.cepInvalido],
    ["sem rua", { rua: " " }, "endereco.rua", MENSAGENS.ruaObrigatoria],
    ["sem numero", { numero: "" }, "endereco.numero", MENSAGENS.numeroObrigatorio],
    ["sem bairro", { bairro: "" }, "endereco.bairro", MENSAGENS.bairroObrigatorio],
    ["sem cidade", { cidade: "" }, "endereco.cidade", MENSAGENS.cidadeObrigatoria],
    ["sem estado", { estado: "" }, "endereco.estado", MENSAGENS.estadoObrigatorio],
    ["estado invalido", { estado: "XX" }, "endereco.estado", MENSAGENS.estadoObrigatorio],
    ["complemento longo", { complemento: "x".repeat(101) }, "endereco.complemento", MENSAGENS.textoLongo],
  ] as const)("endereco %s: rejeita antes de enviar", (_, alteracao, campo, mensagem) => {
    const r = prepararEnvio(comEndereco(alteracao), HOJE);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.erros).toEqual({ [campo]: mensagem });
  });

  it("complemento e opcional", () => {
    expect(prepararEnvio(comEndereco({ complemento: "" }), HOJE).ok).toBe(true);
  });
});
