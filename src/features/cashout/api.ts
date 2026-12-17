import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api/client";
import type {
  CashoutExecutadoResposta,
  CashoutRecusadoResposta,
  CashoutRequest,
  CashoutResposta,
} from "@/lib/api/tipos";
import { chaveBilhetes } from "@/features/bilhetes/api";

export const chaveCashout = (bilheteId: string) => ["cashout", bilheteId] as const;

/** GET /api/bilhetes/{id}/cashout: so para bilhete aberto; recota a cada 15 s (as odds andam). */
export function useCotacaoCashout(bilheteId: string, ativo: boolean) {
  return useQuery({
    queryKey: chaveCashout(bilheteId),
    queryFn: () => api<CashoutResposta>(`/api/bilhetes/${bilheteId}/cashout`),
    enabled: ativo,
    staleTime: 5_000,
    refetchInterval: ativo ? 15_000 : false,
    retry: false,
  });
}

export type ResultadoCashout =
  { tipo: "executado"; resposta: CashoutExecutadoResposta } | { tipo: "recusado"; resposta: CashoutRecusadoResposta };

/**
 * POST /api/bilhetes/{id}/cashout com o valor (e a versao) que o cliente viu. 200 = encerrado e creditado; 422 =
 * recusado (valor mudou, ja encerrado...), com a nova cotacao. Executado: recarrega bilhetes, saldo e extrato.
 */
export function useEncerrarCashout(bilheteId: string) {
  const qc = useQueryClient();
  return useMutation({
    mutationFn: async (req: CashoutRequest): Promise<ResultadoCashout> => {
      try {
        const resposta = await api<CashoutExecutadoResposta>(`/api/bilhetes/${bilheteId}/cashout`, {
          method: "POST",
          json: req,
        });
        return { tipo: "executado", resposta };
      } catch (e) {
        if (e instanceof ApiError && e.status === 422)
          return { tipo: "recusado", resposta: e.corpo as CashoutRecusadoResposta };
        throw e;
      }
    },
    onSuccess: (r) => {
      if (r.tipo === "recusado") {
        if (r.resposta.novaCotacao) qc.setQueryData(chaveCashout(bilheteId), r.resposta.novaCotacao);
        else void qc.invalidateQueries({ queryKey: chaveCashout(bilheteId) });
        return;
      }
      qc.removeQueries({ queryKey: chaveCashout(bilheteId) });
      void qc.invalidateQueries({ queryKey: chaveBilhetes });
      // Saldo e extrato ficam sob ["carteira", clienteId, ...]: recarrega todos.
      void qc.invalidateQueries({ queryKey: ["carteira"] });
    },
  });
}
