import type { ContaResposta } from "@/lib/api/tipos";
import { formatarDataHora } from "@/lib/formatos";

// Estado da conta (EstadoConta da Carteira) na tela: cor, rotulo, bloqueio e a mensagem do cliente.

export const ESTADO_ATIVA = "Ativa";
export const ESTADO_PENDENTE = "Pendente";
export const ESTADO_BLOQUEADA = "Bloqueada";

/** Motivo de recusa que a aceitacao devolve (422) quando a conta esta bloqueada. */
export const MOTIVO_CONTA_BLOQUEADA = "conta bloqueada";

const CORES: Record<string, string> = {
  [ESTADO_ATIVA]: "bg-emerald-500/15 text-emerald-300",
  [ESTADO_PENDENTE]: "bg-amber-500/15 text-amber-300",
  [ESTADO_BLOQUEADA]: "bg-rose-500/15 text-rose-300",
};

const ROTULOS: Record<string, string> = {
  [ESTADO_ATIVA]: "Ativa",
  [ESTADO_PENDENTE]: "Pendente (pagamento em aberto)",
  [ESTADO_BLOQUEADA]: "Bloqueada",
};

/** Selo: verde Ativa, amarelo Pendente, vermelho Bloqueada; desconhecido, neutro. */
export function corDoEstado(estado: string): string {
  return CORES[estado] ?? "bg-muted text-muted-foreground";
}

export function rotuloDoEstado(estado: string): string {
  return ROTULOS[estado] ?? estado;
}

export function contaBloqueada(conta: Pick<ContaResposta, "estado"> | undefined): boolean {
  return conta?.estado === ESTADO_BLOQUEADA;
}

/**
 * O gerente so quita pendencia de conta Pendente (o Pix caiu dentro do prazo). Ativa nao tem o que
 * quitar; Bloqueada (pendencia vencida) volta pelo desbloqueio manual.
 */
export function podeQuitarPendencia(conta: Pick<ContaResposta, "estado"> | undefined): boolean {
  return conta?.estado === ESTADO_PENDENTE;
}

/**
 * Detalhes do bloqueio a exibir, pelo que a API mandou: para Gerente/Admin vem motivo e quem
 * bloqueou (id e e-mail; o e-mail falta em registros antigos); para o cliente esses campos vem
 * nulos e simplesmente nao aparecem. Sem bloqueio manual registrado (ex.: bloqueio por
 * pendencia vencida), so a data falta.
 */
export function detalhesDoBloqueio(conta: ContaResposta): {
  em: string | null;
  motivo: string | null;
  bloqueadoPor: string | null;
  bloqueadoPorEmail: string | null;
  /** Bloqueio automatico (pendencia vencida), sinalizado pelo backend. So a gestao recebe. */
  bloqueadoPorSistema: boolean;
} | null {
  if (!contaBloqueada(conta)) return null;
  return {
    em: conta.bloqueio?.em ?? null,
    motivo: conta.bloqueio?.motivo ?? null,
    bloqueadoPor: conta.bloqueio?.bloqueadoPor ?? null,
    bloqueadoPorEmail: conta.bloqueio?.bloqueadoPorEmail ?? null,
    bloqueadoPorSistema: conta.bloqueio?.bloqueadoPorSistema ?? false,
  };
}

/** Mensagem do cliente bloqueado. Sem data conhecida, a mesma frase sem o "desde". */
export function mensagemContaBloqueada(desde: string | null | undefined): string {
  return desde
    ? `Sua conta está bloqueada desde ${formatarDataHora(desde)}. Procure seu gerente.`
    : "Sua conta está bloqueada. Procure seu gerente.";
}
