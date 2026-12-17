import type { CashoutRecusadoResposta, CashoutResposta } from "@/lib/api/tipos";
import { STATUS_ABERTO } from "@/features/bilhetes/apresentacao";
import { formatoReais } from "@/lib/formatos";

// Regras do botao "Encerrar por R$ X" (cashout), sem componentes, para testar.

/** Motivo que o backend devolve quando a cotacao mudou entre o GET e o POST (CashoutService.MotivoValorMudou). */
export const MOTIVO_VALOR_MUDOU = "valor mudou";

/** So bilhete aberto consulta o cashout (liquidado nao tem o que encerrar). */
export function consultaCashout(status: string | null | undefined): boolean {
  return status === STATUS_ABERTO;
}

/** Valor ofertado, ou null quando o botao nao aparece (indisponivel, sem valor, ou valor <= 0). */
export function valorOfertado(cotacao: CashoutResposta | null | undefined): number | null {
  if (!cotacao?.disponivel) return null;
  const v = cotacao.valor;
  return typeof v === "number" && v > 0 ? v : null;
}

export function rotuloBotaoCashout(valor: number): string {
  return `Encerrar por ${formatoReais.format(valor)}`;
}

/**
 * O que fazer com a recusa (422): "valor mudou" com nova cotacao disponivel -> pedir de novo a confirmacao com o
 * valor novo; qualquer outra (aposta ja encerrada, mercado suspenso, selecao perdida) -> mostrar o motivo e fechar.
 */
export type ReacaoRecusa =
  | { tipo: "reconfirmar"; cotacao: CashoutResposta; valor: number; mensagem: string }
  | { tipo: "encerrar"; mensagem: string };

export function reacaoARecusa(recusa: CashoutRecusadoResposta): ReacaoRecusa {
  const valor = valorOfertado(recusa.novaCotacao);
  if (recusa.motivo === MOTIVO_VALOR_MUDOU && recusa.novaCotacao && valor !== null)
    return {
      tipo: "reconfirmar",
      cotacao: recusa.novaCotacao,
      valor,
      mensagem: `O valor mudou: agora ${formatoReais.format(valor)}.`,
    };
  const motivo = recusa.novaCotacao?.motivo ?? recusa.motivo;
  return { tipo: "encerrar", mensagem: `Cashout indisponível: ${motivo}.` };
}
