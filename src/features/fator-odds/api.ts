import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { chaveJogos } from "@/features/jogos/api";
import { api } from "@/lib/api/client";
import type { AlterarFatorOddsRequest, FatorOddsResposta } from "@/lib/api/tipos";

export const chaveFatorOdds = ["backoffice", "fator-odds"] as const;

/** GET /api/backoffice/fator-odds (so Admin). */
export function useFatorOdds() {
  return useQuery({
    queryKey: chaveFatorOdds,
    queryFn: () => api<FatorOddsResposta>("/api/backoffice/fator-odds"),
  });
}

/**
 * POST /api/backoffice/fator-odds (alterar ou zerar). Depois: o fator, as odds servidas (mudam na
 * hora) e a auditoria (a mudanca entra na trilha).
 */
export function useAlterarFatorOdds() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (req: AlterarFatorOddsRequest) =>
      api<FatorOddsResposta>("/api/backoffice/fator-odds", { method: "POST", json: req }),
    onSuccess: (resposta) => {
      queryClient.setQueryData(chaveFatorOdds, resposta);
      return Promise.all([
        queryClient.invalidateQueries({ queryKey: chaveJogos }),
        queryClient.invalidateQueries({ queryKey: ["auditoria"] }),
      ]);
    },
  });
}
