import type { JogoResponsavelResposta, LimitesJogoRequest } from "@/lib/api/tipos";
import { formatoReais } from "@/lib/formatos";

/** Periodos aceitos pela API (dias). */
export const PERIODOS_AUTOEXCLUSAO = [
  { dias: 1, rotulo: "24 horas" },
  { dias: 7, rotulo: "7 dias" },
  { dias: 30, rotulo: "30 dias" },
] as const;

export const PERIODOS_PERDA = [
  { dias: 1, rotulo: "por dia" },
  { dias: 7, rotulo: "por semana" },
  { dias: 30, rotulo: "por mês" },
] as const;

export function rotuloPeriodoPerda(dias: number): string {
  return PERIODOS_PERDA.find((p) => p.dias === dias)?.rotulo ?? `a cada ${dias} dias`;
}

/**
 * Valor digitado ("50", "50,5", "1.234,56", "R$ 20") -> numero; vazio = sem limite (null). Invalido ou <= 0 =
 * undefined (o formulario mostra o erro e nao envia).
 */
export function lerValorLimite(texto: string): number | null | undefined {
  const limpo = texto.replace(/R\$\s?/i, "").trim();
  if (limpo === "") return null;
  if (!/^\d{1,3}(\.\d{3})*(,\d{1,2})?$|^\d+(,\d{1,2})?$/.test(limpo)) return undefined;
  const n = Number(limpo.replace(/\./g, "").replace(",", "."));
  return n > 0 ? n : undefined;
}

/** Numero -> texto do campo ("50,00"); null -> vazio. */
export function textoDoLimite(valor: number | null | undefined): string {
  return valor == null ? "" : valor.toFixed(2).replace(".", ",");
}

/** Corpo do PUT /limites a partir dos campos; null se algum valor e invalido. */
export function corpoLimites(porAposta: string, perda: string, periodoPerdaDias: number): LimitesJogoRequest | null {
  const a = lerValorLimite(porAposta);
  const p = lerValorLimite(perda);
  if (a === undefined || p === undefined) return null;
  return { limitePorAposta: a, limitePerda: p, periodoPerdaDias };
}

/** Frases do afrouxamento pendente ("Limite por aposta passa a R$ 300,00 em 17/12, 15:00"). */
export function descreverPendente(
  estado: JogoResponsavelResposta,
  formatarDataHora: (iso: string) => string,
): string[] {
  const p = estado.pendente;
  if (!p) return [];
  const quando = formatarDataHora(p.vigoraEm);
  const frases: string[] = [];
  if (p.removerLimitePorAposta) frases.push(`O limite por aposta será removido em ${quando}.`);
  else if (p.limitePorAposta != null)
    frases.push(`O limite por aposta passa a ${formatoReais.format(p.limitePorAposta)} em ${quando}.`);
  if (p.removerLimitePerda) frases.push(`O limite de perda será removido em ${quando}.`);
  else if (p.limitePerda != null)
    frases.push(
      `O limite de perda passa a ${formatoReais.format(p.limitePerda)} ${rotuloPeriodoPerda(p.periodoPerdaDias ?? estado.periodoPerdaDias)} em ${quando}.`,
    );
  return frases;
}
