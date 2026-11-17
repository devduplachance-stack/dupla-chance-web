/**
 * Cliente HTTP fino para a API .NET (dupla-chance).
 *
 * A URL vem de NEXT_PUBLIC_API_URL, inlined pelo Next no build: precisa ser lida assim,
 * literalmente (process.env.NEXT_PUBLIC_API_URL), para o Next conseguir substituir.
 */
const BASE_URL = process.env.NEXT_PUBLIC_API_URL;

/** Erro de resposta da API, com o status e o corpo (a API devolve { motivo } nas recusas). */
export class ApiError extends Error {
  constructor(
    public readonly status: number,
    public readonly corpo: unknown,
  ) {
    const motivo =
      corpo && typeof corpo === "object" && "motivo" in corpo ? String((corpo as { motivo: unknown }).motivo) : null;
    super(motivo ?? `A API respondeu ${status}`);
    this.name = "ApiError";
  }
}

type Opcoes = Omit<RequestInit, "body"> & {
  /** Corpo serializado como JSON. */
  json?: unknown;
};

export async function api<T>(caminho: string, { json, headers, ...init }: Opcoes = {}): Promise<T> {
  if (!BASE_URL) {
    throw new Error("NEXT_PUBLIC_API_URL não está definida (veja .env.example).");
  }

  const resposta = await fetch(`${BASE_URL}${caminho}`, {
    ...init,
    headers: {
      Accept: "application/json",
      ...(json !== undefined ? { "Content-Type": "application/json" } : {}),
      ...headers,
    },
    body: json !== undefined ? JSON.stringify(json) : undefined,
  });

  const texto = await resposta.text();
  const corpo: unknown = texto ? JSON.parse(texto) : null;

  if (!resposta.ok) {
    throw new ApiError(resposta.status, corpo);
  }
  return corpo as T;
}
