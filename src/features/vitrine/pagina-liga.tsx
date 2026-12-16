"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { Bandeira } from "@/components/bandeira";
import { BilheteFlutuante } from "@/features/bilhete/bilhete-flutuante";
import { esporteDoJogo } from "@/features/jogos/agrupamento";
import { useJogos } from "@/features/jogos/api";
import { EscudoLiga } from "@/features/jogos/escudo";
import { ListaJogos } from "@/features/jogos/lista-jogos";
import { useEsportes } from "./api";
import { FaixaEsportes, MenuEsportes, ROTA_ESPORTE } from "./menu-esportes";

/** Jogos por pagina da liga ("Mostrar mais" pede mais esta quantidade). */
export const POR_PAGINA = 30;

/**
 * Consulta de uma pagina da liga: pede UM a mais que o mostrado, para saber se ha "Mostrar mais" sem contar no backend.
 */
export function consultaDaLiga(id: string, mostrados: number) {
  return { liga: id, limite: mostrados + 1 };
}

/**
 * Pagina de uma liga (/liga/[id]): os jogos dela, agrupados e paginados. Busca so os jogos dessa liga
 * (/api/ingestao/precos?liga=), nunca o board inteiro.
 */
export function PaginaLiga({ id }: { id: string }) {
  const [mostrados, setMostrados] = useState(POR_PAGINA);
  const consulta = consultaDaLiga(id, mostrados);
  const { data, isFetching } = useJogos(consulta, { manterAnterior: true });
  const contagens = useEsportes().data ?? null;
  const primeiro = data?.[0];
  const esporte = primeiro ? esporteDoJogo(primeiro) : null;
  const nome = primeiro?.liga ?? (data ? "Liga" : "");
  const temMais = (data?.length ?? 0) > mostrados;

  return (
    <main className="grid w-full flex-1 lg:grid-cols-[68px_minmax(0,1fr)] xl:grid-cols-[230px_minmax(0,1fr)]">
      <MenuEsportes contagens={contagens} atual={esporte} />

      <div className="min-w-0 px-4 pt-[14px] pb-28 lg:px-[18px]">
        <FaixaEsportes contagens={contagens} atual={esporte} />
        <Link
          href={esporte ? ROTA_ESPORTE[esporte] : "/"}
          className="mb-1 inline-flex min-h-10 items-center gap-[7px] text-[13px] font-semibold text-text-dim hover:text-foreground"
        >
          <ArrowLeft aria-hidden size={16} strokeWidth={2} />
          Voltar
        </Link>

        {primeiro && (
          <header className="mb-4 flex items-center gap-3">
            <EscudoLiga nome={primeiro.liga ?? null} logoUrl={primeiro.ligaLogoUrl} esporte={esporte ?? undefined} />
            <div className="min-w-0">
              <h1 className="titulo-secao truncate">{nome}</h1>
              {primeiro.pais && (
                <p className="mt-px flex items-center gap-[5px] text-[12px] text-text-faint">
                  <Bandeira pais={primeiro.pais} />
                  {primeiro.pais}
                </p>
              )}
            </div>
          </header>
        )}

        <ListaJogos consulta={consulta} maximo={mostrados} vazio="Nenhum jogo desta liga no momento." />

        {temMais && (
          <div className="mt-4 flex justify-center">
            <button
              type="button"
              disabled={isFetching}
              onClick={() => setMostrados((n) => n + POR_PAGINA)}
              className="min-h-10 rounded-[10px] border border-border bg-surface-2 px-4 py-2 text-[13px] font-semibold hover:border-text-faint disabled:opacity-60"
            >
              {isFetching ? "Carregando…" : "Mostrar mais"}
            </button>
          </div>
        )}
      </div>

      <BilheteFlutuante />
    </main>
  );
}
