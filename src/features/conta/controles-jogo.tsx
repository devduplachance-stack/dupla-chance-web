"use client";

import { useState } from "react";
import Link from "next/link";
import { buttonVariants } from "@/components/ui/button";
import { formatarDataHora, formatoReais } from "@/lib/formatos";
import { useAutoexcluir, useDefinirLimites, useJogoResponsavel } from "./api";
import {
  corpoLimites,
  descreverPendente,
  PERIODOS_AUTOEXCLUSAO,
  PERIODOS_PERDA,
  rotuloPeriodoPerda,
  textoDoLimite,
} from "./jogo-responsavel";

/**
 * Jogo responsavel (autosservico) em Minha conta: limites por aposta e de perda no periodo, e autoexclusao. A casa
 * cobra no aceite (POST /api/apostas recusa com o motivo). Apertar vale na hora; afrouxar fica pendente (a API diz
 * ate quando). Autoexclusao nao tem volta: pede confirmacao.
 */
export function ControlesJogo() {
  const estado = useJogoResponsavel();
  return (
    <section className="cartao" aria-labelledby="titulo-jogo-responsavel">
      <h2 id="titulo-jogo-responsavel" className="titulo-secao px-4 pt-4 pb-1">
        Jogo responsável
      </h2>
      <p className="px-4 pb-3 text-xs text-text-dim">
        Defina limites e pausas para manter a aposta como diversão.{" "}
        <Link href="/jogo-responsavel" className="font-semibold text-foreground underline underline-offset-2">
          Saiba mais
        </Link>
      </p>
      {estado.isPending && <p className="px-4 pb-4 text-sm text-text-dim">Carregando…</p>}
      {estado.isError && <p className="px-4 pb-4 text-sm text-destructive">{estado.error.message}</p>}
      {estado.data && (
        <div className="space-y-4 border-t border-line-soft px-4 py-4">
          {estado.data.autoexcluido && estado.data.autoexcluidoAte && (
            <p role="status" className="aviso aviso-wait">
              <strong>Autoexclusão ativa até {formatarDataHora(estado.data.autoexcluidoAte)}.</strong> Nenhuma aposta é
              aceita até lá.
            </p>
          )}
          <Limites key={chaveDoEstado(estado.data)} estado={estado.data} />
          <Autoexclusao />
        </div>
      )}
    </section>
  );
}

// Remonta o formulario quando a API devolve outro estado (os campos partem do valor salvo).
function chaveDoEstado(e: { limitePorAposta?: number | null; limitePerda?: number | null; periodoPerdaDias: number }) {
  return `${e.limitePorAposta ?? ""}|${e.limitePerda ?? ""}|${e.periodoPerdaDias}`;
}

