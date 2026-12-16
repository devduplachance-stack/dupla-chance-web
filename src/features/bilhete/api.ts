import { useMutation } from "@tanstack/react-query";
import { api, ApiError } from "@/lib/api/client";
import type { ApostaRequest, ApostaResposta } from "@/lib/api/tipos";
import { pernasDoBilhete, tipoAutomatico, turbinadaDoBilhete, type SelecaoBilhete, type TipoBilhete } from "@/store/bilhete";

/**
 * Monta o corpo de POST /api/apostas a partir do bilhete. Jogo e mercado vao porque o DTO ainda
 * exige, mas a casa ignora e usa os do catalogo dela; a odd e a que o cliente viu.
 */
export function montarAposta(params: {
  clienteId: string;
  /** Sem tipo: automatico pelas pernas (1 = Simples, 2+ = Multipla). */
  tipo?: TipoBilhete;
  selecoes: SelecaoBilhete[];
  valor: number;
  requestId: string;
  /** Odd combinada de cada bloco same-game (por jogo), a que o cliente viu: a casa re-cota e confere. */
  oddsBlocos?: ReadonlyMap<string, number>;
}): ApostaRequest {
  const pernas = pernasDoBilhete(params.selecoes);
  // Selecao de bloco same-game (2+ do mesmo jogo): vai com a chave do bloco (o jogo) e a odd combinada vista.
  const blocos = new Set(pernas.filter((p) => p.tipo === "sameGame").map((p) => p.jogo));
  // Odd Turbinada: so com o bilhete igual a oferta (todas as pernas dela); a odd enviada e a turbinada.
  const turbinada = turbinadaDoBilhete(params.selecoes);
  return {
    ...(turbinada ? { turbinada } : {}),
    requestId: params.requestId,
    clienteId: params.clienteId,
    tipo: params.tipo ?? tipoAutomatico(pernas),
    valor: params.valor,
    selecoes: params.selecoes.map((s) => {
      const bloco = s.sameGame && blocos.has(s.jogo);
      return {
        evento: s.jogo,
        mercado: s.mercado,
        selecao: s.selecao,
        odd: s.odd,
        versao: s.versao,
        ...(bloco ? { bloco: s.jogo, oddBloco: params.oddsBlocos?.get(s.jogo) ?? null } : {}),
      };
    }),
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
