export const formatoOdd = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

export const formatoReais = new Intl.NumberFormat("pt-BR", { style: "currency", currency: "BRL" });

/**
 * CPF com mascara 000.000.000-00. A API devolve so os 11 digitos; aceita tambem ja mascarado.
 * Qualquer coisa que nao tenha 11 digitos volta como veio (nao inventa CPF).
 */
export function mascararCpf(cpf: string): string {
  const digitos = cpf.replace(/\D/g, "");
  if (digitos.length !== 11) return cpf;
  return `${digitos.slice(0, 3)}.${digitos.slice(3, 6)}.${digitos.slice(6, 9)}-${digitos.slice(9)}`;
}

// Horario de Brasilia (o mesmo do backend para fechamento e maioridade), independente do navegador.
const formatoDataHora = new Intl.DateTimeFormat("pt-BR", {
  timeZone: "America/Sao_Paulo",
  day: "2-digit",
  month: "2-digit",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
});

/** Instante ISO 8601 da API -> "24/11/2026 10:35" (Brasilia). Data invalida: "–". */
export function formatarDataHora(iso: string): string {
  const data = new Date(iso);
  return Number.isNaN(data.getTime()) ? "–" : formatoDataHora.format(data).replace(", ", " ");
}

/**
 * Data sem hora da API ("1990-05-10", DateOnly no backend) -> "10/05/1990". Nao passa por Date:
 * "1990-05-10" viraria meia-noite UTC e, em Brasilia, o dia anterior.
 */
export function formatarData(data: string): string {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(data);
  return m ? `${m[3]}/${m[2]}/${m[1]}` : "–";
}
