// Erro da API -> frase legivel para a tela. Nunca mostra status, stack ou texto tecnico ("A API respondeu 400",
// "One or more validation errors occurred."). Regras puras (status + corpo), para testar.

/** Corpo de erro da API: { codigo, motivo, campo? } (ErroIdentidade, ErroCarteira, ErroRequisicao...). */
export type CorpoErro = { codigo?: string | null; motivo?: string | null; campo?: string | null };

/** Campos do cadastro, com o nome do JSON (o "campo" que a API devolve). */
export type CampoCadastro =
  | "nome"
  | "login"
  | "senha"
  | "cpf"
  | "dataNascimento"
  | "chavePix"
  | "aceiteRegulamento"
  | "celular"
  | "endereco.cep"
  | "endereco.rua"
  | "endereco.numero"
  | "endereco.complemento"
  | "endereco.bairro"
  | "endereco.cidade"
  | "endereco.estado";

export const MENSAGENS_CAMPO: Record<CampoCadastro, string> = {
  nome: "Informe o nome completo",
  login: "E-mail inválido",
  senha: "A senha precisa de ao menos 8 caracteres",
  cpf: "CPF inválido",
  dataNascimento: "Data de nascimento inválida",
  chavePix: "Chave Pix inválida",
  aceiteRegulamento: "É preciso aceitar o regulamento",
  celular: "Celular inválido: use DDD + número, ex.: (11) 91234-5678",
  "endereco.cep": "CEP inválido",
  "endereco.rua": "Informe a rua",
  "endereco.numero": "Informe o número",
  "endereco.complemento": "Complemento muito longo",
  "endereco.bairro": "Informe o bairro",
  "endereco.cidade": "Informe a cidade",
  "endereco.estado": "Informe o estado (UF)",
};

/** Codigos com frase propria (MotivoRecusaCadastro e CodigosErro do backend). */
export const MENSAGENS_CODIGO: Record<string, string> = {
  CpfInvalido: "CPF inválido",
  MenorDeIdade: "Você precisa ter 18 anos ou mais",
  CpfEmUso: "Já existe uma conta com esse CPF",
  LoginEmUso: "Esse e-mail já está em uso",
  RegulamentoNaoAceito: "É preciso aceitar o regulamento",
  TokenInvalido: "Este link de redefinição não é válido ou já foi usado. Peça um novo.",
  TokenExpirado: "Este link de redefinição expirou. Peça um novo.",
};

/** Codigos genericos: so usados quando a API nao mandou um motivo legivel. */
const GENERICOS_CODIGO: Record<string, string> = {
  RequisicaoInvalida: "Dados inválidos: confira os campos e tente de novo.",
  DadosInvalidos: "Dados inválidos: confira os campos e tente de novo.",
  NaoEncontrado: "Não encontramos o que você procurou.",
  Conflito: "Não foi possível concluir agora: a situação mudou. Atualize e tente de novo.",
  MuitasTentativas: "Muitas tentativas seguidas. Aguarde um pouco e tente de novo.",
};

export const MENSAGEM_SEM_CONEXAO = "Sem conexão com o servidor. Verifique sua internet e tente de novo.";

/** Frase pelo status, quando nao ha corpo util. */
export function mensagemDoStatus(status: number): string {
  if (status === 400) return "Não foi possível concluir: confira os dados e tente de novo.";
  if (status === 401) return "Sua sessão expirou. Entre de novo.";
  if (status === 403) return "Você não tem permissão para isso.";
  if (status === 404) return "Não encontramos o que você procurou.";
  if (status === 409) return GENERICOS_CODIGO.Conflito;
  if (status === 413) return "O envio ficou grande demais.";
  if (status === 422) return "A operação foi recusada.";
  if (status === 429) return GENERICOS_CODIGO.MuitasTentativas;
  if (status >= 500) return "Tivemos um problema do nosso lado. Tente de novo em instantes.";
  return "Não foi possível concluir. Tente de novo.";
}

/** Le { codigo, motivo, campo } de um corpo qualquer (null, texto, ProblemDetails...). */
export function lerCorpoErro(corpo: unknown): CorpoErro {
  if (!corpo || typeof corpo !== "object") return {};
  const o = corpo as Record<string, unknown>;
  const texto = (v: unknown) => (typeof v === "string" && v.trim() ? v.trim() : null);
  return { codigo: texto(o.codigo), motivo: texto(o.motivo), campo: texto(o.campo) };
}

function campoCadastro(campo: string | null | undefined): CampoCadastro | null {
  return campo && campo in MENSAGENS_CAMPO ? (campo as CampoCadastro) : null;
}

/**
 * Campo do formulario a que o erro se refere (para a mensagem aparecer junto dele), ou null. Vem do "campo" da API;
 * sem ele, alguns codigos ja dizem o campo (CpfInvalido -> cpf, MenorDeIdade -> dataNascimento...).
 */
export function campoDoErro(corpo: unknown): CampoCadastro | null {
  const { codigo, campo } = lerCorpoErro(corpo);
  const doCampo = campoCadastro(campo);
  if (doCampo) return doCampo;
  if (codigo === "CpfInvalido" || codigo === "CpfEmUso") return "cpf";
  if (codigo === "MenorDeIdade") return "dataNascimento";
  if (codigo === "LoginEmUso") return "login";
  if (codigo === "RegulamentoNaoAceito") return "aceiteRegulamento";
  return null;
}

/**
 * Frase do erro: (1) codigo com frase propria; (2) recusa de dados com campo -> a frase do campo; (3) o motivo da API
 * (ja em portugues legivel, com detalhes como "tente em 15 min"); (4) frase do codigo generico; (5) frase do status.
 * Nunca o "title" do ProblemDetails (ingles tecnico) nem o numero do status.
 */
export function mensagemAmigavel(status: number, corpo: unknown): string {
  const { codigo, motivo } = lerCorpoErro(corpo);
  if (codigo && MENSAGENS_CODIGO[codigo]) return MENSAGENS_CODIGO[codigo];
  const campo = campoCadastro(lerCorpoErro(corpo).campo);
  if (campo && (codigo === "DadosInvalidos" || codigo === "RequisicaoInvalida")) return motivo ?? MENSAGENS_CAMPO[campo];
  if (motivo) return motivo;
  if (codigo && GENERICOS_CODIGO[codigo]) return GENERICOS_CODIGO[codigo];
  return mensagemDoStatus(status);
}
