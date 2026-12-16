import type { ResultadoBusca } from "./api";

/** Espera depois da ultima tecla antes de buscar (ms). */
export const ESPERA_BUSCA_MS = 250;

/** Para onde leva um resultado da busca: jogo -> pagina do jogo; liga -> pagina da liga. */
export function hrefResultado(r: Pick<ResultadoBusca, "tipo" | "id">): string {
  return r.tipo === "liga" ? `/liga/${encodeURIComponent(r.id)}` : `/jogo/${encodeURIComponent(r.id)}`;
}

/** Proximo item ativo na lista (setas): circula; sem itens, -1. */
export function moverAtivo(atual: number, total: number, passo: 1 | -1): number {
  if (total <= 0) return -1;
  if (atual < 0) return passo === 1 ? 0 : total - 1;
  return (atual + passo + total) % total;
}
