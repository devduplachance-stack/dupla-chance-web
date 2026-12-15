"use client";

import type { BilheteResposta, BilheteSelecaoResposta } from "@/lib/api/tipos";
import { formatarDataHora, formatoOdd, formatoReais } from "@/lib/formatos";
import {
  corDoStatus,
  descricaoDaSelecao,
  desfechoDaSelecao,
  placarFinal,
  premioDoBilhete,
  resultadoDaSelecao,
  rotuloDoPlacar,
  rotuloDoTipo,
} from "./apresentacao";

// Pecas visuais de bilhete usadas em Minhas apostas (cliente) e na Gerencia. Os nomes vem do proprio
// bilhete (congelados no aceite), nunca do book: o jogo encerrado sai do book e o bilhete segue legivel.

export function SeloStatus({ status }: { status: string }) {
  return <span className={`pill ${corDoStatus(status)}`}>{status}</span>;
}

/** Linha de resumo: status, tipo, valor, odd total, premio e datas. */
export function ResumoBilhete({ bilhete }: { bilhete: BilheteResposta }) {
  const premio = premioDoBilhete(bilhete);
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[13px]">
      <SeloStatus status={bilhete.status} />
      <span className="font-semibold">{rotuloDoTipo(bilhete.tipo)}</span>
      <span>
        <span className="text-text-dim">valor </span>
        <span className="font-bold tabular-nums">{formatoReais.format(bilhete.valor)}</span>
      </span>
      <span>
        <span className="text-text-dim">odd </span>
        <span className="font-bold tabular-nums">{formatoOdd.format(bilhete.oddTotal)}</span>
      </span>
      <span>
        <span className="text-text-dim">{premio.rotulo.toLowerCase()} </span>
        <span className="font-bold tabular-nums text-amber-ink">{premio.valor === null ? "–" : formatoReais.format(premio.valor)}</span>
      </span>
      {bilhete.mesaDeRisco && <span className="pill pill-live">mesa de risco</span>}
      <span className="ml-auto text-[11.5px] tabular-nums text-text-faint">
        {formatarDataHora(bilhete.criadoEm)}
        {bilhete.liquidadoEm ? ` · liquidado ${formatarDataHora(bilhete.liquidadoEm)}` : ""}
      </span>
    </div>
  );
}

/** Uma selecao com nome legivel ("Flamengo · Resultado final · Flamengo x Corinthians · 1,85"). */
export function SelecaoLegivel({ selecao }: { selecao: BilheteSelecaoResposta }) {
  const d = descricaoDaSelecao(selecao);
  return (
    <>
      <span className="text-foreground">{d.rotulo}</span>
      {d.nomeMercado && ` · ${d.nomeMercado}`}
      {d.descricaoJogo && (
        <span title={d.competicao ?? undefined}>
          {" · "}
          {d.descricaoJogo}
        </span>
      )}
      {" · "}
      <span className="font-semibold tabular-nums text-foreground">{formatoOdd.format(selecao.odd)}</span>
    </>
  );
}

export function ListaSelecoes({ bilhete }: { bilhete: BilheteResposta }) {
  return (
    <ul className="space-y-0.5 border-l-2 border-line-soft pl-2.5 text-xs text-text-dim">
      {bilhete.selecoes.map((s) => {
        const resultado = resultadoDaSelecao(s.resultado, s.aguardandoManual);
        const placar = placarFinal(s);
        const desfecho = desfechoDaSelecao(s);
        return (
          <li key={s.selecao} className="flex flex-wrap items-center gap-x-1.5 gap-y-0.5">
            <span className="min-w-0">
              <SelecaoLegivel selecao={s} />
            </span>
            {placar && (
              <span className="tabular-nums text-text-faint" data-placar>
                · {rotuloDoPlacar(s)} <span className="font-semibold text-foreground">{placar}</span>
              </span>
            )}
            {resultado && <span className={`pill ${resultado.cor} px-[7px] py-px text-[10.5px]`}>{resultado.rotulo}</span>}
            {desfecho && (
              <span className="text-[11px] text-text-faint italic" data-desfecho>
                {desfecho}
              </span>
            )}
          </li>
        );
      })}
    </ul>
  );
}
