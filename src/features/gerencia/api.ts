import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { chaveBilhetes } from "@/features/bilhetes/api";
import { chaveConta, chaveSaldo } from "@/features/conta/api";
import { api } from "@/lib/api/client";
import { destravarDoisFatores, resetarDoisFatores } from "./dois-fatores-admin";
import type {
  ClienteResposta,
  ContaResposta,
  DestravarDoisFatoresResposta,
  QuitacaoResposta,
  LiberarCreditoRequest,
  LiquidacaoResposta,
  LiquidarRequest,
  SaldoResposta,
} from "@/lib/api/tipos";

export const chaveClientes = ["identidade", "clientes"] as const;

/** GET /api/identidade/clientes (Gerente/Admin; o token vai pelo cliente de API). */
export function useClientes() {
  return useQuery({
    queryKey: chaveClientes,
    queryFn: () => api<ClienteResposta[]>("/api/identidade/clientes"),
  });
}

/** O gerente libera credito para o cliente; depois atualiza o saldo dele. */
export function useLiberarCredito() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (req: LiberarCreditoRequest) =>
      api<SaldoResposta>("/api/carteira/creditos", { method: "POST", json: req }),
    onSuccess: (_, req) => queryClient.invalidateQueries({ queryKey: chaveSaldo(req.clienteId) }),
  });
}

/** POST /api/bilhetes/{id}/liquidar; depois atualiza os bilhetes e o saldo (premio, se ganhou). */
export function useLiquidarBilhete() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ bilheteId, corpo }: { bilheteId: string; clienteId: string; corpo: LiquidarRequest }) =>
      api<LiquidacaoResposta>(`/api/bilhetes/${bilheteId}/liquidar`, { method: "POST", json: corpo }),
    onSuccess: (_, { clienteId }) =>
      Promise.all([
        queryClient.invalidateQueries({ queryKey: chaveBilhetes }),
        queryClient.invalidateQueries({ queryKey: chaveSaldo(clienteId) }),
      ]),
  });
}

/** Depois de bloquear/desbloquear: estado da conta e saldo do cliente atualizados. */
function useAtualizarConta() {
  const queryClient = useQueryClient();
  return (clienteId: string) =>
    Promise.all([
      queryClient.invalidateQueries({ queryKey: chaveConta(clienteId) }),
      queryClient.invalidateQueries({ queryKey: chaveSaldo(clienteId) }),
    ]);
}

/** POST /api/carteira/{id}/bloquear (motivo obrigatorio). 400 sem motivo, 409 se ja bloqueada. */
export function useBloquear() {
  const atualizar = useAtualizarConta();
  return useMutation({
    mutationFn: ({ clienteId, motivo }: { clienteId: string; motivo: string }) =>
      api<ContaResposta>(`/api/carteira/${clienteId}/bloquear`, { method: "POST", json: { motivo } }),
    onSettled: (_, __, { clienteId }) => atualizar(clienteId),
  });
}

/** POST /api/carteira/{id}/desbloquear (Bloqueada -> Ativa). 409 se a conta nao esta bloqueada. */
export function useDesbloquear() {
  const atualizar = useAtualizarConta();
  return useMutation({
    mutationFn: ({ clienteId }: { clienteId: string }) =>
      api<ContaResposta>(`/api/carteira/${clienteId}/desbloquear`, { method: "POST", json: {} }),
    onSettled: (_, __, { clienteId }) => atualizar(clienteId),
  });
}

/**
 * POST /api/carteira/{id}/quitar-pendencia: o Pix da pendencia caiu (Pendente -> Ativa). Nao leva
 * valor: quita as pendencias abertas. 409 com a mensagem da API se nao houver o que quitar.
 */
export function useQuitarPendencia() {
  const atualizar = useAtualizarConta();
  return useMutation({
    mutationFn: ({ clienteId }: { clienteId: string }) =>
      api<QuitacaoResposta>(`/api/carteira/${clienteId}/quitar-pendencia`, { method: "POST", json: {} }),
    onSettled: (_, __, { clienteId }) => atualizar(clienteId),
  });
}

/** Admin: reseta o 2FA do usuario do cliente (resultado ja com a mensagem: sucesso ou aviso da API). */
export function useResetarDoisFatores() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (usuarioId: string) =>
      resetarDoisFatores(usuarioId, (id) => api(`/api/identidade/usuarios/${id}/resetar-2fa`, { method: "POST" })),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ["auditoria"] }),
  });
}

/** Admin: destrava o 2FA do usuario do cliente (bloqueado por tentativas). */
export function useDestravarDoisFatores() {
  return useMutation({
    mutationFn: (usuarioId: string) =>
      destravarDoisFatores(usuarioId, (id) =>
        api<DestravarDoisFatoresResposta>(`/api/identidade/usuarios/${id}/destravar-2fa`, { method: "POST" }),
      ),
  });
}
