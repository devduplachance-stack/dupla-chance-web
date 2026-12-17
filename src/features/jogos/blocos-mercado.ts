import type { Jogo, Mercado, Selecao } from "./api";

/**
 * Apresentacao do detalhe do jogo (so tela: nao muda dados nem precos). Agrupa os mercados do book em
 * BLOCOS (um mercado com linha por bloco: "Total de Gols" com seletor 1.5 / 2.5 / 3.5, nao um card por
 * linha) e os filtra pela barra de CATEGORIAS. O tipo do mercado e o id sem o prefixo do jogo.
 */

export type Categoria = "todos" | "populares" | "gols" | "asiaticos" | "escanteios" | "jogadores" | "cartoes" | "tempo";

export const CATEGORIAS: readonly { id: Categoria; rotulo: string }[] = [
  { id: "todos", rotulo: "Todos" },
  { id: "populares", rotulo: "Populares" },
  { id: "gols", rotulo: "Gols" },
  { id: "asiaticos", rotulo: "Asiáticos" },
  { id: "escanteios", rotulo: "Escanteios" },
  { id: "jogadores", rotulo: "Especiais de jogadores" },
  { id: "cartoes", rotulo: "Cartões" },
  { id: "tempo", rotulo: "Tempo" },
];

/** "fla-cor:total_gols_2.5" -> "total_gols_2.5". */
export function tipoDoMercado(jogo: string, mercado: string): string {
  return mercado.startsWith(`${jogo}:`) ? mercado.slice(jogo.length + 1) : mercado;
}

/** Linha numerica no fim do tipo ("total_gols_2.5" -> 2.5, "handicap_-0.75" -> -0.75); senao null. */
export function linhaDoTipo(tipo: string): number | null {
  const m = /_([+-]?\d+(?:\.\d+)?)$/.exec(tipo);
  return m ? Number(m[1]) : null;
}

/** Mercado de tempo (1o/2o tempo, os dois tempos, intervalo/final); a categoria some enquanto vazia. */
const TEMPO = /(^|_)(1t|2t|ht|primeiro_tempo|segundo_tempo|tempos|intervalo)(_|$)/;

/** Mercados de gols derivados do modelo (sem linha). */
const GOLS = new Set([
  "placar_exato", "faixa_gols", "gols_exatos", "par_impar", "sem_sofrer_casa", "sem_sofrer_fora",
  "times_marcam", "margem_vitoria", "primeiro_marcar", "ultimo_marcar",
]);

/** Categorias de um tipo de mercado (alem de "todos", que tem tudo). */
export function categoriasDoTipo(tipo: string): Categoria[] {
  if (TEMPO.test(tipo)) return ["tempo"];
  if (tipo.startsWith("escanteios_")) return ["escanteios"];
  if (tipo.startsWith("cartoes_")) return ["cartoes"];
  if (tipo.startsWith("prop_")) return ["jogadores"];
  if (tipo === "1x2" || tipo === "dupla_chance" || tipo === "empate_anula") return ["populares"];
  if (tipo === "ambas_marcam" || tipo === "placar_exato") return ["populares", "gols"];
  if (tipo === "total_gols_2.5") return ["populares", "gols"];
  if (tipo.startsWith("total_gols_") || GOLS.has(tipo) || /^total_(casa|fora)_/.test(tipo)) return ["gols"];
  if (tipo.startsWith("resultado_total_")) return ["gols"];
  if (tipo.startsWith("handicap_") && !tipo.startsWith("handicap_games_")) return ["asiaticos"];
  if (tipo.startsWith("hcp_europeu_")) return ["asiaticos"];
  return [];
}

export function mercadoNaCategoria(tipo: string, categoria: Categoria): boolean {
  return categoria === "todos" || categoriasDoTipo(tipo).includes(categoria);
}

