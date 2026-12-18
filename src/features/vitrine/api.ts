import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { apiPublica } from "@/lib/api/borda";
import { api } from "@/lib/api/client";
import type { SelecaoBilhete } from "@/store/bilhete";

// GET /api/vitrine, /api/vitrine/esporte/{esporte} e /api/vitrine/jogos/{jogo}/sugerida (publicos). Tudo decidido no backend por config (Vitrine:*):
// a whitelist ordenada das ligas principais, as Odds Turbinadas (combo same-game de um jogo, pelo modelo de gols; riscado
// = o preco do Criar aposta das mesmas pernas, ofertada = boost real com teto de generosidade) e a aposta sugerida do
// jogo (o mesmo tipo de combo, no preco normal do Criar aposta). O zod valida.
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

// Catalogo da vitrine (publico; no backend, um retrato por ciclo do feed): menu de esportes, landing por esporte, ligas
// e busca. Nada disso traz o book inteiro.
export const esporteSchema = z.object({ esporte: z.string(), quantidade: z.number(), aoVivo: z.number().nullish() });

/** Chave da contagem de jogos AO VIVO (todos os esportes) em useEsportes: o item "Ao vivo" do menu. */
export const CHAVE_AO_VIVO = "ao-vivo";

/** Lista de /api/vitrine/esportes -> contagem por esporte + o total ao vivo (CHAVE_AO_VIVO). */
export function contagensDosEsportes(lista: z.infer<typeof esporteSchema>[]): Record<string, number> {
  const r: Record<string, number> = Object.fromEntries(lista.map((e) => [e.esporte, e.quantidade]));
  r[CHAVE_AO_VIVO] = lista.reduce((t, e) => t + (e.aoVivo ?? 0), 0);
  return r;
}

export const ligaSchema = z.object({
  /** Vai em /liga/[id] e em /api/ingestao/precos?liga= (sport_key, ou "liga:{pais}|{liga}"). */
  id: z.string(),
  nome: z.string(),
  pais: z.string().nullish(),
  logoUrl: z.string().nullish(),
  esporte: z.string(),
  quantidade: z.number(),
});

export const landingSchema = z.object({
  esporte: z.string(),
  quantidade: z.number(),
  ligasPopulares: z.array(ligaSchema),
  turbinadas: z.array(ofertaTurbinadaSchema),
  destaque: z.array(z.string()),
  aoVivo: z.number(),
});

export const resultadoBuscaSchema = z.object({
  /** "jogo" (id = jogo: abre /jogo/[id]) ou "liga" (id = liga: abre /liga/[id]). */
  tipo: z.string(),
  id: z.string(),
  titulo: z.string(),
  subtitulo: z.string().nullish(),
  inicio: z.string().nullish(),
  esporte: z.string(),
});

export type LigaDoCatalogo = z.infer<typeof ligaSchema>;
export type Landing = z.infer<typeof landingSchema>;
export type ResultadoBusca = z.infer<typeof resultadoBuscaSchema>;

/** Jogos por esporte (menu lateral): 0 = "em breve". Mais o total ao vivo, em CHAVE_AO_VIVO. */
export function useEsportes() {
  return useQuery({
    queryKey: [...chaveVitrine, "esportes"],
    queryFn: async () => {
      const lista = z.array(esporteSchema).parse(await apiPublica<unknown>("/api/vitrine/esportes", api));
      return contagensDosEsportes(lista);
    },
    staleTime: 60_000,
    refetchInterval: 120_000,
  });
}

/**
 * Landing do esporte: ligas populares, turbinadas (futebol) e os ids do destaque. As turbinadas seguem o book (preco
 * novo = outra oferta, outro id): revalida com frequencia.
 */
export function useLanding(esporte: string) {
  return useQuery({
    queryKey: [...chaveVitrine, "esporte", esporte],
    queryFn: async () => landingSchema.parse(await apiPublica<unknown>(`/api/vitrine/esporte/${encodeURIComponent(esporte)}`, api)),
    refetchInterval: 60_000,
  });
}

/** Todas as ligas do esporte (lista "Todas as ligas", carregada quando entra em vista). */
export function useLigas(esporte: string, enabled = true) {
  return useQuery({
    queryKey: [...chaveVitrine, "ligas", esporte],
    queryFn: async () => z.array(ligaSchema).parse(await apiPublica<unknown>(`/api/vitrine/ligas?esporte=${encodeURIComponent(esporte)}`, api)),
    enabled,
    staleTime: 60_000,
  });
}

