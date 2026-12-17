import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { BilheteResposta } from "@/lib/api/tipos";

/** Prefixo de TODAS as consultas de bilhetes (com ou sem filtro): invalidar esta chave recarrega todas. */
export const chaveBilhetes = ["bilhetes"] as const;

/** Filtros do GET /api/bilhetes: status (Aberto, Ganho, Perdido, Devolvido) e periodo da aposta [de, ate) em ISO. */
export type FiltroBilhetes = { status?: string | null; de?: string | null; ate?: string | null };

/** Query string do filtro ("status=Ganho&de=..."), sem os vazios; "" sem filtro. */
export function queryDoFiltro(filtro: FiltroBilhetes = {}): string {
  const q = new URLSearchParams();
  if (filtro.status) q.set("status", filtro.status);
  if (filtro.de) q.set("de", filtro.de);
  if (filtro.ate) q.set("ate", filtro.ate);
  return q.toString();
}

export const chaveBilhetesDe = (filtro: FiltroBilhetes = {}) => {
  const q = queryDoFiltro(filtro);
  return q ? ([...chaveBilhetes, q] as const) : chaveBilhetes;
};

/**
 * GET /api/bilhetes. O backend decide o que volta pelo token: Cliente recebe so os proprios;
 * Gerente/Admin recebem os de todos (a gerencia filtra por cliente na tela). Com filtro, o backend filtra; ao
 * trocar de filtro a lista anterior fica na tela ate a nova chegar (sem piscar o "Carregando").
 */
export function useBilhetes(filtro: FiltroBilhetes = {}) {
  const q = queryDoFiltro(filtro);
  return useQuery({
    queryKey: chaveBilhetesDe(filtro),
    queryFn: () => api<BilheteResposta[]>(q ? `/api/bilhetes?${q}` : "/api/bilhetes"),
    placeholderData: keepPreviousData,
  });
}
