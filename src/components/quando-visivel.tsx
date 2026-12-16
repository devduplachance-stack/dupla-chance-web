"use client";

import { useEffect, useState, type ReactNode } from "react";

/** Margem antes da dobra: comeca a carregar um pouco antes de a secao aparecer. */
export const MARGEM_VISIVEL = "300px";

/**
 * Lazy-load: devolve [ref, visivel]. `visivel` vira true quando o elemento entra (ou chega a MARGEM_VISIVEL de entrar)
 * na tela e nao volta a false. Elemento escondido (display: none) nunca intersecta: nao carrega. Sem
 * IntersectionObserver (navegador antigo): visivel logo depois de montar.
 */
export function useVisivel<T extends Element>(margem = MARGEM_VISIVEL): [(el: T | null) => void, boolean] {
  const [el, setEl] = useState<T | null>(null);
  const [visivel, setVisivel] = useState(false);

  useEffect(() => {
    if (visivel || !el) return;
    if (typeof IntersectionObserver === "undefined") {
      const t = setTimeout(() => setVisivel(true));
      return () => clearTimeout(t);
    }
    const obs = new IntersectionObserver(
      (entradas) => {
        if (entradas.some((e) => e.isIntersecting)) {
          setVisivel(true);
          obs.disconnect();
        }
      },
      { rootMargin: margem },
    );
    obs.observe(el);
    return () => obs.disconnect();
  }, [el, margem, visivel]);

  return [setEl, visivel];
}

/**
 * Renderiza `children` so quando o lugar dela entra em vista (secoes abaixo da dobra: nem o componente nem as consultas
 * dele rodam antes). Ate la, um espaco reservado de `altura` px (sem pulo de layout).
 */
export function QuandoVisivel({ children, altura = 240, className }: { children: ReactNode; altura?: number; className?: string }) {
  const [ref, visivel] = useVisivel<HTMLDivElement>();
  return (
    <div ref={ref} className={className} style={visivel ? undefined : { minHeight: altura }}>
      {visivel ? children : null}
    </div>
  );
}
