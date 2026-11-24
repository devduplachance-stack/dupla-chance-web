import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { BilheteResposta } from "@/lib/api/tipos";

export const chaveBilhetes = ["bilhetes"] as const;

/**
 * GET /api/bilhetes. O backend decide o que volta pelo token: Cliente recebe so os proprios;
 * Gerente/Admin recebem os de todos (a gerencia filtra por cliente na tela).
 */
export function useBilhetes() {
  return useQuery({
    queryKey: chaveBilhetes,
    queryFn: () => api<BilheteResposta[]>("/api/bilhetes"),
  });
}
