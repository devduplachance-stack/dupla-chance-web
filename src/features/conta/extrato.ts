import type { LancamentoResposta } from "@/lib/api/tipos";

// Extrato da carteira (GET /api/carteira/{clienteId}/extrato) na tela: rotulo e sinal por tipo.

/** Tipo de lancamento (LedgerType da Carteira) -> rotulo para o cliente. */
const ROTULOS: Record<string, string> = {
  CreditoLiberado: "Crédito liberado",
  Aposta: "Aposta",
  Premio: "Prêmio",
  ApostaDevolvida: "Aposta devolvida", // so void integral: o stake inteiro volta
  Liquidacao: "Liquidação", // retorno parcial abaixo do stake (ex.: meia-derrota), sem ser void
  Estorno: "Estorno",
  AjusteGerente: "Ajuste",
  ZeragemFechamento: "Fechamento semanal",
  Cashout: "Cashout", // aposta encerrada antes do fim pelo valor oferecido
};

/** Rotulo do lancamento; tipo desconhecido aparece como veio. */
export function rotuloLancamento(tipo: string): string {
  return ROTULOS[tipo] ?? tipo;
}

/** Entrada (credito) ou saida (debito) pelo sinal do valor; zero conta como entrada. */
export function sentidoLancamento(l: Pick<LancamentoResposta, "valor">): "entrada" | "saida" {
  return l.valor < 0 ? "saida" : "entrada";
}
