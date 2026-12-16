import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { api } from "@/lib/api/client";
import type { LimitesPublicosResposta } from "@/lib/api/tipos";
import { useTempoReal } from "./estado-tempo-real";

// Resposta de GET /api/ingestao/precos (no OpenAPI: components["schemas"]["PrecosJogoResposta"][]).
// O zod valida em tempo de execucao: se o backend mudar o formato, a tela falha com erro claro.
const selecaoSchema = z.object({
  selecao: z.string(),
  rotulo: z.string(),
  odd: z.number().nullable(),
  estado: z.string().nullable(),
  versao: z.number().nullable(),
});

const mercadoSchema = z.object({
  mercado: z.string(),
  nome: z.string(),
  aberto: z.boolean(),
  selecoes: z.array(selecaoSchema),
});

const jogoSchema = z.object({
  jogo: z.string(),
  mandante: z.string(),
  visitante: z.string(),
  inicio: z.string(),
  status: z.string(),
  mercados: z.array(mercadoSchema),
  // Metadados no formato do API-Football (todos opcionais; null = o feed nao informou).
  liga: z.string().nullish(),
  pais: z.string().nullish(),
  rodada: z.string().nullish(),
  ligaLogoUrl: z.string().nullish(),
  mandanteLogoUrl: z.string().nullish(),
  visitanteLogoUrl: z.string().nullish(),
  estadio: z.string().nullish(),
  cidade: z.string().nullish(),
  arbitro: z.string().nullish(),
  arbitroPais: z.string().nullish(),
  // "futebol" | "basquete" | "futebol-americano" | "tenis" (ausente em API antiga: futebol). Ver esporteDoJogo.
  esporte: z.string().nullish(),
  // sport_key da competicao ("soccer_epl", "tennis_atp_wimbledon"): casa com a whitelist da vitrine.
  competicao: z.string().nullish(),
});

export const priceBookSchema = z.array(jogoSchema);

export type Jogo = z.infer<typeof jogoSchema>;
export type Mercado = z.infer<typeof mercadoSchema>;
export type Selecao = z.infer<typeof selecaoSchema>;

export async function buscarJogos(): Promise<Jogo[]> {
  return priceBookSchema.parse(await api<unknown>("/api/ingestao/precos"));
}

export const chaveJogos = ["ingestao", "precos"] as const;

/** Sem o canal de tempo real (SSE caiu ou ainda nao conectou), busca a lista de novo a cada 30s. */
export const INTERVALO_FALLBACK_MS = 30_000;

export function useJogos() {
  const conectado = useTempoReal((s) => s.conectado);
  return useQuery({
    queryKey: chaveJogos,
    queryFn: buscarJogos,
    // Com o SSE no ar, os deltas atualizam o cache; sem ele, polling como fallback.
    refetchInterval: conectado ? false : INTERVALO_FALLBACK_MS,
  });
}

/** Preco vigente de cada selecao do book, para atualizar o bilhete depois de um "odd mudou". */
export function precosPorSelecao(jogos: Jogo[]): Map<string, { odd: number | null; versao: number | null }> {
  const precos = new Map<string, { odd: number | null; versao: number | null }>();
  for (const j of jogos)
    for (const m of j.mercados)
      for (const s of m.selecoes)
        precos.set(s.selecao, {
          odd: m.aberto && s.estado === "Open" ? s.odd : null,
          versao: s.versao,
        });
  return precos;
}

/**
 * A odd pode ser clicada (entrar/sair do bilhete)? So com mercado aberto, preco aberto e a conta do
 * cliente nao bloqueada (bloqueada, o backend recusa a aposta de qualquer jeito).
 */
export const chaveLimitesCasa = ["risco", "limites"] as const;

/**
 * GET /api/risco/limites (publico): limites da casa vindos de Risco:* no backend (nunca fixos no front). A tela usa a
 * odd maxima por selecao para nao oferecer o que o aceite recusaria. Muda so com deploy/config: cache longo.
 */
export function useLimitesCasa() {
  return useQuery({
    queryKey: chaveLimitesCasa,
    queryFn: () => api<LimitesPublicosResposta>("/api/risco/limites"),
    staleTime: 30 * 60_000,
  });
}

/**
 * Odd acima da maxima por selecao da casa: o aceite recusaria (> cap; no cap exato ainda aceita). Sem o limite
 * carregado, nada e marcado (o aceite continua sendo a palavra final).
 */
export function acimaDoLimite(odd: number | null, oddMaximaPorSelecao: number | null | undefined): boolean {
  return odd !== null && oddMaximaPorSelecao != null && odd > oddMaximaPorSelecao;
}

export function oddClicavel(s: Pick<Selecao, "odd" | "estado">, mercadoAberto: boolean, contaBloqueada: boolean): boolean {
  return !contaBloqueada && mercadoAberto && s.odd !== null && s.estado === "Open";
}
