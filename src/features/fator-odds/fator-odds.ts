// Fator de ajuste global das odds (so Admin). Regras puras da tela; a regra que vale e a do backend
// (FatorOdds no BackOffice): aqui so a previa e a validacao antes de enviar.

/** Botoes rapidos: valores absolutos do fator (nao incrementos). */
export const ATALHOS_FATOR = [-15, -10, -5, 5, 10, 15] as const;

/** Faixa de reserva, ate a resposta do GET chegar (a API devolve minimo/maximo e manda neles). */
export const FAIXA_PADRAO = { minimo: -50, maximo: 50 } as const;

const formatoNumero = new Intl.NumberFormat("pt-BR", { maximumFractionDigits: 2 });

/** 10 -> "+10%", -5 -> "−5%", 7.5 -> "+7,5%", 0 -> "0%". Sinal de menos tipografico. */
export function formatarFator(fator: number): string {
  if (fator === 0) return "0%";
  const abs = formatoNumero.format(Math.abs(fator));
  return `${fator > 0 ? "+" : "−"}${abs}%`;
}

/** O que o fator significa, para a tela. */
export function efeitoDoFator(fator: number): string {
  if (fator > 0) return "Odds mais altas: bom para o apostador, margem da casa menor.";
  if (fator < 0) return "Odds mais baixas: margem da casa maior.";
  return "Sem ajuste: as odds saem como vêm da precificação.";
}

/**
 * Previa da odd com o fator, igual ao backend: max(1.01, round(base x (1 + fator/100), 2)), com o
 * arredondamento padrao do .NET (meio para o par). Em centavos inteiros para nao sofrer com ponto
 * flutuante (1.85 x 1.1 = 2.0350000000000001 em JS). Fator 0 ou odd base <= 1: a base intacta.
 */
export function aplicarFator(oddBase: number, fator: number): number {
  if (fator === 0 || oddBase <= 1) return oddBase;
  const centavos = Math.round(oddBase * 100);
  const pontosBase = Math.round(fator * 100); // fator em centesimos de ponto percentual
  const numerador = centavos * (10_000 + pontosBase);
  let q = Math.floor(numerador / 10_000);
  const resto = numerador - q * 10_000;
  if (resto > 5_000 || (resto === 5_000 && q % 2 !== 0)) q += 1;
  return Math.max(101, q) / 100;
}

export type LeituraFator = { ok: true; valor: number } | { ok: false; erro: string };

/** Texto do campo -> fator. Aceita "10", "+10", "-5", "−5", "7,5", "7.5" e "%" no fim. */
export function lerFator(texto: string, faixa: { minimo: number; maximo: number } = FAIXA_PADRAO): LeituraFator {
  const limpo = texto.trim().replace(/%$/, "").trim().replace("−", "-").replace(",", ".");
  if (limpo === "" || !/^[+-]?\d+(\.\d+)?$/.test(limpo)) return { ok: false, erro: "Digite um número, ex.: -5 ou 10." };
  const valor = Number(limpo);
  if (!Number.isFinite(valor)) return { ok: false, erro: "Digite um número, ex.: -5 ou 10." };
  if (Math.round(valor * 100) / 100 !== valor) return { ok: false, erro: "Use no máximo 2 casas decimais." };
  if (valor < faixa.minimo || valor > faixa.maximo)
    return { ok: false, erro: `Fora da faixa permitida (${formatarFator(faixa.minimo)} a ${formatarFator(faixa.maximo)}).` };
  return { ok: true, valor: valor === 0 ? 0 : valor }; // sem "-0"
}
