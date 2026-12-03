// Secoes da vitrine por dia: "Hoje" (no horario de Brasilia) e "Proximos jogos".

const FUSO = "America/Sao_Paulo";

const formatoChave = new Intl.DateTimeFormat("en-CA", {
  timeZone: FUSO,
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
});

/** "2026-12-04": o dia (em Brasilia) de um instante ISO ou Date. */
export function chaveDia(instante: string | Date): string {
  return formatoChave.format(typeof instante === "string" ? new Date(instante) : instante);
}

/** Separa os jogos de hoje (Brasilia) dos demais, mantendo a ordem do book. */
export function separarHoje<T extends { inicio: string }>(jogos: readonly T[], agora: Date): { hoje: T[]; proximos: T[] } {
  const chaveHoje = chaveDia(agora);
  const hoje: T[] = [];
  const proximos: T[] = [];
  for (const j of jogos) (chaveDia(j.inicio) === chaveHoje ? hoje : proximos).push(j);
  return { hoje, proximos };
}
