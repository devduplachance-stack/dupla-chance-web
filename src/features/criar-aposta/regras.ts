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
const LINHA = /^[-+]?\d+(\.[05])?$/;
/** Linha inteira (handicap europeu). */
const LINHA_INTEIRA = /^[-+]?\d+(\.0)?$/;

/** Tipo do mercado sem o prefixo do jogo ("fla-cor:total_gols_2.5" -> "total_gols_2.5"). */
export function tipoDoMercado(jogo: string, mercado: string): string {
  return mercado.startsWith(`${jogo}:`) ? mercado.slice(jogo.length + 1) : mercado;
}

/**
 * Mercados que o modelo de gols da casa precifica JUNTOS (decididos pelo placar final; espelho de
 * ModeloGols.CobertaConjunta): resultado, dupla chance, empate anula, ambas marcam, par/impar, gols exatos, faixa,
 * margem de vitoria, quais times marcam, sem sofrer gol, placar exato. Fora: escanteios, cartoes, jogadores, tempos,
 * 1o/ultimo a marcar.
 */
const TIPOS_DO_MODELO = new Set([
  "1x2",
  "dupla_chance",
  "empate_anula",
  "ambas_marcam",
  "par_impar",
  "gols_exatos",
  "faixa_gols",
  "margem_vitoria",
  "times_marcam",
  "sem_sofrer_casa",
  "sem_sofrer_fora",
  "placar_exato",
]);

/** Prefixos com linha: totais (do jogo e por time) e handicap asiatico (inteira/.5); handicap europeu (inteira). */
const PREFIXOS_COM_LINHA: readonly [string, RegExp][] = [
  ["total_gols_", LINHA],
  ["total_casa_", LINHA],
  ["total_fora_", LINHA],
  ["handicap_", LINHA],
  ["hcp_europeu_", LINHA_INTEIRA],
];

/** Mercados que entram no Criar Aposta (bloco same-game): os que o modelo precifica em conjunto. */
export function mercadoCoberto(jogo: string, mercado: string): boolean {
  const tipo = tipoDoMercado(jogo, mercado);
  if (TIPOS_DO_MODELO.has(tipo)) return true;
  for (const [prefixo, linha] of PREFIXOS_COM_LINHA) {
    if (tipo.startsWith(prefixo)) return linha.test(tipo.slice(prefixo.length));
  }
  return false;
}

/** Selecao que entra no bloco same-game: as dos mercados cobertos (placar exato inclusive o "outro placar"). */
export function selecaoCoberta(jogo: string, mercado: string): boolean {
  return mercadoCoberto(jogo, mercado);
}

/** Dica do botao de odd de um mercado que o modelo nao cobre junto, com o Criar aposta ligado no jogo. */
export const DICA_FORA_DO_BLOCO = "Este mercado não entra no Criar aposta (escanteios, cartões e jogadores): desligue-o para apostar como simples";

/** Com o Criar aposta ligado no jogo, a odd fica bloqueada (com a dica) se o mercado nao entra no bloco. */
export function dicaForaDoBloco(criarAposta: boolean, jogo: string, mercado: string): string | null {
  return criarAposta && !selecaoCoberta(jogo, mercado) ? DICA_FORA_DO_BLOCO : null;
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
