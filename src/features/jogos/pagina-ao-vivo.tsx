"use client";

import { BilheteFlutuante } from "@/features/bilhete/bilhete-flutuante";
import { useEsportes } from "@/features/vitrine/api";
import { FaixaEsportes, MenuEsportes } from "@/features/vitrine/menu-esportes";
import { jogoAoVivo } from "./ao-vivo";
import { ListaJogos } from "./lista-jogos";

/**
 * "Ao vivo" (/ao-vivo): so os jogos em andamento (GET /api/ingestao/precos?aoVivo=true), agrupados por liga, com selo
 * AO VIVO, placar e relogio. Placar/relogio/odds chegam pelo SSE; jogo que comeca entra (evento "catalogo") e jogo
 * que termina sai sozinho. Sem jogo em andamento: o aviso.
 */
export function PaginaAoVivo() {
  const contagens = useEsportes().data ?? null;
  return (
    <main className="grid w-full flex-1 lg:grid-cols-[68px_minmax(0,1fr)] xl:grid-cols-[230px_minmax(0,1fr)]">
      <MenuEsportes contagens={contagens} atual={null} aoVivo />
      <div className="min-w-0 px-4 pt-4 pb-28 lg:px-5">
        <FaixaEsportes contagens={contagens} atual={null} aoVivo />
        <h1 className="titulo-secao mb-1 flex items-center gap-2.5 text-xl">
          <span aria-hidden className="size-2 animate-pulse rounded-full bg-bad-fg" />
          Ao vivo
        </h1>
        <p className="mb-4 text-corpo text-text-dim">
          Placar, relógio e odds em tempo real. Os mercados suspendem a cada lance e reabrem com o preço novo.
        </p>
        <ListaJogos consulta={{ aoVivo: true }} filtro={jogoAoVivo} vazio={<SemJogoAoVivo />} />
      </div>
      <BilheteFlutuante />
    </main>
  );
}

/** Aviso quando nao ha jogo em andamento (so nesse caso). */
export function SemJogoAoVivo() {
  return (
    <p className="flex items-center gap-2.5 rounded-lg border border-dashed border-line-soft px-4 py-6 text-corpo text-text-faint">
      <span aria-hidden className="size-[7px] shrink-0 rounded-full bg-text-faint" />
      <span>
        <span className="font-semibold text-text-dim">Nenhum jogo ao vivo agora.</span> Os jogos aparecem aqui quando
        começam, com placar e odds em tempo real.
      </span>
    </p>
  );
}
