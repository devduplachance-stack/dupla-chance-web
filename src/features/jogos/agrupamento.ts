import type { Jogo, Mercado, Selecao } from "./api";

// Apresentacao da lista: grupos por pais + liga e o mercado principal de cada card. Nada aqui muda
// preco ou regra de aposta; so escolhe o que mostrar e em que ordem.

/** Esportes que o book pode trazer (campo "esporte" de /api/ingestao/precos), na ordem da tela. */
export const ESPORTES = ["futebol", "basquete", "futebol-americano", "tenis"] as const;
export type Esporte = (typeof ESPORTES)[number];

/** Esporte do jogo; ausente ou desconhecido = futebol (o feed simulado e o API-Football so tem futebol). */
export function esporteDoJogo(jogo: Pick<Jogo, "esporte">): Esporte {
  return (ESPORTES as readonly string[]).includes(jogo.esporte ?? "") ? (jogo.esporte as Esporte) : "futebol";
}

/** Quantos jogos de cada esporte ha no book (o menu ativa um esporte quando ele tem jogos). */
export function contarPorEsporte(jogos: readonly Jogo[]): Record<Esporte, number> {
  const r: Record<Esporte, number> = { futebol: 0, basquete: 0, "futebol-americano": 0, tenis: 0 };
  for (const j of jogos) r[esporteDoJogo(j)]++;
  return r;
}

/** Esporte de jogadores, nao de times (tenis): sem escudo de time nem badge de torneio; icone generico no lugar. */
export function semEscudo(esporte: Esporte): boolean {
  return esporte === "tenis";
}

export type GrupoLiga = {
  /** Chave estavel do grupo ("Brasil|Brasileirão Série A"); tambem a chave do favorito de liga. */
  chave: string;
  esporte: Esporte;
  liga: string | null;
  pais: string | null;
  logoUrl: string | null;
  jogos: Jogo[];
};

/** Chave da liga de um jogo. Sem liga nem pais (feed sem metadados), todos caem num grupo so. */
export function chaveLiga(jogo: Pick<Jogo, "liga" | "pais">): string {
  return `${jogo.pais ?? ""}|${jogo.liga ?? ""}`;
}

const comparar = new Intl.Collator("pt-BR", { sensitivity: "base" }).compare;

/**
 * Agrupa por pais + liga. Ordem estavel: por esporte (futebol, basquete, futebol americano, tenis), depois
 * por pais e por liga (alfabetica pt-BR), o grupo sem liga por ultimo; dentro do grupo, os jogos na
 * ordem em que vieram (o book ja vem por horario de inicio).
 */
export function agruparPorLiga(jogos: readonly Jogo[]): GrupoLiga[] {
  const grupos = new Map<string, GrupoLiga>();
  for (const j of jogos) {
    const chave = chaveLiga(j);
    let g = grupos.get(chave);
    if (!g) {
      g = {
        chave,
        esporte: esporteDoJogo(j),
        liga: j.liga ?? null,
        pais: j.pais ?? null,
        logoUrl: j.ligaLogoUrl ?? null,
        jogos: [],
      };
      grupos.set(chave, g);
    }
    g.logoUrl ??= j.ligaLogoUrl ?? null;
    g.jogos.push(j);
  }
  return [...grupos.values()].sort((a, b) => {
    const porEsporte = ESPORTES.indexOf(a.esporte) - ESPORTES.indexOf(b.esporte);
    if (porEsporte !== 0) return porEsporte;
    const semLigaA = a.liga === null && a.pais === null;
    const semLigaB = b.liga === null && b.pais === null;
    if (semLigaA !== semLigaB) return semLigaA ? 1 : -1;
    return comparar(a.pais ?? "", b.pais ?? "") || comparar(a.liga ?? "", b.liga ?? "");
  });
}

export type LigaPopular = {
  /** Chave do grupo na lista (chaveLiga): o alvo da rolagem ([data-grupo-liga]). */
  chave: string;
  /** Slug do badge (/api/escudos/liga/{slug}); sem badge, a propria chave. Identidade da liga no carrossel. */
  slug: string;
  liga: string;
  logoUrl: string | null;
  quantidade: number;
  /** Esporte da liga (tenis: icone generico no lugar do badge). */
  esporte: Esporte;
};

const URL_BADGE_LIGA = /\/api\/escudos\/liga\/([a-z0-9-]+)$/;

/** Slug do badge de liga a partir da logoUrl ("/api/escudos/liga/{slug}"); null se nao for badge de liga. */
export function slugDaLigaPorLogo(logoUrl: string | null | undefined): string | null {
  return (logoUrl && URL_BADGE_LIGA.exec(logoUrl)?.[1]) || null;
}

/**
 * Posicao da competicao (sport_key) na whitelist ordenada da vitrine: igual, ou prefixo quando a entrada termina em
 * "*" ("tennis_atp_wimbledon*"). -1 = fora da whitelist (ou jogo sem competicao).
 */
