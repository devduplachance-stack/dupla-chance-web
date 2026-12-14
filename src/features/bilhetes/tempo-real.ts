import { z } from "zod";

// Push das liquidacoes do cliente: GET /api/bilhetes/stream (SSE). Lido com fetch (e nao EventSource)
// porque o stream exige o "Authorization: Bearer" no cabecalho; o token nunca vai na URL.

export type EventoSse = { evento: string; dados: string };

/**
 * Parser incremental de text/event-stream: recebe os pedacos como chegam (podem cortar uma linha ou
 * um evento no meio) e devolve os eventos completos. Comentarios (": ping") sao ignorados.
 */
export function criarLeitorSse(): (pedaco: string) => EventoSse[] {
  let resto = "";
  let evento = "message";
  let dados: string[] = [];

  return (pedaco) => {
    resto += pedaco;
    const linhas = resto.split(/\r?\n/);
    resto = linhas.pop() ?? "";
    const prontos: EventoSse[] = [];
    for (const linha of linhas) {
      if (linha === "") {
        if (dados.length > 0) prontos.push({ evento, dados: dados.join("\n") });
        evento = "message";
        dados = [];
      } else if (linha.startsWith(":")) {
        continue;
      } else if (linha.startsWith("event:")) {
        evento = linha.slice(6).trim();
      } else if (linha.startsWith("data:")) {
        dados.push(linha.slice(5).replace(/^ /, ""));
      }
    }
    return prontos;
  };
}

const esquemaBilheteLiquidado = z.object({
  bilheteId: z.string(),
  status: z.string(),
  valorPago: z.number(),
  saldo: z.number(),
});

export type BilheteLiquidado = z.infer<typeof esquemaBilheteLiquidado>;

/** Dados do evento "bilhete"; JSON invalido ou fora do formato: null (ignora). */
export function lerBilheteLiquidado(dados: string): BilheteLiquidado | null {
  try {
    const r = esquemaBilheteLiquidado.safeParse(JSON.parse(dados));
    return r.success ? r.data : null;
  } catch {
    return null;
  }
}