/** Categorias com ao menos um mercado no jogo (as vazias somem da barra); "todos" sempre. */
export function categoriasDoJogo(jogo: Pick<Jogo, "jogo" | "mercados">): Categoria[] {
  const tipos = jogo.mercados.map((m) => tipoDoMercado(jogo.jogo, m.mercado));
  return CATEGORIAS.map((c) => c.id).filter((c) => c === "todos" || tipos.some((t) => mercadoNaCategoria(t, c)));
}

/** Familias com linha que viram UM bloco com seletor (prefixo do tipo -> titulo). Os mais longos primeiro. */
const FAMILIAS_LINHA: readonly { prefixo: string; titulo: (futebol: boolean, nome: string) => string }[] = [
  // Total do time no 1o tempo antes do total do 1o tempo (o prefixo deste tambem casa com aquele).
  { prefixo: "primeiro_tempo_total_casa_", titulo: (_, nome) => semLinha(nome) },
  { prefixo: "primeiro_tempo_total_fora_", titulo: (_, nome) => semLinha(nome) },
  { prefixo: "primeiro_tempo_total_", titulo: () => "Total de gols do 1º tempo" },
  { prefixo: "segundo_tempo_total_", titulo: () => "Total de gols do 2º tempo" },
  // Total do time: o nome do mercado sem a linha ("Total de gols Arsenal 1.5" -> "Total de gols Arsenal").
  { prefixo: "total_casa_", titulo: (_, nome) => semLinha(nome) },
  { prefixo: "total_fora_", titulo: (_, nome) => semLinha(nome) },
  { prefixo: "hcp_europeu_", titulo: () => "Handicap europeu" },
  { prefixo: "resultado_total_", titulo: () => "Resultado + total de gols" },
  { prefixo: "escanteios_total_", titulo: () => "Total de escanteios" },
  { prefixo: "escanteios_handicap_", titulo: () => "Handicap de escanteios" },
  { prefixo: "cartoes_total_", titulo: () => "Total de cartões (pontos)" },
  { prefixo: "cartoes_handicap_", titulo: () => "Handicap de cartões" },
  { prefixo: "total_gols_", titulo: () => "Total de Gols" },
  { prefixo: "total_pontos_", titulo: () => "Total de pontos" },
  { prefixo: "total_games_", titulo: () => "Total de games" },
  { prefixo: "handicap_games_", titulo: () => "Handicap de games" },
  { prefixo: "handicap_", titulo: (futebol) => (futebol ? "Handicap Asiático" : "Handicap") },
];

/** "Total de gols Arsenal 1.5" -> "Total de gols Arsenal". */
function semLinha(nome: string): string {
  return nome.replace(/\s+[+-]?\d+(\.\d+)?$/, "");
}

export type LinhaBloco = { linha: number; mercado: Mercado };

/** Placar exato em grade: celulas[gols do mandante][gols do visitante] (null = sem a opcao) + "outro placar". */
export type GradePlacar = { celulas: (Selecao | null)[][]; outro: Selecao | null };

export type Bloco =
  | { tipo: "simples"; chave: string; titulo: string; mercado: Mercado }
  | { tipo: "linhas"; chave: string; titulo: string; linhas: LinhaBloco[]; padrao: number }
  | { tipo: "placar"; chave: string; titulo: string; mercado: Mercado; grade: GradePlacar };

/**
 * Grade do placar exato a partir das selecoes "{jogo}:placar_exato:{casa}-{fora}" (e ":outro"): linhas = gols do
 * mandante, colunas = gols do visitante, do 0 ao maior placar que veio. Opcao que nao veio fica null.
 */
export function gradePlacar(mercado: Mercado): GradePlacar {
  const porPlacar = new Map<string, Selecao>();
  let max = -1;
  let outro: Selecao | null = null;
  for (const s of mercado.selecoes) {
    const op = s.selecao.slice(s.selecao.lastIndexOf(":") + 1);
    const m = /^(\d+)-(\d+)$/.exec(op);
    if (m) {
      porPlacar.set(op, s);
      max = Math.max(max, Number(m[1]), Number(m[2]));
    } else if (op === "outro") outro = s;
  }
  const celulas = Array.from({ length: max + 1 }, (_, c) => Array.from({ length: max + 1 }, (_, f) => porPlacar.get(`${c}-${f}`) ?? null));
  return { celulas, outro };
}

