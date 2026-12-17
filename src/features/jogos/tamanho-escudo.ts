/**
 * Tamanho do escudo de TIME por contexto (design/TOKENS.md). Um so lugar para lista, cabecalho do evento e cupom:
 * quadrado (size-N), alinhado ao nome pelo flex do pai (items-center). Com o logo carregado, o EscudoTime tira fundo e
 * borda (transparente) e a imagem ocupa a caixa inteira; sem logo, fica o brasao gerado no mesmo quadro.
 */
export const TAMANHO_ESCUDO = {
  /** Lista de jogos (linha do time): 24px, faixa 20-24. */
  lista: { px: 24, classe: "size-6 rounded-sm text-micro" },
  /** Cabecalho do evento (detalhe do jogo): 44px, faixa 40-48. */
  evento: { px: 44, classe: "size-11 rounded-xl text-destaque" },
  /** Cupom/bilhete: 20px, faixa 16-20. */
  cupom: { px: 20, classe: "size-5 rounded-xs text-micro" },
} as const;

export type ContextoEscudo = keyof typeof TAMANHO_ESCUDO;