function Limites({ estado }: { estado: NonNullable<ReturnType<typeof useJogoResponsavel>["data"]> }) {
  const definir = useDefinirLimites();
  const [porAposta, setPorAposta] = useState(textoDoLimite(estado.limitePorAposta));
  const [perda, setPerda] = useState(textoDoLimite(estado.limitePerda));
  const [periodo, setPeriodo] = useState<number>(estado.periodoPerdaDias);
  const corpo = corpoLimites(porAposta, perda, periodo);
  const pendentes = descreverPendente(estado, formatarDataHora);
  const campo =
    "h-10 w-full rounded-md border border-input bg-background px-3 text-sm tabular-nums outline-none focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <form
      className="space-y-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (corpo) definir.mutate(corpo);
      }}
    >
      <h3 className="text-sm font-semibold">Limites</h3>
      <div className="grid gap-3 sm:grid-cols-2">
        <label className="space-y-1 text-xs text-text-dim">
          <span>Valor máximo por aposta (R$)</span>
          <input
            className={campo}
            inputMode="decimal"
            placeholder="Sem limite"
            value={porAposta}
            onChange={(e) => setPorAposta(e.target.value)}
          />
        </label>
        <div className="space-y-1 text-xs text-text-dim">
          <label htmlFor="limite-perda">Perda máxima (R$)</label>
          <div className="flex gap-2">
            <input
              id="limite-perda"
              className={campo}
              inputMode="decimal"
              placeholder="Sem limite"
              value={perda}
              onChange={(e) => setPerda(e.target.value)}
            />
            <select
              aria-label="Período do limite de perda"
              className={`${campo} w-auto`}
              value={periodo}
              onChange={(e) => setPeriodo(Number(e.target.value))}
            >
              {PERIODOS_PERDA.map((p) => (
                <option key={p.dias} value={p.dias}>
                  {p.rotulo}
                </option>
              ))}
            </select>
          </div>
        </div>
      </div>
      {estado.limitePerda != null && (
        <p className="text-xs text-text-dim">
          Perda no período:{" "}
          <strong className="text-foreground tabular-nums">
            {formatoReais.format(Math.max(0, estado.perdaNoPeriodo))}
          </strong>{" "}
          de {formatoReais.format(estado.limitePerda)} {rotuloPeriodoPerda(estado.periodoPerdaDias)} · disponível{" "}
          <strong className="text-foreground tabular-nums">
            {formatoReais.format(estado.disponivelNoPeriodo ?? 0)}
          </strong>
        </p>
      )}
      {pendentes.map((f) => (
        <p key={f} className="aviso">
          {f}
        </p>
      ))}
      {!corpo && (
        <p className="text-xs text-destructive">
          Informe valores maiores que zero, ou deixe vazio para não ter limite.
        </p>
      )}
      {definir.isError && <p className="text-xs text-destructive">{definir.error.message}</p>}
      <div className="flex items-center gap-3">
        <button type="submit" disabled={!corpo || definir.isPending} className={buttonVariants({ size: "sm" })}>
          {definir.isPending ? "Salvando…" : "Salvar limites"}
        </button>
        <p className="text-xs text-text-faint">Reduzir vale na hora; aumentar ou remover só vale após 24 h.</p>
      </div>
    </form>
  );
}

function Autoexclusao() {
  const autoexcluir = useAutoexcluir();
  const [dias, setDias] = useState<number | null>(null);
  const escolhido = PERIODOS_AUTOEXCLUSAO.find((p) => p.dias === dias);

  return (
    <div className="space-y-3 border-t border-line-soft pt-4">
      <h3 className="text-sm font-semibold">Autoexclusão</h3>
      <p className="text-xs text-text-dim">
        Pausa total: durante o período nenhuma aposta é aceita, e a autoexclusão não pode ser cancelada antes do fim.
      </p>
      <div role="radiogroup" aria-label="Período da autoexclusão" className="flex flex-wrap gap-2">
        {PERIODOS_AUTOEXCLUSAO.map((p) => (
          <button
            key={p.dias}
            type="button"
            role="radio"
            aria-checked={dias === p.dias}
            onClick={() => setDias(p.dias)}
            className={buttonVariants({ variant: dias === p.dias ? "default" : "outline", size: "sm" })}
          >
            {p.rotulo}
          </button>
        ))}
      </div>
      {escolhido && (
        <div className="aviso aviso-bad space-y-2 text-xs">
          <p>
            Confirmar autoexclusão por <strong>{escolhido.rotulo}</strong>? Você não poderá apostar até o fim do
            período.
          </p>
          <div className="flex gap-2">
            <button
              type="button"
              disabled={autoexcluir.isPending}
              onClick={() => autoexcluir.mutate({ dias: escolhido.dias }, { onSuccess: () => setDias(null) })}
              className={buttonVariants({ variant: "destructive", size: "sm" })}
            >
              {autoexcluir.isPending ? "Aplicando…" : "Confirmar autoexclusão"}
            </button>
            <button
              type="button"
              onClick={() => setDias(null)}
              className={buttonVariants({ variant: "ghost", size: "sm" })}
            >
              Cancelar
            </button>
          </div>
        </div>
      )}
      {autoexcluir.isError && <p className="text-xs text-destructive">{autoexcluir.error.message}</p>}
    </div>
  );
}
