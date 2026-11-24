import { maisRecentesPrimeiro } from "@/features/bilhetes/apresentacao";
import type { BilheteResposta } from "@/lib/api/tipos";

/** Resultado de uma selecao na liquidacao, como o POST /api/bilhetes/{id}/liquidar espera. */
export type ResultadoSelecao = "Won" | "Lost";

/**
 * Bilhetes de um cliente, do mais recente ao mais antigo. Para o gerente, GET /api/bilhetes
 * devolve os de todos os clientes; o filtro e aqui.
 */
export function bilhetesDoCliente(bilhetes: readonly BilheteResposta[], clienteId: string): BilheteResposta[] {
  const alvo = clienteId.toLowerCase();
  return maisRecentesPrimeiro(bilhetes.filter((b) => b.clienteId.toLowerCase() === alvo));
}

/** Monta o corpo da liquidacao; null enquanto alguma selecao do bilhete estiver sem resultado. */
export function montarLiquidacao(
  bilhete: Pick<BilheteResposta, "selecoes">,
  resultados: Readonly<Record<string, ResultadoSelecao | undefined>>,
): { resultados: Record<string, ResultadoSelecao> } | null {
  const corpo: Record<string, ResultadoSelecao> = {};
  for (const s of bilhete.selecoes) {
    const r = resultados[s.selecao];
    if (!r) return null;
    corpo[s.selecao] = r;
  }
  return { resultados: corpo };
}
