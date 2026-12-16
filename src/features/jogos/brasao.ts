import { urlDaApi } from "@/lib/api/url";
import { monograma } from "./agrupamento";
import { logoLocal } from "./logos-locais";

// Escudo de TIME sem buraco, em camadas (a primeira que carregar vence):
//   1) a logo do feed (logoUrl, servida pela API);
//   2) um pacote LOCAL de logos por liga (public/escudos/..., ver logos-locais.ts), quando houver;
//   3) o brasao GERADO: iniciais do time sobre uma cor deterministica do nome. Nunca fica em branco.

/** Fontes de imagem do escudo, em ordem de preferencia (sem repetidas; vazio = vai direto para o brasao gerado). */
export function fontesEscudoTime(nome: string | null, logoUrl: string | null | undefined, competicao?: string | null): string[] {
  const fontes = [urlDaApi(logoUrl), logoLocal(nome, competicao)].filter((f): f is string => !!f);
  return [...new Set(fontes)];
}

export type BrasaoGerado = { iniciais: string; fundo: string; borda: string };

/** Hash FNV-1a de 32 bits: a mesma cor para o mesmo nome, em qualquer navegador. */
function hash(texto: string): number {
  let h = 0x811c9dc5;
  for (const c of texto) {
    h ^= c.codePointAt(0)!;
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Brasao gerado: iniciais do time (monograma) e uma cor de fundo deterministica pelo nome normalizado (sem acento,
 * minusculas). Saturacao/luz fixas e escuras o bastante para o texto branco ter contraste. Sem nome: "?".
 */
export function brasaoGerado(nome: string | null): BrasaoGerado {
  const chave = (nome ?? "").normalize("NFD").replace(/\p{M}/gu, "").trim().toLowerCase();
  const matiz = hash(chave || "?") % 360;
  return { iniciais: monograma(nome), fundo: `hsl(${matiz} 55% 34%)`, borda: `hsl(${matiz} 55% 26%)` };
}
