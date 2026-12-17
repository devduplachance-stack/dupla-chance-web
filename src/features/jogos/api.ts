import { keepPreviousData, replaceEqualDeep, useQuery } from "@tanstack/react-query";
import { apiPublica } from "@/lib/api/borda";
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
  // Precificado ao vivo (suspende e reabre). false/ausente = pre-jogo: num jogo ao vivo, fechado para sempre.
  aoVivo: z.boolean().nullish(),
});

/** Placar/relogio do jogo ao vivo (odds-api.io); null/ausente fora do ao vivo. */
const aoVivoSchema = z.object({
  placarCasa: z.number().nullish(),
  placarFora: z.number().nullish(),
  minuto: z.number().nullish(),
  segundosJogados: z.number().nullish(),
  relogioRodando: z.boolean().nullish(),
  suspenso: z.boolean(),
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
  aoVivo: aoVivoSchema.nullish(),
});

export const priceBookSchema = z.array(jogoSchema);

export type Jogo = z.infer<typeof jogoSchema>;
export type Mercado = z.infer<typeof mercadoSchema>;
export type Selecao = z.infer<typeof selecaoSchema>;
export type EstadoAoVivo = z.infer<typeof aoVivoSchema>;

/**
 * Filtros de GET /api/ingestao/precos (todos opcionais; sem nenhum = o book inteiro). A home NAO busca o book inteiro:
 * so o destaque; os jogos completos vem por liga (liga), pelo jogo (jogo) ou paginados (limite/offset).
 */
export type FiltroJogos = {
  esporte?: string;
  /** Id da liga do catalogo (/api/vitrine/ligas): o sport_key, ou "liga:{pais}|{liga}". */
  liga?: string;
  jogo?: readonly string[];
  /** Os jogos em destaque do esporte (regra do backend). */
  destaque?: boolean;
  limite?: number;
  offset?: number;
  /** So os jogos em andamento (pagina "Ao vivo"). */
  aoVivo?: boolean;
};

/** Query string do filtro (ordem fixa: a mesma consulta vira a mesma url e a mesma chave). */
export function queryDosJogos(f?: FiltroJogos): string {
  if (!f) return "";
  const q = new URLSearchParams();
  if (f.esporte) q.set("esporte", f.esporte);
  if (f.liga) q.set("liga", f.liga);
  for (const j of [...(f.jogo ?? [])].sort()) q.append("jogo", j);
  if (f.destaque) q.set("destaque", "true");
  if (f.limite != null) q.set("limite", String(f.limite));
  if (f.offset) q.set("offset", String(f.offset));
  if (f.aoVivo) q.set("aoVivo", "true");
  const s = q.toString();
  return s ? `?${s}` : "";
}

/**
 * GET /api/ingestao/precos. Padrao: pela borda (CDN; a API so deixa guardar pre-jogo, por segundos). `direto`: na API,
 * sempre fresco (o bilhete e o "odd mudou" precisam do preco vigente).
 */
export async function buscarJogos(filtro?: FiltroJogos, { direto = false }: { direto?: boolean } = {}): Promise<Jogo[]> {
  const caminho = `/api/ingestao/precos${queryDosJogos(filtro)}`;
  return priceBookSchema.parse(await (direto ? api<unknown>(caminho) : apiPublica<unknown>(caminho, api)));
}

/**
 * Junta a lista nova (refetch, talvez da borda, alguns segundos velha) com a que esta na tela (talvez ja com deltas do
 * SSE): por selecao, fica o preco de VERSAO maior. Uma copia velha da CDN nunca desfaz uma odd mais nova.
 */
export function manterPrecoMaisNovo(antigo: Jogo[] | undefined, novo: Jogo[]): Jogo[] {
  if (!antigo) return novo;
  const vigente = new Map<string, Selecao>();
  for (const j of antigo) for (const m of j.mercados) for (const s of m.selecoes) vigente.set(s.selecao, s);
  return novo.map((j) => ({
    ...j,
    mercados: j.mercados.map((m) => ({
      ...m,
      selecoes: m.selecoes.map((s) => {
        const atual = vigente.get(s.selecao);
        return atual && atual.versao != null && (s.versao == null || atual.versao > s.versao) ? atual : s;
      }),
    })),
  }));
}

/** Prefixo de TODAS as consultas de jogos: o tempo real e as invalidacoes pegam todas (book inteiro e filtradas). */
export const chaveJogos = ["ingestao", "precos"] as const;

/** Chave de uma consulta: o prefixo + a query string (sem filtro = so o prefixo, o book inteiro). */
export function chaveJogosDe(filtro?: FiltroJogos) {
  const q = queryDosJogos(filtro);
  return q ? ([...chaveJogos, q] as const) : chaveJogos;
}

/** Sem o canal de tempo real (SSE caiu ou ainda nao conectou), busca a lista de novo a cada 30s. */
export const INTERVALO_FALLBACK_MS = 30_000;

/** `manterAnterior`: ao trocar de pagina, segura a lista anterior ate a nova chegar (sem piscar "Carregando"). */
/** `direto`: sem borda (dados frescos da API; o bilhete). */
export function useJogos(filtro?: FiltroJogos, opcoes: { enabled?: boolean; manterAnterior?: boolean; direto?: boolean } = {}) {
  const conectado = useTempoReal((s) => s.conectado);
  return useQuery({
    queryKey: chaveJogosDe(filtro),
    queryFn: () => buscarJogos(filtro, { direto: opcoes.direto }),
    // Refetch (talvez da borda) nao desfaz preco mais novo ja aplicado pelo SSE.
    structuralSharing: (antigo, novo) => replaceEqualDeep(antigo, manterPrecoMaisNovo(antigo as Jogo[] | undefined, novo as Jogo[])),
    enabled: opcoes.enabled ?? true,
    placeholderData: opcoes.manterAnterior ? keepPreviousData : undefined,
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
