"use client";
import { useState } from "react";
import type { LinhaRelatorioPrecificacao } from "@/lib/api/tipos";
import { useRelatorioPrecificacao } from "./api";
import { creditos, nomeGrupoMercado, pct, sinal, textoCoberturaModelo } from "./relatorio";

const PERIODOS = [7, 30, 90] as const;

/**
 * Gerencia > Precificacao: hold teorico (margem embutida no preco aceito) x hold real (GGR / apostado, so simples
 * liquidadas) e CLV (odd aceita x prob. justa de fechamento - 1; positivo = apostador bateu o fechamento), por
 * mercado e por liga.
 */
export function PainelPrecificacao() {
  const [dias, setDias] = useState<number>(30);
  const [visao, setVisao] = useState<"mercado" | "liga">("mercado");
  const { data, isPending, isError, refetch } = useRelatorioPrecificacao(dias);
  const linhas = data ? (visao === "mercado" ? data.porMercado : data.porLiga) : [];

  return (
    <section className="mx-auto w-full max-w-6xl px-4 py-4" aria-label="Relatório de precificação">
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <div role="group" aria-label="Período" className="flex gap-1.5">
          {PERIODOS.map((p) => (
            <button
              key={p}
              type="button"
              aria-pressed={dias === p}
              onClick={() => setDias(p)}
              className={`min-h-9 rounded-full px-3.5 text-[13px] font-semibold ${dias === p ? "bg-primary text-primary-foreground" : "bg-surface-2 text-text-dim"}`}
            >
              {p} dias
            </button>
          ))}
        </div>
        <div role="group" aria-label="Agrupar por" className="ml-auto flex gap-1.5">
          {(["mercado", "liga"] as const).map((v) => (
            <button
              key={v}
              type="button"
              aria-pressed={visao === v}
              onClick={() => setVisao(v)}
              className={`min-h-9 rounded-full px-3.5 text-[13px] font-semibold ${visao === v ? "bg-foreground text-background" : "bg-surface-2 text-text-dim"}`}
            >
              Por {v}
            </button>
          ))}
        </div>
      </div>

      {textoCoberturaModelo(data?.modelo) && (
        <p className="mb-3 text-[13px] text-text-dim" aria-label="Cobertura do modelo de gols">
          {textoCoberturaModelo(data?.modelo)}
          <span className="text-text-faint"> · último ciclo do feed</span>
        </p>
      )}

      {isPending ? (
        <p className="text-sm text-text-dim">Carregando relatório…</p>
      ) : isError ? (
        <div className="aviso aviso-bad">
          Não foi possível carregar o relatório.{" "}
          <button type="button" onClick={() => refetch()} className="font-semibold underline underline-offset-2">
            Tentar de novo
          </button>
        </div>
      ) : (
        <div className="cartao overflow-x-auto">
          <table className="w-full text-[13px] tabular-nums">
            <caption className="sr-only">Hold teórico, hold real e CLV por {visao}</caption>
            <thead className="text-left text-text-dim">
              <tr className="border-b border-line-soft">
                <th scope="col" className="px-3 py-2">{visao === "mercado" ? "Mercado" : "Liga"}</th>
                <th scope="col" className="px-3 py-2 text-right">Seleções</th>
                <th scope="col" className="px-3 py-2 text-right">Hold teórico</th>
                <th scope="col" className="px-3 py-2 text-right">Apostado (simples)</th>
                <th scope="col" className="px-3 py-2 text-right">GGR</th>
                <th scope="col" className="px-3 py-2 text-right">Hold real</th>
                <th scope="col" className="px-3 py-2 text-right">CLV médio</th>
              </tr>
            </thead>
            <tbody>
              {[...linhas, data.total].map((l, i) => (
                <Linha key={`${l.grupo}-${i}`} l={l} total={i === linhas.length} visao={visao} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function Linha({ l, total, visao }: { l: LinhaRelatorioPrecificacao; total: boolean; visao: "mercado" | "liga" }) {
  const s = sinal(l);
  return (
    <tr className={`border-b border-line-soft ${total ? "font-bold" : ""}`}>
      <th scope="row" className="px-3 py-2 text-left font-semibold">
        {total ? "Total" : visao === "mercado" ? nomeGrupoMercado(l.grupo) : l.grupo}
        {s === "alerta" && <span className="pill pill-bad ml-2">atenção</span>}
      </th>
      <td className="px-3 py-2 text-right">{l.selecoes}</td>
      <td className="px-3 py-2 text-right">{pct(l.holdTeorico)}</td>
      <td className="px-3 py-2 text-right">{creditos(l.apostado)}</td>
      <td className="px-3 py-2 text-right">{creditos(l.ggr)}</td>
      <td className="px-3 py-2 text-right">{pct(l.holdReal)}</td>
      <td className="px-3 py-2 text-right">
        {pct(l.clvMedio)} <span className="text-text-faint">({l.comClv})</span>
      </td>
    </tr>
  );
}
