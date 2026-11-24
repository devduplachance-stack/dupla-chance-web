import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { LiberarCreditoRequest, SaldoResposta } from "@/lib/api/tipos";

export const chaveSaldo = (clienteId: string) => ["carteira", clienteId, "saldo"] as const;

export function useSaldo(clienteId: string) {
  return useQuery({
    queryKey: chaveSaldo(clienteId),
    queryFn: () => api<SaldoResposta>(`/api/carteira/${clienteId}/saldo`),
  });
}

/** DEV: libera credito para o cliente (o fluxo real e do gerente, no back-office). */
export function useLiberarCredito() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (req: LiberarCreditoRequest) =>
      api<SaldoResposta>("/api/carteira/creditos", { method: "POST", json: req }),
    onSuccess: (_, req) => queryClient.invalidateQueries({ queryKey: chaveSaldo(req.clienteId) }),
  });
}
