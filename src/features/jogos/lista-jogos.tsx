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

/** `filtro` (opcional): so os jogos que passam nele (ex.: chip de dia da vitrine). */
export function ListaJogos({ filtro }: { filtro?: (jogo: Jogo) => boolean } = {}) {
  const { data, isPending, isError, error, refetch } = useJogos();
  // Conta bloqueada (so cliente tem conta): as odds ficam desabilitadas, alem do aviso no painel.
  const clienteId = useAuth((s) => s.usuario?.clientId ?? null);
  const bloqueada = contaBloqueada(useConta(clienteId).data);

  if (isPending) {
    return <p className="text-sm text-text-dim">Carregando jogos…</p>;
  }

  if (isError) {
    const detalhe = error instanceof ApiError ? `${error.status}: ${error.message}` : error.message;
    return (
      <div className="rounded-(--radius) border border-[#7a2d1e] bg-card p-[14px] text-sm">
        <p className="font-semibold text-[#f0b9a6]">Não foi possível carregar os jogos.</p>
        <p className="mt-1 text-xs text-text-dim">{detalhe}</p>
        <button
          onClick={() => refetch()}
          className="mt-3 rounded-[10px] border border-border bg-surface-2 px-[11px] py-1.5 text-xs font-semibold hover:border-text-faint"
        >
          Tentar de novo
        </button>
      </div>
    );
  }

  const visiveis = filtro ? data.filter(filtro) : data;
  if (visiveis.length === 0) {
    return <p className="py-11 text-center text-sm text-text-faint">Nenhum jogo no momento.</p>;
  }

  return (
    <ul className="space-y-[9px]">
      {visiveis.map((jogo) => (
        <CartaoJogo key={jogo.jogo} jogo={jogo} bloqueada={bloqueada} />
      ))}
    </ul>
  );
}

function CartaoJogo({ jogo, bloqueada }: { jogo: Jogo; bloqueada: boolean }) {
  return (
    <li className="overflow-hidden rounded-(--radius) border border-line-soft bg-card transition-colors hover:border-border">
      <div className="flex items-baseline justify-between gap-4 border-b border-line-soft px-[14px] py-[11px]">
        <h2 className="text-sm font-semibold">
          {jogo.mandante} <span className="font-medium text-text-faint">x</span> {jogo.visitante}
        </h2>
        <span className="shrink-0 text-[11.5px] font-medium capitalize text-text-faint">
          {formatoData.format(new Date(jogo.inicio))}
        </span>
      </div>
      <div className="divide-y divide-line-soft">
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
    <div className="grid gap-2 px-[13px] py-[11px] sm:grid-cols-[10rem_1fr] sm:items-center">
      <span className="text-[11px] font-semibold uppercase tracking-[0.05em] text-text-faint">{mercado.nome}</span>
      <div className="grid grid-cols-[repeat(auto-fit,minmax(6.5rem,1fr))] gap-[7px]">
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
              // Botao de odd do prototipo (.odd): rotulo pequeno em cima, odd em destaque embaixo.
              className={[
                "group/odd flex h-[50px] min-w-0 flex-col items-center justify-center gap-px rounded-[9px] border px-2",
                "transition-[transform,background-color,border-color] duration-150 active:scale-95",
                "disabled:cursor-not-allowed disabled:border-line-soft disabled:bg-card disabled:active:scale-100",
                selecionada
                  ? "border-primary bg-primary text-primary-foreground"
                  : "border-line-soft bg-surface-2 hover:border-primary",
              ].join(" ")}
            >
              <span
                className={`max-w-full truncate text-[10px] font-semibold ${selecionada ? "text-primary-foreground" : "text-text-faint"}`}
              >
                {s.rotulo}
              </span>
              <span className="text-[14.5px] font-bold tabular-nums group-disabled/odd:text-text-faint">
                {s.odd !== null ? formatoOdd.format(s.odd) : "–"}
              </span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
