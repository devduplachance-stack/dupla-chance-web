import type { ClienteResposta, EventoAuditoriaResposta } from "@/lib/api/tipos";
import { quemFez, type QuemFez } from "@/lib/auth/perfis";
import { formatoReais } from "@/lib/formatos";

// Como a trilha de auditoria aparece na tela, e como os filtros viram a consulta.

/** Acoes validas (AcaoAuditoria no backend), com rotulo e cor. A ordem e a do dropdown. */
export const ACOES = [
  { valor: "CreditoLiberado", rotulo: "Crédito liberado", cor: "bg-emerald-500/15 text-emerald-300" },
  { valor: "BilheteLiquidado", rotulo: "Bilhete liquidado", cor: "bg-sky-500/15 text-sky-300" },
  { valor: "ContaBloqueada", rotulo: "Conta bloqueada", cor: "bg-rose-500/15 text-rose-300" },
  { valor: "ContaDesbloqueada", rotulo: "Conta desbloqueada", cor: "bg-amber-500/15 text-amber-300" },
  { valor: "FechamentoSemana", rotulo: "Fechamento da semana", cor: "bg-violet-500/15 text-violet-300" },
  { valor: "PendenciaQuitada", rotulo: "Pendência quitada", cor: "bg-teal-500/15 text-teal-300" },
  { valor: "DoisFatoresDesativado", rotulo: "2FA desativado", cor: "bg-orange-500/15 text-orange-300" },
] as const;

export type Acao = (typeof ACOES)[number]["valor"];

export function rotuloDaAcao(acao: string): string {
  return ACOES.find((a) => a.valor === acao)?.rotulo ?? acao;
}

export function corDaAcao(acao: string): string {
  return ACOES.find((a) => a.valor === acao)?.cor ?? "bg-muted text-muted-foreground";
}

/** Valor monetario dos detalhes (texto invariante "200.00") em reais; invalido volta como veio. */
function reais(valor: string | null | undefined): string {
  const n = Number(valor);
  return valor != null && valor !== "" && Number.isFinite(n) ? formatoReais.format(n) : (valor ?? "–");
}

/**
 * Detalhes legiveis por tipo de acao:
 * - CreditoLiberado: "R$ 200,00"
 * - BilheteLiquidado: "Ganho, prêmio R$ 92,50" (o bilheteId vai a parte, na tela)
 * - ContaBloqueada: o motivo
 * - ContaDesbloqueada: "—", ou o motivo se o gerente informou um (e opcional)
 * - FechamentoSemana: "Resultado R$ -40,00 · pendência R$ 40,00 · Pendente" (ou "a pagar R$ …"
 *   quando o cliente ficou com saldo a receber, ou nada a acertar)
 * - PendenciaQuitada: "R$ 40,00 quitados · conta estava Pendente"
 * - DoisFatoresDesativado: "Pelo próprio usuário · gerente@x (Gerente)" ou "Reset pelo admin · ..."
 * Acao desconhecida: os pares chave: valor.
 */
export function detalhesLegiveis(evento: Pick<EventoAuditoriaResposta, "acao" | "detalhes">): string {
  const d = evento.detalhes;
  switch (evento.acao) {
    case "CreditoLiberado":
      return reais(d.valor);
    case "BilheteLiquidado":
      return `${d.resultado ?? "–"}, prêmio ${reais(d.premioCreditado)}`;
    case "ContaBloqueada":
      return d.motivo || "–";
    case "ContaDesbloqueada":
      return d.motivo || "—";
    case "DoisFatoresDesativado": {
      const modo = d.modo === "reset pelo admin" ? "Reset pelo admin" : "Pelo próprio usuário";
      const alvo = d.loginAlvo ?? d.usuarioAlvo;
      return [modo, alvo && (d.perfilAlvo ? `${alvo} (${d.perfilAlvo})` : alvo)].filter(Boolean).join(" · ");
    }
    case "PendenciaQuitada":
      return [`${reais(d.valor)} quitados`, d.estadoAnterior && `conta estava ${d.estadoAnterior}`].filter(Boolean).join(" · ");
    case "FechamentoSemana": {
      const acerto = d.pendencia ? `pendência ${reais(d.pendencia)}` : `a pagar ${reais(d.aPagar)}`;
      return [`Resultado ${reais(d.resultado)}`, acerto, d.estadoFinal].filter(Boolean).join(" · ");
    }
    default:
      return Object.entries(d)
        .map(([k, v]) => `${k}: ${v ?? "–"}`)
        .join(" · ");
  }
}

/** Nome do cliente pela lista ja carregada; sem cliente, "–"; fora da lista, o proprio id. */
export function nomeDoCliente(clienteId: string | null | undefined, clientes: readonly ClienteResposta[] | undefined): string {
  if (!clienteId) return "–";
  const alvo = clienteId.toLowerCase();
  return clientes?.find((c) => c.clientId.toLowerCase() === alvo)?.nome ?? clienteId;
}

/**
 * Ator da auditoria: "Sistema" nas acoes automaticas (sem "você" nem id); "Gerente · você" para o
 * proprio usuario; senao "Admin · <e-mail>"; o id so se o evento nao tiver e-mail (registros
 * antigos). Devolve tambem o tipo, para a tela estilizar o id.
 */
export function rotuloDoAtor(
  evento: Pick<EventoAuditoriaResposta, "atorPerfil" | "atorUsuarioId" | "atorEmail" | "atorSistema">,
  eu: string | undefined,
): QuemFez {
  const quem = quemFez(evento.atorUsuarioId, evento.atorEmail, eu, evento.atorSistema) ?? { texto: "–", tipo: "id" as const };
  if (quem.tipo === "sistema") return quem;
  return { ...quem, texto: `${evento.atorPerfil} · ${quem.texto}` };
}

/** Filtros da tela. De/Ate sao datas (AAAA-MM-DD) no calendario de Brasilia. */
export type FiltroAuditoria = {
  acao: Acao | "";
  clienteId: string;
  de: string;
  ate: string;
  limite: number;
};

export const FILTRO_INICIAL: FiltroAuditoria = { acao: "", clienteId: "", de: "", ate: "", limite: 200 };

// Brasilia e UTC-3 sem horario de verao desde 2019 (igual ao backend).
const OFFSET_BRASILIA = "-03:00";

/**
 * Query string de GET /api/auditoria. O periodo cobre os dias inteiros em Brasilia: "de" a partir
 * de 00:00 e "ate" ate 23:59:59.999 do dia escolhido. Filtro vazio nao vai.
 */
export function montarConsultaAuditoria(f: FiltroAuditoria): string {
  const q = new URLSearchParams();
  if (f.acao) q.set("acao", f.acao);
  if (f.clienteId) q.set("clienteId", f.clienteId);
  if (f.de) q.set("de", `${f.de}T00:00:00${OFFSET_BRASILIA}`);
  if (f.ate) q.set("ate", `${f.ate}T23:59:59.999${OFFSET_BRASILIA}`);
  q.set("limite", String(f.limite));
  return q.toString();
}
