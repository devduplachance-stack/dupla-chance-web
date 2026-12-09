"use client";

import { Star } from "lucide-react";
import { useFavoritos } from "./favoritos";

/** Estrela de favoritar (.star / .fav do redesign): apagada; dourada e preenchida quando ativa. */
export function EstrelaFavorito({
  tipo,
  id,
  rotulo,
  tamanho = 16,
  className = "",
}: {
  tipo: "jogo" | "liga";
  id: string;
  /** Nome do que esta sendo favoritado, para o leitor de tela ("Flamengo x Corinthians"). */
  rotulo: string;
  tamanho?: number;
  className?: string;
}) {
  const { ehJogo, ehLiga, alternarJogo, alternarLiga } = useFavoritos();
  const ativo = tipo === "jogo" ? ehJogo(id) : ehLiga(id);
  const alvo = tipo === "jogo" ? "jogo" : "liga";

  return (
    <button
      type="button"
      aria-pressed={ativo}
      aria-label={ativo ? `Remover ${alvo} ${rotulo} dos favoritos` : `Favoritar ${alvo} ${rotulo}`}
      title={ativo ? "Remover dos favoritos" : "Favoritar"}
      onClick={(e) => {
        // Dentro de um card clicavel: favoritar nao abre o jogo.
        e.preventDefault();
        e.stopPropagation();
        if (tipo === "jogo") alternarJogo(id);
        else alternarLiga(id);
      }}
      className={[
        // after: amplia a area de toque para ~40px sem mudar o desenho (a estrela continua pequena).
        "relative grid shrink-0 place-items-center rounded-md p-1 transition-colors after:absolute after:-inset-[5px] after:content-['']",
        ativo ? "text-gold-ink" : "text-text-faint hover:text-gold-ink",
        className,
      ].join(" ")}
    >
      <Star aria-hidden size={tamanho} strokeWidth={2} fill={ativo ? "currentColor" : "none"} />
    </button>
  );
}
