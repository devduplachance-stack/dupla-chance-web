import type { Jogo } from "./api";

// Faixa de match info do detalhe (.info do redesign). Cada item tem um trecho em destaque (<b>) e o
// resto; item cujo dado veio null nao entra.

export type ItemMatchInfo =
  | { tipo: "data"; destaque: string; resto: string }
  | { tipo: "local"; destaque: string; resto: string | null }
  | { tipo: "arbitro"; destaque: string; resto: string | null }
  | { tipo: "rodada"; destaque: string; resto: null };

const fuso = "America/Sao_Paulo";
const formatoDia = new Intl.DateTimeFormat("pt-BR", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: fuso });
const formatoHora = new Intl.DateTimeFormat("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: fuso });

function texto(v: string | null | undefined): string | null {
  const t = v?.trim();
  return t ? t : null;
}

export function itensMatchInfo(
  jogo: Pick<Jogo, "inicio" | "estadio" | "cidade" | "arbitro" | "arbitroPais" | "rodada">,
): ItemMatchInfo[] {
  const itens: ItemMatchInfo[] = [];

  const inicio = new Date(jogo.inicio);
  if (!Number.isNaN(inicio.getTime()))
    itens.push({ tipo: "data", destaque: formatoDia.format(inicio), resto: formatoHora.format(inicio) });

  // Estadio em destaque e cidade ao lado; so a cidade, ela vira o destaque.
  const estadio = texto(jogo.estadio);
  const cidade = texto(jogo.cidade);
  if (estadio || cidade) itens.push({ tipo: "local", destaque: (estadio ?? cidade)!, resto: estadio ? cidade : null });

  const arbitro = texto(jogo.arbitro);
  if (arbitro) itens.push({ tipo: "arbitro", destaque: arbitro, resto: texto(jogo.arbitroPais) });

  const rodada = texto(jogo.rodada);
  if (rodada) itens.push({ tipo: "rodada", destaque: rodada, resto: null });

  return itens;
}
