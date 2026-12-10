import { useQuery } from "@tanstack/react-query";
import { z } from "zod";
import { api } from "@/lib/api/client";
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
  // "futebol" | "basquete" | "futebol-americano" (ausente em API antiga: futebol). Ver esporteDoJogo.
  esporte: z.string().nullish(),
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

export type DescricaoSelecao = { rotulo: string; nomeMercado: string; descricaoJogo: string };

/** Nome legivel de cada selecao do book ("Flamengo", "Resultado final", "Flamengo x Corinthians"). */
export function descricoesPorSelecao(jogos: Jogo[]): Map<string, DescricaoSelecao> {
  const descricoes = new Map<string, DescricaoSelecao>();
  for (const j of jogos)
    for (const m of j.mercados)
      for (const s of m.selecoes)
        descricoes.set(s.selecao, {
          rotulo: s.rotulo,
          nomeMercado: m.nome,
          descricaoJogo: `${j.mandante} x ${j.visitante}`,
        });
  return descricoes;
}

/**
 * A odd pode ser clicada (entrar/sair do bilhete)? So com mercado aberto, preco aberto e a conta do
 * cliente nao bloqueada (bloqueada, o backend recusa a aposta de qualquer jeito).
 */
export function oddClicavel(s: Pick<Selecao, "odd" | "estado">, mercadoAberto: boolean, contaBloqueada: boolean): boolean {
  return !contaBloqueada && mercadoAberto && s.odd !== null && s.estado === "Open";
}
