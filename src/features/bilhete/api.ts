import { useMutation } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api/client";
import type { ApostaRequest, ApostaResposta } from "@/lib/api/tipos";
import type { SelecaoBilhete, TipoBilhete } from "@/store/bilhete";

/**
 * Monta o corpo de POST /api/apostas a partir do bilhete. Jogo e mercado vao porque o DTO ainda
 * exige, mas a casa ignora e usa os do catalogo dela; a odd e a que o cliente viu.
 */
export function montarAposta(params: {
  clienteId: string;
  tipo: TipoBilhete;
  selecoes: SelecaoBilhete[];
  valor: number;
  requestId: string;
}): ApostaRequest {
  return {
    requestId: params.requestId,
    clienteId: params.clienteId,
    tipo: params.tipo,
    valor: params.valor,
    selecoes: params.selecoes.map((s) => ({
      evento: s.jogo,
      mercado: s.mercado,
      selecao: s.selecao,
      odd: s.odd,
      versao: s.versao,
    })),
  };
}

/**
 * Aceita (200, inclusive enviada para a mesa de risco) ou recusada pela casa (422, com motivo).
 * Erro de requisicao (400) ou de rede sai como erro da mutation.
 */
export type ResultadoAposta =
  | { tipo: "aceita"; resposta: ApostaResposta; valor: number }
  | { tipo: "recusada"; resposta: ApostaResposta };

export function useApostar() {
  return useMutation({
    mutationFn: async (req: ApostaRequest): Promise<ResultadoAposta> => {
      try {
        const resposta = await api<ApostaResposta>("/api/apostas", { method: "POST", json: req });
        return { tipo: "aceita", resposta, valor: req.valor };
      } catch (e) {
        if (e instanceof ApiError && e.status === 422) {
          return { tipo: "recusada", resposta: e.corpo as ApostaResposta };
        }
        throw e;
      }
    },
  });
}
