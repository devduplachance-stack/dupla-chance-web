import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { api } from "@/lib/api/client";
import type { SelecaoBilhete } from "@/store/bilhete";

// GET /api/vitrine (publico; no OpenAPI: components["schemas"]["VitrineResposta"]). Tudo decidido no backend por
// config (Vitrine:*): a whitelist ordenada das ligas principais e as Odds Turbinadas vigentes (odd ofertada x fator,
// clampada nos tetos da casa). O zod valida em tempo de execucao.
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

/** Pernas da oferta como selecoes do bilhete, na odd TURBINADA (com a original guardada para desfazer o boost). */
export function pernasDaTurbinada(oferta: OfertaTurbinada): SelecaoBilhete[] {
  return oferta.pernas.map((p) => ({
    jogo: p.jogo,
    mercado: p.mercado,
    selecao: p.selecao,
    odd: p.oddTurbinada,
    versao: p.versao,
    descricaoJogo: p.descricaoJogo,
    nomeMercado: p.nomeMercado,
    rotulo: p.rotulo,
    turbinada: { id: oferta.id, oddOriginal: p.oddOriginal },
  }));
}
