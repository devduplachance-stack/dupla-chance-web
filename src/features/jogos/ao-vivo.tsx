"use client";

import { useEffect, useState } from "react";
import type { EstadoAoVivo, Jogo } from "./api";

/** Jogo em andamento (status "Live"/"Suspended" do book): os mercados ao vivo seguem abertos depois do inicio. */
export function jogoAoVivo(jogo: Pick<Jogo, "status">): boolean {
  return jogo.status === "Live" || jogo.status === "Suspended";
}

/**
 * Mercados que o detalhe mostra. Pre-jogo: todos. Ao vivo: some o mercado fechado sem versao ao vivo (so pre-jogo:
 * escanteios, cartoes, props, tempos... fora de MercadosAoVivo), que nunca reabre; fica o ao vivo, aberto ou
 * momentaneamente suspenso (esse reabre). Nada escondido: o mesmo jogo (mesma referencia).
 */
export function mercadosVisiveis<J extends Pick<Jogo, "status" | "mercados">>(jogo: J): J {
  if (!jogoAoVivo(jogo)) return jogo;
  const mercados = jogo.mercados.filter((m) => m.aoVivo === true || m.aberto);
  return mercados.length === jogo.mercados.length ? jogo : { ...jogo, mercados };
}

/** Selo "Ao vivo" (vermelho, com ponto pulsando) no lugar do horario do jogo. */
export function SeloAoVivo({ className = "" }: { className?: string }) {
  return (
    <span className={`pill pill-bad ${className}`} data-ao-vivo>
      <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-current" />
      Ao vivo
    </span>
  );
}

/** "1 – 0"; null sem placar (o feed ainda nao mandou). */
export function textoPlacar(a: Pick<EstadoAoVivo, "placarCasa" | "placarFora"> | null | undefined): string | null {
  if (a?.placarCasa == null || a.placarFora == null) return null;
  return `${a.placarCasa} – ${a.placarFora}`;
}

/**
 * Minuto do relogio (futebol): rodando, o minuto em curso ("38'" com 37:10 jogados); parado (intervalo, pausa), os
 * minutos completos e "pausado" ("45' · pausado"). null sem relogio.
 */
export function textoRelogio(segundos: number | null | undefined, rodando: boolean | null | undefined): string | null {
  if (segundos == null || segundos < 0) return null;
  const completos = Math.floor(segundos / 60);
  return rodando === false ? `${completos}' · pausado` : `${completos + 1}'`;
}

/**
 * Segundos jogados agora: o ultimo valor do servidor e, com o relogio rodando, conta para frente sozinho (1 s). Valor
 * novo do servidor (SSE) zera a contagem. Estado derivado no render (como useRealceOdd); o timer so conta.
 */
export function useSegundosAoVivo(
  segundos: number | null | undefined,
  rodando: boolean | null | undefined,
): number | null {
  const [marco, setMarco] = useState({ segundos, rodando });
  const [decorridos, setDecorridos] = useState(0);

  if (marco.segundos !== segundos || marco.rodando !== rodando) {
    setMarco({ segundos, rodando });
    setDecorridos(0);
  }

  useEffect(() => {
    if (!rodando || segundos == null) return;
    const inicio = Date.now();
    const t = setInterval(() => setDecorridos(Math.floor((Date.now() - inicio) / 1000)), 1000);
    return () => clearInterval(t);
  }, [segundos, rodando]);

  if (segundos == null) return null;
  return rodando ? segundos + decorridos : segundos;
}

/**
 * Placar + minuto do jogo ao vivo (lista e cabecalho). Minuto so no futebol (basquete/NFL/tenis tem outro relogio).
 * `destaque`: placar grande (cabecalho do jogo).
 */
export function PlacarAoVivo({
  aoVivo,
  comRelogio,
  destaque = false,
}: {
  aoVivo: EstadoAoVivo | null | undefined;
  comRelogio: boolean;
  destaque?: boolean;
}) {
  const segundos = useSegundosAoVivo(aoVivo?.segundosJogados, aoVivo?.relogioRodando);
  const placar = textoPlacar(aoVivo);
  const relogio = comRelogio ? textoRelogio(segundos, aoVivo?.relogioRodando) : null;
  if (!placar && !relogio) return null;
  return (
    <span className={`flex flex-col items-center leading-tight ${destaque ? "gap-1" : "gap-0.5"}`} data-placar-ao-vivo>
      {placar && (
        <span
          aria-label={`Placar ${placar.replace(" – ", " a ")}`}
          className={`font-heading font-extrabold tabular-nums ${destaque ? "text-2xl" : "text-sm"}`}
        >
          {placar}
        </span>
      )}
      {relogio && (
        <span className={`font-semibold text-bad-text tabular-nums ${destaque ? "text-corpo" : "text-micro"}`}>
          {relogio}
        </span>
      )}
    </span>
  );
}
