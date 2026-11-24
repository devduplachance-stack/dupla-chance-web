import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { PerfilClienteResposta, SaldoResposta } from "@/lib/api/tipos";

export const chaveSaldo = (clienteId: string) => ["carteira", clienteId, "saldo"] as const;

export function useSaldo(clienteId: string) {
  return useQuery({
    queryKey: chaveSaldo(clienteId),
    queryFn: () => api<SaldoResposta>(`/api/carteira/${clienteId}/saldo`),
  });
}

export const chaveMeuPerfil = ["identidade", "eu"] as const;

/** GET /api/identidade/eu: perfil do cliente logado (o backend usa o usuario do token). */
export function useMeuPerfil() {
  return useQuery({
    queryKey: chaveMeuPerfil,
    queryFn: () => api<PerfilClienteResposta>("/api/identidade/eu"),
  });
}
