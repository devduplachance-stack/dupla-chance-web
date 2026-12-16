import { esporteDoJogo } from "@/features/jogos/agrupamento";
import type { Jogo, Mercado } from "@/features/jogos/api";

/**
 * Criar Aposta (bet builder same-game, futebol, pre-jogo). Regras puras do front; quem valida e precifica
 * e a casa (POST /api/ingestao/criar-aposta/cotar e POST /api/apostas com tipo "CriarAposta"). Aqui so se
 * evita mandar o que a casa recusaria de certeza e se monta a odd que o cliente viu.
 */

/** Maximo de pernas (o padrao da casa, CriarAposta:MaxPernas; acima disso a casa recusa com motivo). */
export const MAX_PERNAS = 8;

export type PernaCriarAposta = {
  selecao: string;
  mercado: string;
  /** Rotulo para a lista de pernas: "Resultado · Flamengo", "Placar exato · 2 x 1". */
  descricao: string;
};

/** Linha inteira ou .5 (as de quarto, .25/.75, nao entram: a casa recusa). */
const LINHA = /^-?\d+(\.[05])?$/;

/** Tipo do mercado sem o prefixo do jogo ("fla-cor:total_gols_2.5" -> "total_gols_2.5"). */
export function tipoDoMercado(jogo: string, mercado: string): string {
  return mercado.startsWith(`${jogo}:`) ? mercado.slice(jogo.length + 1) : mercado;
}

/** Mercados que entram no Criar Aposta: resultado, total de gols, ambas marcam, handicap de gols (e placar exato, sintetico). */
export function mercadoCoberto(jogo: string, mercado: string): boolean {
  const tipo = tipoDoMercado(jogo, mercado);
  if (tipo === "1x2" || tipo === "ambas_marcam") return true;
  for (const prefixo of ["total_gols_", "handicap_"]) {
    if (tipo.startsWith(prefixo)) return LINHA.test(tipo.slice(prefixo.length));
  }
  return false;
}

/**
 * Selecao que entra no bloco same-game: as dos mercados cobertos e as do placar exato com placar ("2-1"; o
 * "outro placar" nao entra: o modelo da casa so cota placar definido).
 */
export function selecaoCoberta(jogo: string, mercado: string, selecao: string): boolean {
  if (mercadoCoberto(jogo, mercado)) return true;
  return tipoDoMercado(jogo, mercado) === "placar_exato" && /:\d+-\d+$/.test(selecao);
}

/** Jogo de futebol que ainda nao comecou: o unico caso em que o modo Criar Aposta aparece (ao vivo fica para depois). */
export function podeCriarAposta(jogo: Pick<Jogo, "esporte" | "status" | "inicio">, agora = Date.now()): boolean {
  return esporteDoJogo(jogo) === "futebol" && jogo.status === "Scheduled" && Date.parse(jogo.inicio) > agora;
}

/** Mercados cobertos e abertos do jogo, na ordem do book. */
export function mercadosCobertos(jogo: Jogo): Mercado[] {
  return jogo.mercados.filter((m) => m.aberto && mercadoCoberto(jogo.jogo, m.mercado));
}

export function mercadoPlacarExato(jogo: string): string {
  return `${jogo}:placar_exato`;
}

/** Selecao sintetica de placar exato (precificada so pelo modelo da casa): "{jogo}:placar_exato:{casa}-{fora}". */
export function idPlacarExato(jogo: string, casa: number, fora: number): string {
  return `${mercadoPlacarExato(jogo)}:${casa}-${fora}`;
}

/**
 * Clica numa perna: a mesma selecao sai; outra do mesmo mercado troca (uma perna por mercado); senao entra,
 * ate o maximo (acima dele, nada muda).
 */
export function alternarPerna(pernas: readonly PernaCriarAposta[], nova: PernaCriarAposta, max = MAX_PERNAS): PernaCriarAposta[] {
  if (pernas.some((p) => p.selecao === nova.selecao)) return pernas.filter((p) => p.selecao !== nova.selecao);
  const i = pernas.findIndex((p) => p.mercado === nova.mercado);
  if (i >= 0) return pernas.map((p, k) => (k === i ? nova : p));
  return pernas.length >= max ? [...pernas] : [...pernas, nova];
}

/**
 * Assinatura dos precos que entram no modelo (1x2 e totais de gols) e das pernas: muda quando o book muda,
 * e a cotacao e refeita (odd combinada "ao vivo" enquanto o cliente monta).
 */
export function assinaturaPrecos(jogo: Jogo, pernas: readonly PernaCriarAposta[]): string {
  const selecionadas = new Set(pernas.map((p) => p.mercado));
  return mercadosCobertos(jogo)
    .filter((m) => selecionadas.has(m.mercado) || /:(1x2|total_gols_[\d.]+)$/.test(m.mercado))
    .flatMap((m) => m.selecoes.map((s) => `${s.selecao}=${s.odd ?? "-"}/${s.estado ?? "-"}`))
    .join("|");
}
