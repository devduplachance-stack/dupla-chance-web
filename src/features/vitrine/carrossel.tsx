"use client";

import { useEffect, useState } from "react";

// Banners ILUSTRATIVOS (texto institucional, sem promocao nem odd): marcados como tal na tela.
const SLIDES = [
  {
    titulo: "Viemos pra simplificar seu jogo",
    texto: "Jogos e odds de várias ligas num só lugar, sem complicação.",
    cta: "Ver jogos",
    fundo: "linear-gradient(100deg,var(--orange-deep),var(--primary) 60%,var(--amber))",
  },
  {
    titulo: "Monte sua múltipla",
    texto: "Combine seleções de jogos diferentes no bilhete e veja o retorno possível na hora.",
    cta: "Montar bilhete",
    fundo: "linear-gradient(100deg,var(--orange-burnt),var(--orange-deep) 55%,var(--primary))",
  },
  {
    titulo: "Rodada completa em cada liga",
    texto: "Resultado, dupla chance, ambas marcam e gols em cada partida, do Brasil e de fora.",
    cta: "Ver os jogos",
    fundo: "linear-gradient(100deg,var(--primary),var(--amber) 65%,var(--gold))",
  },
] as const;

// Brilho e listras do .slide::after do prototipo.
const TEXTURA =
  "radial-gradient(circle at 86% 24%,#ffffff26 0,transparent 40%),repeating-linear-gradient(135deg,#ffffff0e 0 2px,transparent 2px 22px)";

const INTERVALO_MS = 5000;

/** Carrossel do topo da vitrine (.carousel/.slide do prototipo). Para sozinho com "reduzir movimento". */
export function Carrossel({ alvo }: { alvo: string }) {
  const [atual, setAtual] = useState(0);

  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const t = setInterval(() => setAtual((i) => (i + 1) % SLIDES.length), INTERVALO_MS);
    return () => clearInterval(t);
  }, []);

  return (
    <section aria-roledescription="carrossel" aria-label="Destaques" className="relative mb-2 overflow-hidden rounded-xl">
      <span className="absolute top-3 right-4 z-10 rounded-full bg-black/35 px-2 py-0.5 text-micro font-semibold text-white/85">
        Ilustrativo
      </span>
      <div
        className="flex transition-transform duration-500 ease-in-out motion-reduce:transition-none"
        style={{ transform: `translateX(-${atual * 100}%)` }}
      >
        {SLIDES.map((s, i) => (
          <div
            key={s.titulo}
            aria-hidden={i !== atual}
            className="relative flex min-h-[150px] min-w-full flex-col justify-center px-7 py-7"
            style={{ background: s.fundo }}
          >
            <span aria-hidden className="pointer-events-none absolute inset-0" style={{ background: TEXTURA }} />
            <h2 className="relative mb-2 max-w-[18ch] font-heading text-3xl leading-[0.92] font-extrabold text-white uppercase italic">
              {s.titulo}
            </h2>
            <p className="relative mb-4 max-w-[44ch] font-medium text-white opacity-90">{s.texto}</p>
            <a
              href={`#${alvo}`}
              tabIndex={i === atual ? 0 : -1}
              className="relative self-start rounded-full bg-white px-5 py-2.5 text-sm font-bold text-ink-on-white hover:bg-white/90"
            >
              {s.cta}
            </a>
          </div>
        ))}
      </div>
      <div className="absolute right-4 bottom-3 flex gap-1.5">
        {SLIDES.map((s, i) => (
          <button
            key={s.titulo}
            type="button"
            aria-label={`Banner ${i + 1}`}
            aria-current={i === atual}
            onClick={() => setAtual(i)}
            // after: alvo de toque de ~32px em volta do ponto (o desenho continua de 7px).
            className={`relative h-[7px] rounded-full transition-all after:absolute after:-inset-x-1.5 after:-inset-y-3 after:content-[''] ${i === atual ? "w-[18px] bg-white" : "w-[7px] bg-white/40"}`}
          />
        ))}
      </div>
    </section>
  );
}
