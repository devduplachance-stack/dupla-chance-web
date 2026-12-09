"use client";

import { useState } from "react";
import { TrendingDown, TrendingUp } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { formatarDataHora, formatoOdd } from "@/lib/formatos";
import { useAlterarFatorOdds, useFatorOdds } from "./api";
import { ATALHOS_FATOR, FAIXA_PADRAO, aplicarFator, efeitoDoFator, formatarFator, lerFator } from "./fator-odds";

/** Odds de exemplo da previa (as do jogo de vitrine do feed simulado). */
const EXEMPLOS = [1.85, 3.4, 4.5] as const;

function corDoFator(fator: number): string {
  if (fator > 0) return "text-ok-text";
  if (fator < 0) return "text-bad-text";
  return "text-foreground";
}

/**
 * Fator de ajuste global das odds (so Admin): mostra o vigente, deixa escolher um novo (campo ou
 * botoes rapidos, "Voltar ao padrão" = 0%) e pede confirmacao antes de aplicar. A regra e o
 * arredondamento valem no backend; aqui so a previa.
 */
export function PainelFatorOdds() {
  const fator = useFatorOdds();
  const alterar = useAlterarFatorOdds();
  const [texto, setTexto] = useState("");
  const [confirmando, setConfirmando] = useState<number | null>(null);
  const [aplicado, setAplicado] = useState<number | null>(null);

  const faixa = fator.data ? { minimo: fator.data.minimo, maximo: fator.data.maximo } : FAIXA_PADRAO;
  const atual = fator.data?.fatorPercentual ?? 0;
  const leitura = texto.trim() ? lerFator(texto, faixa) : null;

  /** Abre a confirmacao para um valor (do campo, de um atalho ou do "Voltar ao padrão"). */
  function pedir(valor: number) {
    setAplicado(null);
    alterar.reset();
    setTexto(String(valor).replace(".", ","));
    setConfirmando(valor);
  }

  function confirmar(valor: number) {
    alterar.mutate(
      { fatorPercentual: valor },
      {
        onSuccess: (r) => {
          setConfirmando(null);
          setAplicado(r.fatorPercentual);
          setTexto("");
        },
      },
    );
  }

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 px-4 pt-[14px] pb-16">
      <div className="max-w-3xl space-y-[18px]">
        {/* Vigente */}
        <section className="cartao px-[15px] py-[14px]">
          <h2 className="titulo-secao flex items-center gap-2">
            Fator de ajuste das odds
            <span className="pill pill-live font-sans not-italic normal-case">admin</span>
          </h2>
          {fator.isPending ? (
            <p className="mt-3 text-sm text-text-dim">Carregando…</p>
          ) : fator.isError ? (
            <p className="mt-3 text-sm text-destructive">{fator.error.message}</p>
          ) : (
            <>
              <p className="mt-3 text-xs text-text-dim">Fator atual (aplicado a todas as odds oferecidas)</p>
              <p
                className={`mt-1 font-heading text-[34px] leading-none font-extrabold tabular-nums ${corDoFator(atual)}`}
              >
                {formatarFator(atual)}
              </p>
              <p className="mt-2 text-sm text-text-dim">{efeitoDoFator(atual)}</p>
              <p className="mt-1 text-xs text-text-faint">
                {fator.data.atualizadoEm
                  ? `Alterado em ${formatarDataHora(fator.data.atualizadoEm)}${fator.data.atualizadoPor ? ` por ${fator.data.atualizadoPor}` : ""}`
                  : "Nunca alterado: está no padrão (0%)."}
              </p>
            </>
          )}

          {/* O sentido do sinal, sempre visivel. */}
          <div className="mt-4 grid gap-2 sm:grid-cols-2">
            <p className="aviso aviso-ok flex items-start gap-2">
              <TrendingUp aria-hidden size={16} className="mt-px shrink-0" />
              <span>
                <strong>+ aumenta a odd</strong>: bom para o apostador, margem da casa menor.
              </span>
            </p>
            <p className="aviso aviso-bad flex items-start gap-2">
              <TrendingDown aria-hidden size={16} className="mt-px shrink-0" />
              <span>
                <strong>− diminui a odd</strong>: aumenta a margem da casa.
              </span>
            </p>
          </div>
        </section>

        {/* Alterar */}
        <section className="cartao px-[15px] py-[14px]">
          <h2 className="titulo-secao">Alterar</h2>

          <p className="mt-3 text-xs text-text-dim">Atalhos</p>
          <div className="mt-1.5 grid grid-cols-3 gap-2 sm:grid-cols-6">
            {ATALHOS_FATOR.map((v) => (
              <button
                key={v}
                type="button"
                disabled={alterar.isPending || fator.isPending}
                aria-pressed={atual === v}
                onClick={() => pedir(v)}
                className={`${buttonVariants({ variant: "outline" })} tabular-nums ${atual === v ? "border-primary!" : ""} ${v > 0 ? "text-ok-text" : "text-bad-text"}`}
              >
                {formatarFator(v)}
              </button>
            ))}
          </div>

          <form
            className="mt-4"
            onSubmit={(e) => {
              e.preventDefault();
              if (leitura?.ok) pedir(leitura.valor);
            }}
          >
            <label htmlFor="fator-odds" className="rotulo-campo">
              Outro valor (%), de {formatarFator(faixa.minimo)} a {formatarFator(faixa.maximo)}
            </label>
            <div className="flex flex-wrap gap-2">
              <input
                id="fator-odds"
                type="text"
                autoComplete="off"
                placeholder="ex.: -7,5 ou 12"
                value={texto}
                onChange={(e) => {
                  setTexto(e.target.value);
                  setConfirmando(null);
                  setAplicado(null);
                }}
                aria-invalid={leitura?.ok === false}
                aria-describedby="fator-odds-ajuda"
                className="campo w-full min-w-0 tabular-nums sm:w-44"
              />
              <button
                type="submit"
                disabled={!leitura?.ok || leitura.valor === atual || alterar.isPending || fator.isPending}
                className={`${buttonVariants()} flex-1 sm:flex-none`}
              >
                Aplicar
              </button>
              <button
                type="button"
                disabled={atual === 0 || alterar.isPending || fator.isPending}
                onClick={() => pedir(0)}
                className={`${buttonVariants({ variant: "ghost" })} flex-1 sm:flex-none`}
              >
                Voltar ao padrão (0%)
              </button>
            </div>
            <p id="fator-odds-ajuda" className="mt-1.5 min-h-4 text-xs">
              {leitura?.ok === false ? (
                <span className="text-destructive">{leitura.erro}</span>
              ) : leitura?.ok && leitura.valor === atual ? (
                <span className="text-text-faint">Esse já é o fator atual.</span>
              ) : leitura?.ok ? (
                <span className="text-text-dim">
                  Prévia com {formatarFator(leitura.valor)}:{" "}
                  {EXEMPLOS.map(
                    (b) => `${formatoOdd.format(b)} → ${formatoOdd.format(aplicarFator(b, leitura.valor))}`,
                  ).join(" · ")}
                </span>
              ) : null}
            </p>
          </form>

          {confirmando !== null && (
            <div
              role="alertdialog"
              aria-labelledby="fator-odds-confirmar"
              className="aviso aviso-wait mt-3 space-y-2.5"
            >
              <p id="fator-odds-confirmar">
                Mudar o fator de <strong>{formatarFator(atual)}</strong> para{" "}
                <strong>{formatarFator(confirmando)}</strong>? Vale na hora para todas as odds do site e para o aceite
                das apostas; quem estiver com a odd antiga na tela recebe “odd mudou”. {efeitoDoFator(confirmando)}
              </p>
              <p className="text-text-dim tabular-nums">
                Ex.:{" "}
                {EXEMPLOS.map(
                  (b) => `${formatoOdd.format(b)} → ${formatoOdd.format(aplicarFator(b, confirmando))}`,
                ).join(" · ")}
              </p>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  disabled={alterar.isPending}
                  onClick={() => confirmar(confirmando)}
                  className={buttonVariants({ variant: "destaque" })}
                >
                  {alterar.isPending ? "Aplicando…" : `Confirmar ${formatarFator(confirmando)}`}
                </button>
                <button
                  type="button"
                  disabled={alterar.isPending}
                  onClick={() => setConfirmando(null)}
                  className={buttonVariants({ variant: "ghost" })}
                >
                  Cancelar
                </button>
              </div>
            </div>
          )}

          {aplicado !== null && (
            <p role="status" className="aviso aviso-ok mt-3">
              Fator aplicado: {formatarFator(aplicado)}. A mudança ficou registrada na auditoria.
            </p>
          )}
          {alterar.isError && <p className="mt-3 text-xs text-destructive">{alterar.error.message}</p>}
        </section>
      </div>
    </main>
  );
}
