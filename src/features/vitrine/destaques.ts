import { TIPOS_RESULTADO } from "@/features/jogos/agrupamento";
import { oddClicavel, type Jogo, type Mercado, type Selecao } from "@/features/jogos/api";
import type { SelecaoBilhete } from "@/store/bilhete";

// Destaques da vitrine DERIVADOS do book real: nao ha promocao, odd turbinada nem "de -> por".
// Tudo aqui e uma selecao comum, no preco vigente; ao apostar, vale a regra normal do backend.

/** Monta a selecao do bilhete a partir do book (o mesmo formato que a lista de jogos usa). */
export function paraBilhete(jogo: Jogo, mercado: Mercado, s: Selecao): SelecaoBilhete {
  return {
    jogo: jogo.jogo,
    mercado: mercado.mercado,
    selecao: s.selecao,
    odd: s.odd!,
    versao: s.versao ?? 0,
    descricaoJogo: `${jogo.mandante} x ${jogo.visitante}`,
    nomeMercado: mercado.nome,
    rotulo: s.rotulo,
  };
}

/** Tipo do mercado no id do book ("fla-cor:1x2" -> "1x2"). */
function tipoMercado(m: Mercado): string {
  return m.mercado.slice(m.mercado.indexOf(":") + 1);
}

/** Codigo da selecao no id do book ("fla-cor:1x2:casa" -> "casa"). */
function codigoSelecao(s: Selecao): string {
  return s.selecao.slice(s.selecao.lastIndexOf(":") + 1);
}

type Candidata = { jogo: Jogo; mercado: Mercado; selecao: Selecao; odd: number };

/** Selecoes clicaveis de um tipo de mercado (ou de um entre varios), uma por jogo, escolhida por `escolher`. */
function umaPorJogo(
  jogos: readonly Jogo[],
  tipo: string | readonly string[],
  escolher: (abertas: Selecao[]) => Selecao | undefined,
): Candidata[] {
  const tipos: readonly string[] = typeof tipo === "string" ? [tipo] : tipo;
  const r: Candidata[] = [];
  for (const jogo of jogos) {
    const mercado = jogo.mercados.find((m) => tipos.includes(tipoMercado(m)));
    if (!mercado) continue;
    const abertas = mercado.selecoes.filter((s) => oddClicavel(s, mercado.aberto, false));
    const s = escolher(abertas);
    if (s && s.odd !== null) r.push({ jogo, mercado, selecao: s, odd: s.odd });
  }
  return r;
}

export type Destaque = { jogo: Jogo; mercado: Mercado; selecao: Selecao };

/** "Maiores odds": a maior odd do resultado (1x2 ou vencedor) de cada jogo, as `n` maiores. */
export function maioresOdds(jogos: readonly Jogo[], n = 4): Destaque[] {
  const porJogo = umaPorJogo(jogos, TIPOS_RESULTADO, (abertas) =>
    abertas.reduce<Selecao | undefined>((maior, s) => (!maior || s.odd! > maior.odd! ? s : maior), undefined),
  );
  return porJogo
    .sort((a, b) => b.odd - a.odd)
    .slice(0, n)
    .map(({ jogo, mercado, selecao }) => ({ jogo, mercado, selecao }));
}

export type MultiplaSugerida = {
  titulo: string;
  criterio: string;
  pernas: SelecaoBilhete[];
  /** Produto das odds: so exibicao, como a odd total do bilhete. */
  oddTotal: number;
};

const PERNAS = 3;

function sugestao(titulo: string, criterio: string, candidatas: Candidata[]): MultiplaSugerida | null {
  const pernas = candidatas
    .sort((a, b) => a.odd - b.odd)
    .slice(0, PERNAS)
    .map((c) => paraBilhete(c.jogo, c.mercado, c.selecao));
  if (pernas.length < 2) return null;
  return { titulo, criterio, pernas, oddTotal: pernas.reduce((p, s) => p * s.odd, 1) };
}

/**
 * Multiplas montadas por regra fixa sobre o book (nao e "mais apostados": nao temos esse dado):
 * cada uma pega as 3 menores odds de um mercado, uma por jogo.
 */
export function multiplasSugeridas(jogos: readonly Jogo[]): MultiplaSugerida[] {
  const codigo = (c: string) => (abertas: Selecao[]) => abertas.find((s) => codigoSelecao(s) === c);
  const menor = (abertas: Selecao[]) =>
    abertas.reduce<Selecao | undefined>((m, s) => (!m || s.odd! < m.odd! ? s : m), undefined);

  return [
    sugestao("Favoritos", "Menor odd do resultado", umaPorJogo(jogos, TIPOS_RESULTADO, menor)),
    sugestao("Ambas marcam", "Sim, nas menores odds", umaPorJogo(jogos, "ambas_marcam", codigo("sim"))),
    sugestao("Gols no jogo", "Mais de 1.5, nas menores odds", umaPorJogo(jogos, "total_gols_1.5", codigo("mais"))),
  ].filter((m): m is MultiplaSugerida => m !== null);
}
