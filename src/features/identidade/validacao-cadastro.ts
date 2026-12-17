import type { DadosCadastroCliente } from "@/lib/api/tipos";
import type { CampoCadastro } from "@/lib/api/erros";

/** Endereco como o formulario guarda (tudo texto; complemento pode ficar vazio). */
export type EnderecoFormulario = {
  cep: string;
  rua: string;
  numero: string;
  complemento: string;
  bairro: string;
  cidade: string;
  estado: string;
};

/** Estado do formulario de cadastro: o corpo da API com celular e endereco obrigatorios (como texto). */
export type DadosFormularioCadastro = Omit<DadosCadastroCliente, "celular" | "endereco"> & {
  celular: string;
  endereco: EnderecoFormulario;
};

// Validacao do cadastro no cliente, campo a campo, antes de enviar. O backend valida de novo (a regra de verdade e
// dele); aqui e so o feedback imediato. Regras puras, para testar.

export const IDADE_MINIMA = 18;
export const TAMANHO_MINIMO_SENHA = 8;
/** Nascimento mais antigo aceito (anos atras): alem disso e erro de digitacao. Igual ao backend. */
export const IDADE_MAXIMA_PLAUSIVEL = 120;

export const MENSAGENS = {
  nomeObrigatorio: "Informe o nome completo",
  emailInvalido: "Informe um e-mail válido (ex.: nome@email.com)",
  senhaCurta: `A senha precisa de ao menos ${TAMANHO_MINIMO_SENHA} caracteres`,
  cpfIncompleto: "O CPF tem 11 dígitos",
  cpfInvalido: "CPF inválido",
  dataObrigatoria: "Informe a data de nascimento",
  dataInvalida: "Data de nascimento inválida",
  dataFutura: "A data de nascimento não pode ser no futuro",
  menorDeIdade: `Você precisa ter ${IDADE_MINIMA} anos ou mais para se cadastrar`,
  pixObrigatoria: "Informe a chave Pix",
  pixInvalida: "Chave Pix inválida: use CPF, CNPJ, e-mail, celular com DDD ou chave aleatória",
  aceiteObrigatorio: "É preciso aceitar o regulamento",
  celularInvalido: "Celular inválido: use DDD + número, ex.: (11) 91234-5678",
  cepInvalido: "CEP inválido: use 00000-000",
  cepNaoEncontrado: "CEP não encontrado",
  ruaObrigatoria: "Informe a rua",
  numeroObrigatorio: "Informe o número",
  bairroObrigatorio: "Informe o bairro",
  cidadeObrigatoria: "Informe a cidade",
  estadoObrigatorio: "Escolha o estado",
  textoLongo: "Texto muito longo",
} as const;

/** DDDs em uso no Brasil (os mesmos do backend). */
export const DDDS: ReadonlySet<number> = new Set([
  11, 12, 13, 14, 15, 16, 17, 18, 19, 21, 22, 24, 27, 28, 31, 32, 33, 34, 35, 37, 38, 41, 42, 43, 44, 45, 46, 47, 48, 49,
  51, 53, 54, 55, 61, 62, 63, 64, 65, 66, 67, 68, 69, 71, 73, 74, 75, 77, 79, 81, 82, 83, 84, 85, 86, 87, 88, 89, 91,
  92, 93, 94, 95, 96, 97, 98, 99,
]);

/** Siglas das UFs, em ordem alfabetica (o select do estado). */
export const UFS = [
  "AC", "AL", "AM", "AP", "BA", "CE", "DF", "ES", "GO", "MA", "MG", "MS", "MT", "PA",
  "PB", "PE", "PI", "PR", "RJ", "RN", "RO", "RR", "RS", "SC", "SE", "SP", "TO",
] as const;

/** Tamanhos maximos (os do banco). */
export const TAMANHOS = { rua: 200, numero: 20, complemento: 100, bairro: 100, cidade: 100 } as const;