export function posicaoNaWhitelist(competicao: string | null | undefined, whitelist: readonly string[]): number {
  if (!competicao) return -1;
  const c = competicao.toLowerCase();
  return whitelist.findIndex((e) => {
    const w = e.trim().toLowerCase();
    return w.endsWith("*") ? c.startsWith(w.slice(0, -1)) : c === w;
  });
}

/**
 * Ligas presentes no book para o carrossel "Ligas populares": distintas pelo slug do badge (ou pela
 * chave do grupo, sem badge), so jogos com liga. Com `whitelist` (Vitrine:LigasPrincipais, do backend): so as ligas
 * dela que tem jogo, na ordem dela; as outras seguem so na lista completa. Sem whitelist: mais jogos primeiro, depois
 * o nome (pt-BR).
 */
export function ligasPopulares(jogos: readonly Jogo[], whitelist?: readonly string[]): LigaPopular[] {
  const porSlug = new Map<string, LigaPopular>();
  const posicao = new Map<string, number>();
  for (const j of jogos) {
    if (!j.liga) continue;
    const pos = whitelist ? posicaoNaWhitelist(j.competicao, whitelist) : 0;
    if (pos < 0) continue;
    const logoUrl = j.ligaLogoUrl ?? null;
    const slug = slugDaLigaPorLogo(logoUrl) ?? chaveLiga(j);
    const atual = porSlug.get(slug);
    if (atual) {
      atual.quantidade++;
      atual.logoUrl ??= logoUrl;
    } else {
      porSlug.set(slug, { chave: chaveLiga(j), slug, liga: j.liga, logoUrl, quantidade: 1, esporte: esporteDoJogo(j) });
      posicao.set(slug, pos);
    }
  }
  return [...porSlug.values()].sort(
    (a, b) => posicao.get(a.slug)! - posicao.get(b.slug)! || b.quantidade - a.quantidade || comparar(a.liga, b.liga),
  );
}

const PALAVRAS_MENORES = new Set(["de", "da", "do", "das", "dos", "e", "la", "el", "of", "the"]);

/**
 * Monograma do escudo quando nao ha logo: iniciais das palavras ("Premier League" -> "PL",
 * "Brasileirão Série A" -> "BSA"), ou as 3 primeiras letras de nome de uma palavra so.
 */
export function monograma(liga: string | null): string {
  const palavras = (liga ?? "").split(/\s+/).filter((p) => p && !PALAVRAS_MENORES.has(p.toLowerCase()));
  if (palavras.length === 0) return "?";
  if (palavras.length === 1) return palavras[0].slice(0, 3).toUpperCase();
  return palavras
    .slice(0, 3)
    .map((p) => p[0])
    .join("")
    .toUpperCase();
}

/**
 * Tipos de mercado de resultado: "1x2" (futebol: Casa/Empate/Fora), "vencedor" (basquete, futebol
 * americano: so Casa/Fora, sem empate) e "vencedor_partida" (tenis: jogador 1 / jogador 2).
 */
export const TIPOS_RESULTADO = ["1x2", "vencedor", "vencedor_partida"] as const;

function ehResultado(mercado: Pick<Mercado, "mercado">): boolean {
  return TIPOS_RESULTADO.some((t) => mercado.mercado.endsWith(`:${t}`));
}

/**
 * Mercado principal do card: o de resultado (1x2 ou, sem empate, vencedor); sem ele, o primeiro
 * mercado do jogo. O card desenha tantos botoes quantas selecoes ele tiver (3 ou 2).
 */
export function mercadoPrincipal(jogo: Jogo): Mercado | null {
  return jogo.mercados.find(ehResultado) ?? jogo.mercados[0] ?? null;
}

const ROTULOS_RESULTADO: Record<string, string> = { casa: "Casa", empate: "Empate", fora: "Fora" };
/** Tenis: nao ha mandante/visitante, so jogador 1 e jogador 2 (a ordem da linha "A x B"). */
const ROTULOS_TENIS: Record<string, string> = { casa: "1", fora: "2" };

/**
 * Rotulo curto do botao de odd no card denso (o nome dos times ja esta na linha): Casa / Empate /
 * Fora no 1x2, Casa / Fora no vencedor, 1 / 2 no vencedor do tenis. O bilhete continua recebendo o
 * rotulo completo da selecao.
 */
export function rotuloCurto(mercado: Mercado, selecao: Selecao): string {
  if (!ehResultado(mercado)) return selecao.rotulo;
  const sufixo = selecao.selecao.slice(selecao.selecao.lastIndexOf(":") + 1);
  const rotulos = mercado.mercado.endsWith(":vencedor_partida") ? ROTULOS_TENIS : ROTULOS_RESULTADO;
  return rotulos[sufixo] ?? selecao.rotulo;
}
