import type { FiltroBilhetes } from "@/features/bilhetes/api";
import {
  STATUS_ABERTO,
  STATUS_CASHOUT,
  STATUS_DEVOLVIDO,
  STATUS_GANHO,
  STATUS_PERDIDO,
} from "@/features/bilhetes/apresentacao";

// Filtros de Minhas apostas: status e periodo (pela data da aposta). Regras puras, para testar.

export const FILTROS_STATUS = [
  { valor: null, rotulo: "Todas" },
  { valor: STATUS_ABERTO, rotulo: "Abertas" },
  { valor: STATUS_GANHO, rotulo: "Ganhas" },
  { valor: STATUS_PERDIDO, rotulo: "Perdidas" },
  { valor: STATUS_DEVOLVIDO, rotulo: "Devolvidas" },
  { valor: STATUS_CASHOUT, rotulo: "Encerradas" },
] as const;

export type Periodo = "tudo" | "hoje" | "7d" | "30d" | "personalizado";

export const PERIODOS: readonly { valor: Periodo; rotulo: string }[] = [
  { valor: "tudo", rotulo: "Todo o período" },
  { valor: "hoje", rotulo: "Hoje" },
  { valor: "7d", rotulo: "Últimos 7 dias" },
  { valor: "30d", rotulo: "Últimos 30 dias" },
  { valor: "personalizado", rotulo: "Escolher datas" },
];

/** Meia-noite LOCAL do dia de 'data' menos 'diasAtras'. */
function inicioDoDia(data: Date, diasAtras = 0): Date {
  return new Date(data.getFullYear(), data.getMonth(), data.getDate() - diasAtras);
}

/** "2026-12-16" -> meia-noite local desse dia; invalido = null. */
function diaLocal(texto: string | null | undefined): Date | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(texto ?? "");
  if (!m) return null;
  const d = new Date(Number(m[1]), Number(m[2]) - 1, Number(m[3]));
  return Number.isNaN(d.getTime()) ? null : d;
}

/**
 * Intervalo [de, ate) em ISO (UTC) do periodo, pelos dias LOCAIS do cliente: "hoje" = desde a meia-noite; "7d" = hoje
 * e os 6 dias antes; "personalizado" = do inicio do dia 'deDia' ate o FIM do dia 'ateDia' (inclusivo na tela).
 * Datas personalizadas vazias: aquele lado fica aberto. De depois de ate: troca.
 */
export function intervaloDoPeriodo(
  periodo: Periodo,
  agora: Date,
  deDia?: string | null,
  ateDia?: string | null,
): { de: string | null; ate: string | null } {
  switch (periodo) {
    case "hoje":
      return { de: inicioDoDia(agora).toISOString(), ate: null };
    case "7d":
      return { de: inicioDoDia(agora, 6).toISOString(), ate: null };
    case "30d":
      return { de: inicioDoDia(agora, 29).toISOString(), ate: null };
    case "personalizado": {
      let de = diaLocal(deDia);
      let ate = diaLocal(ateDia);
      if (de && ate && de > ate) [de, ate] = [ate, de];
      const fim = ate ? new Date(ate.getFullYear(), ate.getMonth(), ate.getDate() + 1) : null;
      return { de: de?.toISOString() ?? null, ate: fim?.toISOString() ?? null };
    }
    default:
      return { de: null, ate: null };
  }
}

/** Filtro do GET /api/bilhetes a partir do que esta na tela. */
export function filtroDaTela(params: {
  status: string | null;
  periodo: Periodo;
  agora: Date;
  deDia?: string | null;
  ateDia?: string | null;
}): FiltroBilhetes {
  return { status: params.status, ...intervaloDoPeriodo(params.periodo, params.agora, params.deDia, params.ateDia) };
}

export function temFiltro(f: FiltroBilhetes): boolean {
  return Boolean(f.status || f.de || f.ate);
}