export function somenteDigitos(texto: string): string {
  return texto.replace(/\D/g, "");
}

/**
 * Mascara do CPF enquanto digita: so digitos (letras e simbolos somem), no maximo 11, formatados aos poucos
 * ("529" -> "529", "5299822" -> "529.982.2", 11 digitos -> "529.982.247-25").
 */
export function mascararCpfDigitando(texto: string): string {
  const d = somenteDigitos(texto).slice(0, 11);
  if (d.length <= 3) return d;
  if (d.length <= 6) return `${d.slice(0, 3)}.${d.slice(3)}`;
  if (d.length <= 9) return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6)}`;
  return `${d.slice(0, 3)}.${d.slice(3, 6)}.${d.slice(6, 9)}-${d.slice(9)}`;
}

/** Mascara do celular enquanto digita: "(11) 91234-5678"; so digitos, no maximo 11. */
export function mascararCelularDigitando(texto: string): string {
  const d = somenteDigitos(texto).slice(0, 11);
  if (d.length === 0) return "";
  if (d.length <= 2) return `(${d}`;
  if (d.length <= 7) return `(${d.slice(0, 2)}) ${d.slice(2)}`;
  return `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}`;
}

/**
 * Celular valido (igual ao backend): 11 digitos = DDD em uso + 9 + 8 digitos. Aceita mascara e +55; letras ou outros
 * simbolos, nao.
 */
export function celularValido(texto: string): boolean {
  if (/[^\d\s().+-]/.test(texto)) return false;
  let d = somenteDigitos(texto);
  if (texto.trim().startsWith("+")) {
    if (!d.startsWith("55")) return false;
    d = d.slice(2);
  }
  return d.length === 11 && d[2] === "9" && DDDS.has(Number(d.slice(0, 2)));
}

/** Mascara do CEP enquanto digita: "01310-100"; so digitos, no maximo 8. */
export function mascararCepDigitando(texto: string): string {
  const d = somenteDigitos(texto).slice(0, 8);
  return d.length <= 5 ? d : `${d.slice(0, 5)}-${d.slice(5)}`;
}

/** CEP completo (8 digitos, nao zerado): pronto para buscar e para enviar. */
export function cepCompleto(texto: string): boolean {
  const d = somenteDigitos(texto);
  return d.length === 8 && d !== "00000000";
}

/** CPF valido: 11 digitos (com ou sem mascara), nao todos iguais, e os 2 digitos verificadores conferem. */
export function cpfValido(cpf: string): boolean {
  const d = somenteDigitos(cpf);
  if (d.length !== 11 || /^(\d)\1{10}$/.test(d)) return false;
  const dv = (base: string) => {
    const soma = [...base].reduce((s, c, i) => s + Number(c) * (base.length + 1 - i), 0);
    const resto = (soma * 10) % 11;
    return resto === 10 ? 0 : resto;
  };
  return dv(d.slice(0, 9)) === Number(d[9]) && dv(d.slice(0, 10)) === Number(d[10]);
}

/** CNPJ valido: 14 digitos, nao todos iguais, digitos verificadores conferem. */
export function cnpjValido(cnpj: string): boolean {
  const d = somenteDigitos(cnpj);
  if (d.length !== 14 || /^(\d)\1{13}$/.test(d)) return false;
  const dv = (base: string) => {
    const pesos = base.length === 12 ? [5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2] : [6, 5, 4, 3, 2, 9, 8, 7, 6, 5, 4, 3, 2];
    const resto = [...base].reduce((s, c, i) => s + Number(c) * pesos[i], 0) % 11;
    return resto < 2 ? 0 : 11 - resto;
  };
  return dv(d.slice(0, 12)) === Number(d[12]) && dv(d.slice(0, 13)) === Number(d[13]);
}

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export function emailValido(email: string): boolean {
  const e = email.trim();
  return e.length <= 254 && EMAIL.test(e);
}

/** Data "AAAA-MM-DD" (o valor do input date) -> {ano, mes, dia} se for uma data de verdade com ano de 4 digitos. */
function lerData(iso: string): { ano: number; mes: number; dia: number } | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(iso.trim());
  if (!m) return null;
  const [ano, mes, dia] = [Number(m[1]), Number(m[2]), Number(m[3])];
  const d = new Date(Date.UTC(ano, mes - 1, dia));
  if (d.getUTCFullYear() !== ano || d.getUTCMonth() !== mes - 1 || d.getUTCDate() !== dia) return null; // 30/02
  return { ano, mes, dia };
}

/** "hoje" no calendario local, em AAAA-MM-DD. */
export function hojeIso(agora: Date = new Date()): string {
  const p = (n: number) => String(n).padStart(2, "0");
  return `${agora.getFullYear()}-${p(agora.getMonth() + 1)}-${p(agora.getDate())}`;
}

/** Mesma data, N anos antes (29/02 em ano nao bissexto vira 28/02). */
function anosAntes(iso: string, anos: number): string {
  const { ano, mes, dia } = lerData(iso)!;
  const alvo = ano - anos;
  const ultimo = new Date(Date.UTC(alvo, mes, 0)).getUTCDate();
  const p = (n: number) => String(n).padStart(2, "0");
  return `${alvo}-${p(mes)}-${p(Math.min(dia, ultimo))}`;
}

/** Limites do input date: min = 120 anos atras, max = quem faz 18 hoje. */
export function limitesDataNascimento(hoje: string): { min: string; max: string } {
  return { min: anosAntes(hoje, IDADE_MAXIMA_PLAUSIVEL), max: anosAntes(hoje, IDADE_MINIMA) };
}

/**
 * Data de nascimento: obrigatoria, data real com ano de 4 digitos (barra "102020"), nao no futuro, nao mais de 120 anos
 * atras e 18 anos completos ate hoje (quem faz 18 hoje pode). null = ok.
 */
export function erroDataNascimento(iso: string, hoje: string): string | null {
  if (!iso.trim()) return MENSAGENS.dataObrigatoria;
  if (!lerData(iso)) return MENSAGENS.dataInvalida;
  if (iso > hoje) return MENSAGENS.dataFutura;
  const { min, max } = limitesDataNascimento(hoje);
  if (iso < min) return MENSAGENS.dataInvalida;
  if (iso > max) return MENSAGENS.menorDeIdade;
  return null;
}


const ALEATORIA = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Tipo da chave Pix reconhecido, ou null. As mesmas regras do backend (ChavePix.Tipo). */
export function tipoChavePix(chave: string): "cpf" | "cnpj" | "email" | "celular" | "aleatoria" | null {
  const c = chave.trim();
  if (!c) return null;
  if (ALEATORIA.test(c)) return "aleatoria";
  if (c.includes("@")) return emailValido(c) ? "email" : null;
  if (/^[\d.\-/]+$/.test(c) && cpfValido(c)) return "cpf";
  if (/^[\d.\-/]+$/.test(c) && cnpjValido(c)) return "cnpj";
  // Telefone so celular (o Pix nao aceita fixo), igual ao backend.
  if (celularValido(c)) return "celular";
  return null;
}

export type ErrosCadastro = Partial<Record<CampoCadastro, string>>;

function obrigatorio(valor: string, max: number, mensagem: string): string | null {
  const v = valor.trim();
  if (!v) return mensagem;
  return v.length > max ? MENSAGENS.textoLongo : null;
}

/** Erro de um campo (null = ok). */
export function erroDoCampo(campo: CampoCadastro, dados: DadosFormularioCadastro, hoje: string): string | null {
  const e = dados.endereco;
  switch (campo) {
    case "celular":
      return celularValido(dados.celular) ? null : MENSAGENS.celularInvalido;
    case "endereco.cep":
      return cepCompleto(e.cep) ? null : MENSAGENS.cepInvalido;
    case "endereco.rua":
      return obrigatorio(e.rua, TAMANHOS.rua, MENSAGENS.ruaObrigatoria);
    case "endereco.numero":
      return obrigatorio(e.numero, TAMANHOS.numero, MENSAGENS.numeroObrigatorio);
    case "endereco.complemento":
      return e.complemento.trim().length > TAMANHOS.complemento ? MENSAGENS.textoLongo : null;
    case "endereco.bairro":
      return obrigatorio(e.bairro, TAMANHOS.bairro, MENSAGENS.bairroObrigatorio);
    case "endereco.cidade":
      return obrigatorio(e.cidade, TAMANHOS.cidade, MENSAGENS.cidadeObrigatoria);
    case "endereco.estado":
      return (UFS as readonly string[]).includes(e.estado.trim().toUpperCase()) ? null : MENSAGENS.estadoObrigatorio;
    case "nome":
      return dados.nome.trim() ? null : MENSAGENS.nomeObrigatorio;
    case "login":
      return emailValido(dados.login) ? null : MENSAGENS.emailInvalido;
    case "senha":
      return dados.senha.length >= TAMANHO_MINIMO_SENHA ? null : MENSAGENS.senhaCurta;
    case "cpf": {
      const d = somenteDigitos(dados.cpf);
      if (d.length !== 11) return MENSAGENS.cpfIncompleto;
      return cpfValido(d) ? null : MENSAGENS.cpfInvalido;
    }
    case "dataNascimento":
      return erroDataNascimento(dados.dataNascimento, hoje);
    case "chavePix":
      if (!dados.chavePix.trim()) return MENSAGENS.pixObrigatoria;
      return tipoChavePix(dados.chavePix) ? null : MENSAGENS.pixInvalida;
    case "aceiteRegulamento":
      return dados.aceiteRegulamento ? null : MENSAGENS.aceiteObrigatorio;
  }
}

/** Ordem da tela (o foco vai para o primeiro com erro). */
export const CAMPOS_CADASTRO: readonly CampoCadastro[] = [
  "nome",
  "login",
  "senha",
  "cpf",
  "dataNascimento",
  "celular",
  "endereco.cep",
  "endereco.rua",
  "endereco.numero",
  "endereco.complemento",
  "endereco.bairro",
  "endereco.cidade",
  "endereco.estado",
  "chavePix",
  "aceiteRegulamento",
];

/** Todos os erros (so os campos com problema). */
export function validarCadastro(dados: DadosFormularioCadastro, hoje: string): ErrosCadastro {
  const erros: ErrosCadastro = {};
  for (const c of CAMPOS_CADASTRO) {
    const e = erroDoCampo(c, dados, hoje);
    if (e) erros[c] = e;
  }
  return erros;
}

/**
 * O que o submit faz: com erro, NAO envia (devolve os erros para mostrar junto dos campos); sem erro, o corpo
 * normalizado (textos sem espacos nas pontas, CPF/celular/CEP so com os digitos, UF em maiusculas, complemento vazio =
 * null).
 */
export function prepararEnvio(
  dados: DadosFormularioCadastro,
  hoje: string,
): { ok: true; corpo: DadosCadastroCliente } | { ok: false; erros: ErrosCadastro } {
  const erros = validarCadastro(dados, hoje);
  if (Object.keys(erros).length > 0) return { ok: false, erros };
  const e = dados.endereco;
  return {
    ok: true,
    corpo: {
      ...dados,
      nome: dados.nome.trim(),
      login: dados.login.trim(),
      chavePix: dados.chavePix.trim(),
      cpf: somenteDigitos(dados.cpf),
      celular: somenteDigitos(dados.celular),
      endereco: {
        cep: somenteDigitos(e.cep),
        rua: e.rua.trim(),
        numero: e.numero.trim(),
        complemento: e.complemento.trim() || null,
        bairro: e.bairro.trim(),
        cidade: e.cidade.trim(),
        estado: e.estado.trim().toUpperCase(),
      },
    },
  };
}
