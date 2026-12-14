import { useQuery } from "@tanstack/react-query";
import { api } from "@/lib/api/client";
import type { ContaResposta, LancamentoResposta, PerfilClienteResposta, SaldoResposta } from "@/lib/api/tipos";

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

export const chaveConta = (clienteId: string) => ["carteira", clienteId, "conta"] as const;

/**
 * GET /api/carteira/{clienteId}/conta: estado (Ativa/Pendente/Bloqueada). O backend so manda
 * motivo e quem bloqueou para Gerente/Admin. Sem clienteId (Gerente/Admin em /jogos), nao busca.
 */
export function useConta(clienteId: string | null) {
  return useQuery({
    queryKey: chaveConta(clienteId ?? ""),
    queryFn: () => api<ContaResposta>(`/api/carteira/${clienteId}/conta`),
    enabled: clienteId !== null,
  });
}

export const chaveExtrato = (clienteId: string) => ["carteira", clienteId, "extrato"] as const;

/** GET /api/carteira/{clienteId}/extrato: ultimos lancamentos, do mais recente ao mais antigo. */
export function useExtrato(clienteId: string, limite = 50) {
  return useQuery({
    queryKey: chaveExtrato(clienteId),
    queryFn: () => api<LancamentoResposta[]>(`/api/carteira/${clienteId}/extrato?limite=${limite}`),
  });
}
