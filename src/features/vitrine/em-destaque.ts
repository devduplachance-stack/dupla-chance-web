import { chaveLiga, mercadoPrincipal } from "@/features/jogos/agrupamento";
import { oddClicavel, type Jogo } from "@/features/jogos/api";

/** Texto do criterio, mostrado ao lado do titulo da secao (honesto: so horario e liga). */
export const CRITERIO_EM_DESTAQUE = "Próximo jogo de cada liga e os que começam mais cedo";

/**
 * Jogos em destaque na vitrine, por regra fixa e verificavel (nada de "mais apostados"): primeiro o
 * proximo jogo de cada liga, depois os proximos a comecar, ate `max`. So jogos agendados com o
 * mercado principal aberto e com odd. Menos de `min` candidatos: nenhum (a secao nao aparece).
 * Saem em ordem de inicio.
 */
export function jogosEmDestaque(jogos: readonly Jogo[], max = 4, min = 2): Jogo[] {
  const candidatos = jogos
    .filter((j) => {
      if (j.status !== "Scheduled") return false;
      const m = mercadoPrincipal(j);
      return m !== null && m.selecoes.some((s) => oddClicavel(s, m.aberto, false));
    })
    .map((j, i) => ({ j, i, t: Date.parse(j.inicio) }))
    .sort((a, b) => a.t - b.t || a.i - b.i)
    .map((x) => x.j);

  if (candidatos.length < min) return [];

  const escolhidos = new Set<Jogo>();
  const ligas = new Set<string>();
  for (const j of candidatos) {
    if (escolhidos.size >= max) break;
    if (ligas.has(chaveLiga(j))) continue;
    ligas.add(chaveLiga(j));
    escolhidos.add(j);
  }
  for (const j of candidatos) {
    if (escolhidos.size >= max) break;
    escolhidos.add(j);
  }
  return candidatos.filter((j) => escolhidos.has(j));
}