/** Termo minimo da busca (o backend tambem ignora menos de 2 letras). */
export const MINIMO_BUSCA = 2;

export function useBusca(termo: string) {
  const q = termo.trim();
  return useQuery({
    queryKey: [...chaveVitrine, "busca", q.toLowerCase()],
    queryFn: async () => z.array(resultadoBuscaSchema).parse(await apiPublica<unknown>(`/api/vitrine/busca?q=${encodeURIComponent(q)}&limite=12`, api)),
    enabled: q.length >= MINIMO_BUSCA,
    staleTime: 30_000,
    placeholderData: (anterior) => anterior,
  });
}

/** Rota da pagina de uma liga. */
export function hrefLiga(id: string) {
  return `/liga/${encodeURIComponent(id)}`;
}

export const chaveSugerida = (jogo: string) => ["vitrine", "sugerida", jogo] as const;

/** Aposta sugerida do jogo (204 = sem sugestao: null). */
export async function buscarSugerida(jogo: string): Promise<OfertaTurbinada | null> {
  const r = await apiPublica<unknown>(`/api/vitrine/jogos/${encodeURIComponent(jogo)}/sugerida`, api);
  return r == null || r === "" ? null : ofertaTurbinadaSchema.parse(r);
}

/** `enabled` falso: nao busca ainda (a sugerida so carrega quando o card entra em vista). */
export function useSugerida(jogo: string | null, enabled = true) {
  return useQuery({
    queryKey: chaveSugerida(jogo ?? ""),
    queryFn: () => buscarSugerida(jogo!),
    enabled: jogo !== null && enabled,
    refetchInterval: 60_000,
  });
}

/**
 * Pernas da oferta como o BLOCO same-game do bilhete (odd de cada perna = a do book). Turbinada (odd acima do Criar
 * aposta): leva o id e a odd da oferta, honrada no aceite. Sugerida (preco normal): um Criar aposta comum, sem id,
 * que o bilhete cota como qualquer bloco (da a mesma odd).
 */
export function pernasDaTurbinada(oferta: OfertaTurbinada): SelecaoBilhete[] {
  const turbinada = oferta.oddTurbinada > oferta.oddOriginal;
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
    ...(turbinada ? { turbinada: { id: oferta.id, oddBloco: oferta.oddTurbinada, oddBlocoOriginal: oferta.oddOriginal } } : {}),
  }));
}

// GET /api/vitrine/populares (publico): o trilho "Apostas populares" da home. No backend, um retrato periodico das
// selecoes mais apostadas na janela recente (origem "volume", com quantas apostas) completado, quando ha pouco volume,
// pelo favorito do 1x2 dos jogos em destaque (origem "destaque"). Odd e versao sao as do book no momento da resposta.
export const apostaPopularSchema = z.object({
  jogo: z.string(),
  mercado: z.string(),
  selecao: z.string(),
  rotulo: z.string(),
  nomeMercado: z.string(),
  descricaoJogo: z.string(),
  competicao: z.string().nullish(),
  inicio: z.string().nullish(),
  odd: z.number(),
  versao: z.number(),
  /** Bilhetes recentes com a selecao (origem "volume"); null no fallback. */
  apostas: z.number().nullish(),
  origem: z.string(),
});

export type ApostaPopular = z.infer<typeof apostaPopularSchema>;

export const chavePopulares = [...chaveVitrine, "populares"] as const;

export function usePopulares(enabled = true) {
  return useQuery({
    queryKey: chavePopulares,
    queryFn: async () => z.array(apostaPopularSchema).parse(await apiPublica<unknown>("/api/vitrine/populares", api)),
    enabled,
    refetchInterval: 60_000,
  });
}

/** A aposta popular como selecao do bilhete (perna simples, no preco do book que veio com ela). */
export function selecaoDaPopular(p: ApostaPopular): SelecaoBilhete {
  return {
    jogo: p.jogo,
    mercado: p.mercado,
    selecao: p.selecao,
    odd: p.odd,
    versao: p.versao,
    descricaoJogo: p.descricaoJogo,
    nomeMercado: p.nomeMercado,
    rotulo: p.rotulo,
  };
}

/** Linha de contexto do cartao: "12 apostas recentes" (volume) ou "Em destaque" (fallback). */
export function contextoDaPopular(p: ApostaPopular): string {
  if (p.origem === "volume" && p.apostas != null) return p.apostas === 1 ? "1 aposta recente" : `${p.apostas} apostas recentes`;
  return "Em destaque";
}
