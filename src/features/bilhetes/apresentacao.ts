import type { BilheteResposta } from "@/lib/api/tipos";

// Como um bilhete aparece na tela (Minhas apostas e Gerencia). Regras, nao componentes, para testar.

/** Status do bilhete na API (StatusBilhete do Orquestrador). */
export const STATUS_ABERTO = "Aberto";
export const STATUS_GANHO = "Ganho";
export const STATUS_PERDIDO = "Perdido";

const CORES_STATUS: Record<string, string> = {
  [STATUS_ABERTO]: "pill-wait",
  [STATUS_GANHO]: "pill-ok",
  [STATUS_PERDIDO]: "pill-bad",
};

/** Cor do selo (utilitario pill-* do globals.css): ambar Aberto, verde Ganho, vermelho Perdido; desconhecido, neutro. */
export function corDoStatus(status: string): string {
  return CORES_STATUS[status] ?? "pill-neutral";
}

/** "Multipla" da API vira "Múltipla" na tela. */
export function rotuloDoTipo(tipo: string): string {
  return tipo === "Multipla" ? "Múltipla" : tipo;
}

/**
 * Premio a mostrar: potencial se Aberto, creditado se Ganho, nenhum (null, a tela mostra "–") se
 * Perdido. Ganho credita o premio travado no aceite (valor x odd total): a liquidacao de hoje so
 * aceita Ganhou/Perdeu por selecao, sem meio-ganho nem anulacao.
 */
export function premioDoBilhete(b: Pick<BilheteResposta, "status" | "premioPotencial">): {
  rotulo: string;
  valor: number | null;
} {
  switch (b.status) {
    case STATUS_GANHO:
      return { rotulo: "Prêmio creditado", valor: b.premioPotencial };
    case STATUS_PERDIDO:
      return { rotulo: "Prêmio", valor: null };
    default:
      return { rotulo: "Prêmio potencial", valor: b.premioPotencial };
  }
}

/** Do mais recente ao mais antigo (sem alterar a lista recebida). */
export function maisRecentesPrimeiro<T extends Pick<BilheteResposta, "criadoEm">>(bilhetes: readonly T[]): T[] {
  return [...bilhetes].sort((a, b) => Date.parse(b.criadoEm) - Date.parse(a.criadoEm));
}
