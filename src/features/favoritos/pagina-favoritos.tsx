"use client";

import type { ReactNode } from "react";
import Link from "next/link";
import { Star } from "lucide-react";
import { TituloPagina } from "@/components/titulo-pagina";
import { chaveLiga } from "@/features/jogos/agrupamento";
import type { Jogo } from "@/features/jogos/api";
import { ListaJogos } from "@/features/jogos/lista-jogos";
import { useFavoritos } from "./favoritos";

/**
 * Favoritos: os jogos favoritados e os jogos das ligas favoritadas, agrupados por liga como na home
 * (mesmo card, variacao A). Guardados so neste navegador.
 */
export function PaginaFavoritos() {
  const { favoritos, total, carregado } = useFavoritos();
  const filtro = (j: Jogo) => favoritos.jogos.includes(j.jogo) || favoritos.ligas.includes(chaveLiga(j));

  return (
    <main className="mx-auto w-full max-w-[920px] flex-1 px-4 pt-[14px] pb-28">
      <TituloPagina icone={Star} corIcone="text-gold-ink" className="mb-1">
        Favoritos
      </TituloPagina>
      <p className="mb-4 text-[13px] text-text-dim">Jogos e ligas que você marcou com a estrela, guardados só neste navegador.</p>

      {!carregado ? null : total === 0 ? (
        <Vazio titulo="Você ainda não favoritou jogos ou ligas">
          Toque na estrela de um jogo ou no cabeçalho de uma liga para acompanhar tudo por aqui.
        </Vazio>
      ) : (
        <ListaJogos
          filtro={filtro}
          vazio={
            <Vazio titulo="Nenhum jogo dos seus favoritos agora">
              Os jogos que você favoritou saíram da lista, e as ligas favoritas não têm jogos no momento.
            </Vazio>
          }
        />
      )}
    </main>
  );
}

function Vazio({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <div className="cartao flex flex-col items-center px-6 py-12 text-center">
      <span aria-hidden className="mb-4 grid size-14 place-items-center rounded-full border border-border bg-surface-2 text-gold-ink">
        <Star size={24} strokeWidth={2} />
      </span>
      <h2 className="titulo-secao mb-1.5">{titulo}</h2>
      <p className="mb-5 max-w-[42ch] text-[13.5px] text-text-dim">{children}</p>
      <Link
        href="/"
        className="rounded-[11px] bg-primary px-5 py-3 text-sm font-bold text-primary-foreground transition-colors hover:bg-orange-deep"
      >
        Ver jogos
      </Link>
    </div>
  );
}
