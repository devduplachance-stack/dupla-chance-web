import { maisRecentesPrimeiro } from "@/features/bilhetes/apresentacao";
import type { BilheteResposta } from "@/lib/api/tipos";

/**
 * Resultado de uma selecao na liquidacao, como o POST /api/bilhetes/{id}/liquidar espera. Void devolve a
 * perna (odd 1); HalfWon/HalfLost sao as metades de linha de quarto (meio ganho / meio perdido).
 */
export type ResultadoSelecao = "Won" | "Lost" | "Void" | "HalfWon" | "HalfLost";

/** Opcoes do formulario do gerente, na ordem da tela. */
export const OPCOES_RESULTADO: readonly (readonly [ResultadoSelecao, string])[] = [
  ["Won", "Ganhou"],
  ["Lost", "Perdeu"],
  ["Void", "Devolvida"],
  ["HalfWon", "Meio ganho"],
  ["HalfLost", "Meio perdido"],
];

const VALIDOS = new Set<string>(OPCOES_RESULTADO.map(([v]) => v));

/** Resultados das pernas ja apuradas (o formulario comeca com eles; so as pendentes ficam para escolher). */
export function resultadosJaApurados(
  bilhete: Pick<BilheteResposta, "selecoes">,
): Record<string, ResultadoSelecao | undefined> {
  const r: Record<string, ResultadoSelecao | undefined> = {};
  for (const s of bilhete.selecoes)
    if (s.resultado && VALIDOS.has(s.resultado)) r[s.selecao] = s.resultado as ResultadoSelecao;
  return r;
}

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
