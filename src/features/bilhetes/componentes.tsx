"use client";

import { descricoesPorSelecao, useJogos, type DescricaoSelecao } from "@/features/jogos/api";
import type { BilheteResposta } from "@/lib/api/tipos";
import { formatarDataHora, formatoOdd, formatoReais } from "@/lib/formatos";
import { corDoStatus, premioDoBilhete, rotuloDoTipo } from "./apresentacao";

// Pecas visuais de bilhete usadas em Minhas apostas (cliente) e na Gerencia.

export type Descricoes = ReadonlyMap<string, DescricaoSelecao>;

/** Nomes legiveis das selecoes, lidos do book de jogos (em cache). Sem book: mapa vazio. */
export function useDescricoesSelecoes(): Descricoes {
  const jogos = useJogos();
  return jogos.data ? descricoesPorSelecao(jogos.data) : new Map();
}

export function SeloStatus({ status }: { status: string }) {
  return <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${corDoStatus(status)}`}>{status}</span>;
}

/** Linha de resumo: status, tipo, valor, odd total, premio e datas. */
export function ResumoBilhete({ bilhete }: { bilhete: BilheteResposta }) {
  const premio = premioDoBilhete(bilhete);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
      <SeloStatus status={bilhete.status} />
      <span className="font-medium">{rotuloDoTipo(bilhete.tipo)}</span>
      <span>
        <span className="text-muted-foreground">valor </span>
        <span className="font-mono tabular-nums">{formatoReais.format(bilhete.valor)}</span>
      </span>
      <span>
        <span className="text-muted-foreground">odd </span>
        <span className="font-mono tabular-nums text-amber-300">{formatoOdd.format(bilhete.oddTotal)}</span>
      </span>
      <span>
        <span className="text-muted-foreground">{premio.rotulo.toLowerCase()} </span>
        <span className="font-mono tabular-nums">{premio.valor === null ? "–" : formatoReais.format(premio.valor)}</span>
      </span>
      {bilhete.mesaDeRisco && <span className="text-xs text-amber-300">mesa de risco</span>}
      <span className="ml-auto text-xs tabular-nums text-muted-foreground">
        {formatarDataHora(bilhete.criadoEm)}
        {bilhete.liquidadoEm ? ` · liquidado ${formatarDataHora(bilhete.liquidadoEm)}` : ""}
      </span>
    </div>
  );
}

/** Uma selecao com nome legivel ("Flamengo · Resultado final · Flamengo x Corinthians · 1,85"). */
export function SelecaoLegivel({ id, odd, descricoes }: { id: string; odd: number; descricoes: Descricoes }) {
  const d = descricoes.get(id);
  return (
    <>
      <span className="text-foreground">{d?.rotulo ?? id}</span>
      {d && ` · ${d.nomeMercado} · ${d.descricaoJogo}`}
      {" · "}
      <span className="font-mono tabular-nums">{formatoOdd.format(odd)}</span>
    </>
  );
}

export function ListaSelecoes({ bilhete, descricoes }: { bilhete: BilheteResposta; descricoes: Descricoes }) {
  return (
    <ul className="space-y-0.5 text-xs text-muted-foreground">
      {bilhete.selecoes.map((s) => (
        <li key={s.selecao}>
          <SelecaoLegivel id={s.selecao} odd={s.odd} descricoes={descricoes} />
        </li>
      ))}
    </ul>
  );
}
