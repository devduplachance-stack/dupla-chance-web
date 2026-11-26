"use client";

import { useConta } from "@/features/conta/api";
import { contaBloqueada } from "@/features/conta/estado";
import { ApiError } from "@/lib/api/client";
import { formatoOdd } from "@/lib/formatos";
import { useAuth } from "@/store/auth";
import { useBilhete } from "@/store/bilhete";
import { oddClicavel, useJogos, type Jogo, type Mercado } from "./api";

const formatoData = new Intl.DateTimeFormat("pt-BR", {
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});

export function ListaJogos() {
  const { data, isPending, isError, error, refetch } = useJogos();
  // Conta bloqueada (so cliente tem conta): as odds ficam desabilitadas, alem do aviso no painel.
  const clienteId = useAuth((s) => s.usuario?.clientId ?? null);
  const bloqueada = contaBloqueada(useConta(clienteId).data);

  if (isPending) {
    return <p className="text-sm text-muted-foreground">Carregando jogos…</p>;
  }

  if (isError) {
    const detalhe = error instanceof ApiError ? `${error.status}: ${error.message}` : error.message;
    return (
      <div className="rounded-lg border border-destructive/40 bg-destructive/10 p-4 text-sm">
        <p className="font-medium">Não foi possível carregar os jogos.</p>
        <p className="mt-1 text-muted-foreground">{detalhe}</p>
        <button onClick={() => refetch()} className="mt-3 underline underline-offset-4">
          Tentar de novo
        </button>
      </div>
    );
  }

  if (data.length === 0) {
    return <p className="text-sm text-muted-foreground">Nenhum jogo no momento.</p>;
  }

  return (
    <ul className="space-y-3">
      {data.map((jogo) => (
        <CartaoJogo key={jogo.jogo} jogo={jogo} bloqueada={bloqueada} />
      ))}
    </ul>
  );
}

function CartaoJogo({ jogo, bloqueada }: { jogo: Jogo; bloqueada: boolean }) {
  return (
    <li className="overflow-hidden rounded-lg border border-border bg-card">
      <div className="flex items-baseline justify-between gap-4 border-b border-border px-4 py-2.5">
        <h2 className="font-medium">
          {jogo.mandante} <span className="text-muted-foreground">x</span> {jogo.visitante}
        </h2>
        <span className="text-xs capitalize text-muted-foreground">{formatoData.format(new Date(jogo.inicio))}</span>
      </div>
      <div className="divide-y divide-border">
        {jogo.mercados.map((mercado) => (
          <LinhaMercado key={mercado.mercado} jogo={jogo} mercado={mercado} bloqueada={bloqueada} />
        ))}
      </div>
    </li>
  );
}

function LinhaMercado({ jogo, mercado, bloqueada }: { jogo: Jogo; mercado: Mercado; bloqueada: boolean }) {
  const noBilhete = useBilhete((s) => s.selecoes);
  const alternarSelecao = useBilhete((s) => s.alternarSelecao);

  return (
    <div className="grid gap-2 px-4 py-2.5 sm:grid-cols-[10rem_1fr] sm:items-center">
      <span className="text-xs uppercase tracking-wide text-muted-foreground">{mercado.nome}</span>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(7rem,1fr))] gap-2">
        {mercado.selecoes.map((s) => {
          const disponivel = oddClicavel(s, mercado.aberto, bloqueada);
          const selecionada = noBilhete.some((x) => x.selecao === s.selecao);
          return (
            <button
              key={s.selecao}
              type="button"
              disabled={!disponivel}
              title={bloqueada ? "Conta bloqueada: procure seu gerente" : undefined}
              aria-pressed={selecionada}
              onClick={() =>
                alternarSelecao({
                  jogo: jogo.jogo,
                  mercado: mercado.mercado,
                  selecao: s.selecao,
                  odd: s.odd!,
                  versao: s.versao ?? 0,
                  descricaoJogo: `${jogo.mandante} x ${jogo.visitante}`,
                  nomeMercado: mercado.nome,
                  rotulo: s.rotulo,
                })
              }
              className={[
                "flex items-center justify-between gap-2 rounded-md border px-3 py-2 text-sm transition-colors",
                "disabled:cursor-not-allowed disabled:opacity-40",
                selecionada
                  ? "border-emerald-500 bg-emerald-500/15 text-emerald-300"
                  : "border-border bg-muted/40 hover:bg-muted",
              ].join(" ")}
            >
              <span className="truncate">{s.rotulo}</span>
              <span className="font-mono font-semibold tabular-nums text-amber-300">
                {s.odd !== null ? formatoOdd.format(s.odd) : "–"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
