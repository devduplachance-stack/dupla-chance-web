import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { api } from "@/lib/api/client";
import type { SelecaoBilhete } from "@/store/bilhete";

// GET /api/vitrine e GET /api/vitrine/jogos/{jogo}/sugerida (publicos). Tudo decidido no backend por config (Vitrine:*):
// a whitelist ordenada das ligas principais, as Odds Turbinadas (combo same-game de um jogo, pelo modelo de gols, com
// boost limitado pelo hold minimo da casa) e a aposta sugerida do jogo (o mesmo combo, sem boost). O zod valida.
const pernaTurbinadaSchema = z.object({
  jogo: z.string(),
  mercado: z.string(),
  selecao: z.string(),
  rotulo: z.string(),
  nomeMercado: z.string(),
  descricaoJogo: z.string(),
  oddOriginal: z.number(),
  oddTurbinada: z.number(),
  versao: z.number(),
});

const ofertaTurbinadaSchema = z.object({
  id: z.string(),
  titulo: z.string(),
  criterio: z.string(),
  oddOriginal: z.number(),
  oddTurbinada: z.number(),
  fator: z.number(),
  /** Maior valor que cabe no teto de pagamento da casa com a odd turbinada. */
  valorMaximo: z.number(),
  pernas: z.array(pernaTurbinadaSchema),
  /** O jogo do combo (same-game: um jogo so). */
  jogo: z.string().nullish(),
});

export const vitrineSchema = z.object({
  /** sport_key em ordem de prioridade; sufixo "*" = prefixo (ex.: "tennis_atp_wimbledon*"). */
  ligasPrincipais: z.array(z.string()),
  turbinadas: z.array(ofertaTurbinadaSchema),
});

export type Vitrine = z.infer<typeof vitrineSchema>;
export type OfertaTurbinada = z.infer<typeof ofertaTurbinadaSchema>;

export const chaveVitrine = ["vitrine"] as const;

export function useVitrine() {
  return useQuery({
    queryKey: chaveVitrine,
    queryFn: async () => vitrineSchema.parse(await api<unknown>("/api/vitrine")),
    // As turbinadas seguem o book: um preco novo gera outra oferta (outro id). Revalida com frequencia.
    refetchInterval: 60_000,
  });
}

export const chaveSugerida = (jogo: string) => ["vitrine", "sugerida", jogo] as const;

/** Aposta sugerida do jogo (204 = sem sugestao: null). */
export async function buscarSugerida(jogo: string): Promise<OfertaTurbinada | null> {
  const r = await api<unknown>(`/api/vitrine/jogos/${encodeURIComponent(jogo)}/sugerida`);
  return r == null || r === "" ? null : ofertaTurbinadaSchema.parse(r);
}

export function useSugerida(jogo: string | null) {
  return useQuery({
    queryKey: chaveSugerida(jogo ?? ""),
    queryFn: () => buscarSugerida(jogo!),
    enabled: jogo !== null,
    refetchInterval: 60_000,
  });
}

/**
 * Pernas da oferta como o BLOCO same-game do bilhete (odd de cada perna = a do book), com a odd combinada da oferta:
 * turbinada (fator > 1) ou sugerida (fator 1, sem riscado).
 */
export function pernasDaTurbinada(oferta: OfertaTurbinada): SelecaoBilhete[] {
  const tipo = oferta.fator > 1 ? "turbinada" : "sugerida";
  return oferta.pernas.map((p) => ({
    jogo: p.jogo,
    mercado: p.mercado,
    selecao: p.selecao,
    odd: p.oddOriginal,
    versao: p.versao,
    descricaoJogo: p.descricaoJogo,
    nomeMercado: p.nomeMercado,
    rotulo: p.rotulo,
    sameGame: true,
    turbinada: { id: oferta.id, oddBloco: oferta.oddTurbinada, oddBlocoOriginal: oferta.oddOriginal, tipo },
  }));
}