/**
 * Blocos dos mercados (ja filtrados pela categoria), na ordem do book: mercados com linha da mesma familia
 * viram um bloco so, com as linhas que vieram do feed em ordem crescente; o resto fica um bloco por mercado.
 */
export function montarBlocos(jogo: Pick<Jogo, "jogo" | "esporte">, mercados: readonly Mercado[]): Bloco[] {
  const futebol = (jogo.esporte ?? "futebol") === "futebol";
  const blocos: Bloco[] = [];
  const porFamilia = new Map<string, Extract<Bloco, { tipo: "linhas" }>>();

  for (const m of mercados) {
    const tipo = tipoDoMercado(jogo.jogo, m.mercado);
    if (tipo === "placar_exato") {
      const grade = gradePlacar(m);
      if (grade.celulas.length > 0) {
        blocos.push({ tipo: "placar", chave: m.mercado, titulo: m.nome, mercado: m, grade });
        continue;
      }
    }
    const familia = FAMILIAS_LINHA.find((f) => tipo.startsWith(f.prefixo));
    const linha = familia ? linhaDoTipo(tipo) : null;
    if (!familia || linha === null) {
      blocos.push({ tipo: "simples", chave: m.mercado, titulo: m.nome, mercado: m });
      continue;
    }
    let bloco = porFamilia.get(familia.prefixo);
    if (!bloco) {
      bloco = { tipo: "linhas", chave: `${jogo.jogo}:${familia.prefixo}`, titulo: familia.titulo(futebol, m.nome), linhas: [], padrao: linha };
      porFamilia.set(familia.prefixo, bloco);
      blocos.push(bloco);
    }
    bloco.linhas.push({ linha, mercado: m });
  }

  for (const b of porFamilia.values()) {
    b.linhas.sort((x, y) => x.linha - y.linha);
    b.padrao = linhaPadrao(b.chave.endsWith(":total_gols_") ? 2.5 : null, b.linhas);
  }
  return blocos;
}

/**
 * Linha selecionada por padrao: a principal (gols: 2.5) se veio do feed; senao a mais equilibrada (as duas
 * odds mais proximas entre si); sem odds, a do meio.
 */
export function linhaPadrao(principal: number | null, linhas: readonly LinhaBloco[]): number {
  if (principal !== null && linhas.some((l) => l.linha === principal)) return principal;
  const desequilibrio = (l: LinhaBloco) => {
    const odds = l.mercado.selecoes.map((s) => s.odd).filter((o): o is number => o !== null);
    return odds.length >= 2 ? Math.max(...odds) - Math.min(...odds) : Number.POSITIVE_INFINITY;
  };
  const melhor = [...linhas].sort((a, b) => desequilibrio(a) - desequilibrio(b))[0];
  if (melhor && Number.isFinite(desequilibrio(melhor))) return melhor.linha;
  return linhas[Math.floor(linhas.length / 2)]?.linha ?? 0;
}

/** "2.5", "-0.75", "+1" para o chip (sinal so no handicap). */
export function rotuloLinha(linha: number, comSinal: boolean): string {
  const t = String(linha);
  return comSinal && linha > 0 ? `+${t}` : t;
}

/**
 * Rotulo da opcao com a linha dentro dela ("Fortaleza -0.75"): os feeds ja mandam assim; se algum mandar so
 * o nome, a linha (do mandante na "casa", invertida na "fora") e acrescentada.
 */
export function rotuloComLinha(selecao: Selecao, linhaMandante: number): string {
  if (/[+-]?\d+(\.\d+)?/.test(selecao.rotulo)) return selecao.rotulo;
  const fora = selecao.selecao.endsWith(":fora");
  return `${selecao.rotulo} ${rotuloLinha(fora ? -linhaMandante : linhaMandante, true)}`;
}
