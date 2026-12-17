"use client";

import { useEffect, useState } from "react";

export type DirecaoOdd = "sobe" | "desce";

/** Direcao da mudanca de odd; null se nao da para comparar (sem odd antes ou agora) ou nao mudou. */
export function direcaoOdd(antes: number | null, agora: number | null): DirecaoOdd | null {
  if (antes === null || agora === null || antes === agora) return null;
  return agora > antes ? "sobe" : "desce";
}

/** Duracao do realce (igual a animacao .realce-* do globals.css). */
export const DURACAO_REALCE_MS = 1000;

/**
 * Realce de odd que mudou (tempo real): "sobe" (verde) ou "desce" (vermelho) por ~1s, depois null.
 * `n` muda a cada mudanca, para usar como key e reiniciar a animacao CSS mesmo na mesma direcao.
 * Estado derivado no render (padrao do React para "valor anterior de uma prop"); o timer so limpa.
 */
export function useRealceOdd(odd: number | null): { direcao: DirecaoOdd | null; n: number } {
  const [anterior, setAnterior] = useState(odd);
  const [realce, setRealce] = useState<{ direcao: DirecaoOdd | null; n: number }>({ direcao: null, n: 0 });

  if (odd !== anterior) {
    setAnterior(odd);
    const direcao = direcaoOdd(anterior, odd);
    if (direcao) setRealce((r) => ({ direcao, n: r.n + 1 }));
  }

  useEffect(() => {
    if (!realce.direcao) return;
    const t = setTimeout(() => setRealce((r) => ({ ...r, direcao: null })), DURACAO_REALCE_MS);
    return () => clearTimeout(t);
  }, [realce.direcao, realce.n]);

  return realce;
}

/** Classe do realce do overlay (realce-sobe / realce-desce do globals.css). */
export function classeRealce(direcao: DirecaoOdd | null): string {
  return direcao ? `realce-${direcao}` : "";
}

/** Seta do realce (subiu/desceu), ao lado da odd enquanto o realce dura; "" sem mudanca. */
export function setaRealce(direcao: DirecaoOdd | null): string {
  return direcao === "sobe" ? "▲" : direcao === "desce" ? "▼" : "";
}

/** Cor da seta: verde subindo, vermelho descendo. */
export function classeSeta(direcao: DirecaoOdd | null): string {
  return direcao === "sobe" ? "text-ok-fg" : direcao === "desce" ? "text-bad-fg" : "";
}

/** Classe do realce do numero da odd (realce-texto-sobe / realce-texto-desce). */
export function classeRealceTexto(direcao: DirecaoOdd | null): string {
  return direcao ? `realce-texto-${direcao}` : "";
}
