import { tipoDoMercado, type Bloco } from "./blocos-mercado";

// Quais blocos de mercado comecam abertos na pagina do jogo. Regras puras, para testar.

/**
 * Mercados populares do topo, na ordem canonica: Resultado Final, Dupla Chance, Empate Anula, Ambas Marcam e Total
 * de Gols (o bloco com seletor de linha, tipo "total_gols_"). Comecam abertos; o resto comeca fechado.
 */
export const TIPOS_TOPO: readonly string[] = ["1x2", "dupla_chance", "empate_anula", "ambas_marcam", "total_gols_"];

/** Sem nenhum mercado do topo (tenis, NBA, NFL): abrem os primeiros N blocos do book. */
export const ABERTOS_SEM_TOPO = 5;

/**
 * Tipo do bloco sem o jogo: "1x2", "placar_exato", e a familia nos blocos com linha ("total_gols_", "handicap_").
 * E a chave da preferencia salva: abrir "Escanteios" num jogo deixa aberto nos outros.
 */
export function tipoDoBloco(jogo: string, bloco: Pick<Bloco, "chave">): string {
  return tipoDoMercado(jogo, bloco.chave);
}

/**
 * Tipos abertos por padrao, calculados sobre TODOS os blocos do jogo (nao so os da categoria ativa: trocar de filtro
 * nao muda o que e topo). Os do topo; se o jogo nao tem nenhum, os primeiros ABERTOS_SEM_TOPO.
 */
export function tiposAbertosPorPadrao(jogo: string, todos: readonly Pick<Bloco, "chave">[]): Set<string> {
  const tipos = todos.map((b) => tipoDoBloco(jogo, b));
  const topo = tipos.filter((t) => TIPOS_TOPO.includes(t));
  return new Set(topo.length > 0 ? topo : tipos.slice(0, ABERTOS_SEM_TOPO));
}

/** Preferencia salva (o usuario abriu/fechou) vence o padrao. */
export function blocoAberto(
  tipo: string,
  padrao: ReadonlySet<string>,
  preferencias: Readonly<Record<string, boolean>>,
): boolean {
  return preferencias[tipo] ?? padrao.has(tipo);
}
