import { useAuth } from "@/store/auth";

/**
 * Cliente HTTP fino para a API .NET (dupla-chance).
 *
 * A URL vem de NEXT_PUBLIC_API_URL, inlined pelo Next no build: precisa ser lida assim,
 * literalmente (process.env.NEXT_PUBLIC_API_URL), para o Next conseguir substituir.
 */
const BASE_URL = process.env.NEXT_PUBLIC_API_URL;

/**
 * Erro de resposta da API, com o status e o corpo. A API devolve { motivo } nas recusas; erros
 * de validacao do ASP.NET vem como ProblemDetails ({ title }).
 */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly corpo: unknown,
  ) {
    super(mensagemDoCorpo(corpo) ?? `A API respondeu ${status}`);
    this.name = "ApiError";
  }
}

function mensagemDoCorpo(corpo: unknown): string | null {
  if (!corpo || typeof corpo !== "object") return null;
  if ("motivo" in corpo) return String(corpo.motivo);
  if ("title" in corpo) return String(corpo.title);
  return null;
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
  const resposta = await fetch(`${BASE_URL}${caminho}`, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...(json !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: json !== undefined ? JSON.stringify(json) : undefined,
  });

  // Token recusado pelo backend (expirado, chave trocada...): encerra a sessao local; a protecao
  // de rota leva para o /login.
  if (resposta.status === 401 && token && useAuth.getState().token === token) {
    useAuth.getState().sair();
  }

  const texto = await resposta.text();
  const corpo: unknown = texto ? JSON.parse(texto) : null;

  if (!resposta.ok) {
    throw new ApiError(resposta.status, corpo);
  }
  return corpo as T;
}
