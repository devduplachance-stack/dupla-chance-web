"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Ticket } from "lucide-react";
import { TAMANHO_ICONE, TRACO_ICONE } from "@/components/icones";
import { formatoOdd } from "@/lib/formatos";
import { turbinadaDoBilhete, useBilhete } from "@/store/bilhete";
import { PainelBilhete } from "./painel-bilhete";

/**
 * Bilhete flutuante (.slip-pill + .slip do redesign), nas telas de apostar (vitrine e detalhe do jogo).
 * - Recolhido: pill fixo no canto inferior direito (desktop) ou barra de largura cheia no rodape
 *   (celular), com contador e odd total; so com selecao. Pulsa quando entra uma selecao nova.
 * - Aberto: painel subindo do canto (desktop) ou bottom sheet de largura cheia (celular). Nao bloqueia
 *   a pagina no desktop (da para seguir clicando em odds); no celular, um fundo escuro fecha ao tocar.
 * Esc fecha. Toda a regra (valor, envio, avisos, "Entrar para apostar") continua no PainelBilhete.
 */
export function BilheteFlutuante() {
  const quantidade = useBilhete((s) => s.selecoes.length);
  // Oferta da casa (turbinada/sugerida): a odd do combo; senao, o produto das selecoes (so o resumo do pill).
  const oddTotal = useBilhete((s) =>
    turbinadaDoBilhete(s.selecoes) !== null ? s.selecoes[0].turbinada!.oddBloco : s.selecoes.reduce((produto, x) => produto * x.odd, 1),
  );
  const [aberto, setAberto] = useState(false);
  const idTitulo = useId();
  const pill = useRef<HTMLButtonElement>(null);
  const painel = useRef<HTMLDivElement>(null);

  // Pulso a cada selecao nova (valor anterior guardado no estado, sem efeito): a chave remonta so o
  // miolo do pill, que reinicia a animacao; o botao (e o foco) ficam.
  const [anterior, setAnterior] = useState(quantidade);
  const [pulso, setPulso] = useState(0);
  if (quantidade !== anterior) {
    setAnterior(quantidade);
    if (quantidade > anterior) setPulso((p) => p + 1);
  }

  function fechar() {
    setAberto(false);
    // Devolve o foco ao pill (se ele ainda existir) depois que ele reaparece.
    requestAnimationFrame(() => pill.current?.focus());
  }

  useEffect(() => {
    if (!aberto) return;
    painel.current?.focus();
    const aoTeclar = (e: KeyboardEvent) => {
      if (e.key === "Escape") fechar();
    };
    window.addEventListener("keydown", aoTeclar);
    return () => window.removeEventListener("keydown", aoTeclar);
  }, [aberto]);

  if (!aberto) {
    if (quantidade === 0) return null;
    return (
      <button
        ref={pill}
        type="button"
        onClick={() => setAberto(true)}
        aria-label={`Abrir bilhete: ${quantidade} ${quantidade === 1 ? "seleção" : "seleções"}, odd total ${formatoOdd.format(oddTotal)}`}
        className={[
          "fixed z-[70] rounded-full",
          // Celular: barra de largura cheia no rodape (acima da barra de gestos); as paginas com bilhete
          // reservam pb-28 para ela nao cobrir o ultimo card. Desktop: pill no canto.
          "inset-x-3 bottom-[calc(12px+env(safe-area-inset-bottom,0px))]",
          "sm:inset-x-auto sm:right-[max(18px,env(safe-area-inset-right,0px))] sm:bottom-[calc(18px+env(safe-area-inset-bottom,0px))]",
        ].join(" ")}
      >
        <span
          key={pulso}
          className={[
            "flex w-full items-center gap-[11px] rounded-full bg-primary py-3.5 pr-5 pl-4 font-bold text-primary-foreground sm:w-auto sm:py-3 sm:pr-4 sm:pl-3.5",
            "shadow-(--sombra-botao) transition-colors hover:bg-orange-deep",
            pulso > 0 ? "motion-safe:animate-[pulsar-bilhete_0.5s_ease]" : "",
          ].join(" ")}
        >
          <Ticket aria-hidden size={TAMANHO_ICONE} strokeWidth={TRACO_ICONE} />
          <span>Bilhete</span>
          <span className="grid h-[22px] min-w-[22px] place-items-center rounded-full bg-white px-1.5 text-xs font-extrabold text-primary tabular-nums">
            {quantidade}
          </span>
          <span className="ml-auto text-[13px] tabular-nums opacity-90 sm:ml-0">{formatoOdd.format(oddTotal)}</span>
        </span>
      </button>
    );
  }

  return (
    <>
      {/* Celular: fundo da bottom sheet; tocar fora fecha. */}
      <div aria-hidden onClick={fechar} className="fixed inset-0 z-[70] bg-black/50 sm:hidden" />
      <div
        ref={painel}
        role="dialog"
        aria-labelledby={idTitulo}
        tabIndex={-1}
        className={[
          "fixed z-[71] flex flex-col overflow-hidden border border-border bg-card shadow-(--sombra-painel) outline-none",
          "motion-safe:animate-[subir-bilhete_0.18s_ease-out]",
          // Celular: bottom sheet de largura cheia, acima da barra de gestos.
          "inset-x-0 bottom-0 max-h-[85dvh] rounded-t-2xl border-b-0 pb-[env(safe-area-inset-bottom,0px)]",
          // Desktop: cartao no canto, no lugar do pill.
          "sm:inset-x-auto sm:right-[max(18px,env(safe-area-inset-right,0px))] sm:bottom-[calc(18px+env(safe-area-inset-bottom,0px))]",
          "sm:max-h-[min(78vh,620px)] sm:w-[min(360px,calc(100vw-32px))] sm:rounded-2xl sm:border-b sm:pb-0",
        ].join(" ")}
      >
        {/* Alca da bottom sheet (so visual). */}
        <span aria-hidden className="mx-auto mt-2 h-1 w-10 shrink-0 rounded-full bg-surface-4 sm:hidden" />
        <PainelBilhete idTitulo={idTitulo} onFechar={fechar} />
      </div>
    </>
  );
}
