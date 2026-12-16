import { keepPreviousData, useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { api, ApiError } from "@/lib/api/client";

// POST /api/ingestao/criar-aposta/cotar: 200 com a odd combinada (com o fator global) ou 422 com o motivo.
const pernaSchema = z.object({
  selecao: z.string(),
  mercado: z.string(),
  nomeMercado: z.string().nullish(),
  rotulo: z.string().nullish(),
  oddReferencia: z.number(),
});

export const cotacaoSchema = z.object({
  jogo: z.string().nullish(),
  odd: z.number().nullish(),
  probabilidade: z.number().nullish(),
  produtoIngenuo: z.number().nullish(),
  pernas: z.array(pernaSchema).default([]),
  motivo: z.string().nullish(),
});

export type CotacaoCriarAposta = z.infer<typeof cotacaoSchema>;

export async function cotarCriarAposta(selecoes: readonly string[]): Promise<CotacaoCriarAposta> {
  try {
    return cotacaoSchema.parse(await api<unknown>("/api/ingestao/criar-aposta/cotar", { method: "POST", json: { selecoes } }));
  } catch (e) {
    if (e instanceof ApiError && e.status === 422) return cotacaoSchema.parse(e.corpo ?? { motivo: "Criar Aposta recusado" });
    throw e;
  }
}

/** Cotacao das pernas; refaz quando elas ou os precos do jogo (assinatura) mudam. Menos de 2 pernas: nao cota. */
export function useCotacaoCriarAposta(selecoes: readonly string[], assinatura: string) {
  return useQuery({
    queryKey: ["criar-aposta", "cotar", [...selecoes], assinatura],
    queryFn: () => cotarCriarAposta(selecoes),
    enabled: selecoes.length >= 2,
    placeholderData: keepPreviousData,
    staleTime: 15_000,
  });
}
