import { useAuth } from "@/store/auth";
import { campoDoErro, lerCorpoErro, MENSAGEM_SEM_CONEXAO, mensagemAmigavel } from "./erros";

/**
 * Cliente HTTP fino para a API .NET (dupla-chance).
 *
 * A URL vem de NEXT_PUBLIC_API_URL, inlined pelo Next no build: precisa ser lida assim,
 * literalmente (process.env.NEXT_PUBLIC_API_URL), para o Next conseguir substituir.
 */
const BASE_URL = process.env.NEXT_PUBLIC_API_URL;

/**
 * Erro de resposta da API, com o status e o corpo ({ codigo, motivo, campo? }). A mensagem e SEMPRE uma frase legivel
 * (ver erros.ts): nunca o status, a stack ou o "title" em ingles do ProblemDetails. As telas podem mostrar
 * error.message direto.
 */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly corpo: unknown,
  ) {
    super(mensagemAmigavel(status, corpo));
    this.name = "ApiError";
  }

  /** Codigo estavel do corpo (CpfInvalido, LoginEmUso, RequisicaoInvalida...), se veio. */
  get codigo(): string | null {
    return lerCorpoErro(this.corpo).codigo ?? null;
  }

  /** Campo do formulario a que o erro se refere (cadastro), se da para saber. */
  get campo() {
    return campoDoErro(this.corpo);
  }
}

/** Falha de rede (servidor fora, sem internet, CORS): mensagem legivel no lugar do "Failed to fetch". */
export class ErroDeRede extends Error {
  constructor(public readonly causa: unknown) {
    super(MENSAGEM_SEM_CONEXAO);
    this.name = "ErroDeRede";
  }
}

type Opcoes = Omit<RequestInit, "body"> & {
  /** Corpo serializado como JSON. */
  json?: unknown;
};

/** Faz a requisicao; com sessao, manda "Authorization: Bearer <token>". */
export async function api<T>(caminho: string, { json, headers, ...init }: Opcoes = {}): Promise<T> {
  if (!BASE_URL) {
    throw new Error("NEXT_PUBLIC_API_URL não está definida (veja .env.example).");
  }

  const token = useAuth.getState().token;
  let resposta: Response;
  try {
    resposta = await fetch(`${BASE_URL}${caminho}`, {
      ...init,
      headers: {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(json !== undefined ? { "Content-Type": "application/json" } : {}),
        ...headers,
      },
      body: json !== undefined ? JSON.stringify(json) : undefined,
    });
  } catch (e) {
    // Cancelamento (react-query ao trocar de tela) segue como veio; o resto e falha de rede.
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    throw new ErroDeRede(e);
  }

  // Token recusado pelo backend (expirado, chave trocada...): encerra a sessao local; a protecao
  // de rota leva para o /login.
  if (resposta.status === 401 && token && useAuth.getState().token === token) {
    useAuth.getState().sair();
  }

  const texto = await resposta.text();
  const corpo = lerJson(texto);
  // Sucesso com corpo que nao e JSON: nao da para usar (nao acontece com a API; protege a tela).
  if (resposta.ok && texto && corpo === undefined) throw new ApiError(502, null);

  if (!resposta.ok) {
    throw new ApiError(resposta.status, corpo);
  }
  return (corpo ?? null) as T;
}

/** JSON do corpo; vazio = null; texto que nao e JSON (pagina de erro de proxy, HTML) = undefined. */
export function lerJson(texto: string): unknown {
  if (!texto) return null;
  try {
    return JSON.parse(texto);
  } catch {
    return undefined;
  }
}
