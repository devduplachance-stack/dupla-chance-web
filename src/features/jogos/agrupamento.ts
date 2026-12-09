import type { Jogo, Mercado, Selecao } from "./api";

// Apresentacao da lista: grupos por pais + liga e o mercado principal de cada card. Nada aqui muda
// preco ou regra de aposta; so escolhe o que mostrar e em que ordem.

export type GrupoLiga = {
  /** Chave estavel do grupo ("Brasil|Brasileirão Série A"); tambem a chave do favorito de liga. */
  chave: string;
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
 * Agrupa por pais + liga. Ordem estavel: grupos por pais e depois por liga (alfabetica pt-BR), o
 * grupo sem liga por ultimo; dentro do grupo, os jogos na ordem em que vieram (o book ja vem por
 * horario de inicio).
 */
export function agruparPorLiga(jogos: readonly Jogo[]): GrupoLiga[] {
  const grupos = new Map<string, GrupoLiga>();
  for (const j of jogos) {
    const chave = chaveLiga(j);
    let g = grupos.get(chave);
    if (!g) {
      g = { chave, liga: j.liga ?? null, pais: j.pais ?? null, logoUrl: j.ligaLogoUrl ?? null, jogos: [] };
      grupos.set(chave, g);
    }
    g.logoUrl ??= j.ligaLogoUrl ?? null;
    g.jogos.push(j);
  }
  return [...grupos.values()].sort((a, b) => {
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
};

const URL_BADGE_LIGA = /\/api\/escudos\/liga\/([a-z0-9-]+)$/;

/** Slug do badge de liga a partir da logoUrl ("/api/escudos/liga/{slug}"); null se nao for badge de liga. */
export function slugDaLigaPorLogo(logoUrl: string | null | undefined): string | null {
  return (logoUrl && URL_BADGE_LIGA.exec(logoUrl)?.[1]) || null;
}

/**
 * Ligas presentes no book para o carrossel "Ligas populares": distintas pelo slug do badge (ou pela
 * chave do grupo, sem badge), so jogos com liga; ordem: mais jogos primeiro, depois o nome (pt-BR).
 */
export function ligasPopulares(jogos: readonly Jogo[]): LigaPopular[] {
  const porSlug = new Map<string, LigaPopular>();
  for (const j of jogos) {
    if (!j.liga) continue;
    const logoUrl = j.ligaLogoUrl ?? null;
    const slug = slugDaLigaPorLogo(logoUrl) ?? chaveLiga(j);
    const atual = porSlug.get(slug);
    if (atual) {
      atual.quantidade++;
      atual.logoUrl ??= logoUrl;
    } else {
      porSlug.set(slug, { chave: chaveLiga(j), slug, liga: j.liga, logoUrl, quantidade: 1 });
    }
  }
  return [...porSlug.values()].sort((a, b) => b.quantidade - a.quantidade || comparar(a.liga, b.liga));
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

/** Mercado principal do card: o Resultado final (1x2); sem ele, o primeiro mercado do jogo. */
export function mercadoPrincipal(jogo: Jogo): Mercado | null {
  return jogo.mercados.find((m) => m.mercado.endsWith(":1x2")) ?? jogo.mercados[0] ?? null;
}

const ROTULOS_1X2: Record<string, string> = { casa: "Casa", empate: "Empate", fora: "Fora" };

/**
 * Rotulo curto do botao de odd no card denso (o nome dos times ja esta na linha): Casa / Empate /
 * Fora no 1x2. O bilhete continua recebendo o rotulo completo da selecao.
 */
export function rotuloCurto(mercado: Mercado, selecao: Selecao): string {
  if (!mercado.mercado.endsWith(":1x2")) return selecao.rotulo;
  const sufixo = selecao.selecao.slice(selecao.selecao.lastIndexOf(":") + 1);
  return ROTULOS_1X2[sufixo] ?? selecao.rotulo;
}
