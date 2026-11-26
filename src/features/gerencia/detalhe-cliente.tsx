"use client";

import { useState } from "react";
import { useBilhetes } from "@/features/bilhetes/api";
import { STATUS_ABERTO } from "@/features/bilhetes/apresentacao";
import {
  ListaSelecoes,
  ResumoBilhete,
  SelecaoLegivel,
  useDescricoesSelecoes,
  type Descricoes,
} from "@/features/bilhetes/componentes";
import { useSaldo } from "@/features/conta/api";
import type { BilheteResposta, ClienteResposta } from "@/lib/api/tipos";
import { formatarDataHora, formatoReais, mascararCpf } from "@/lib/formatos";
import { useLiberarCredito, useLiquidarBilhete } from "./api";
import { bilhetesDoCliente, montarLiquidacao, type ResultadoSelecao } from "./bilhetes";
import { AcoesDoisFatoresAdmin } from "./acoes-dois-fatores-admin";
import { EstadoContaGerencia } from "./estado-conta";

/** Detalhe do cliente selecionado: saldo, liberar credito e bilhetes (com liquidacao). */
export function DetalheCliente({ cliente }: { cliente: ClienteResposta }) {
  return (
    <div className="space-y-4">
      <section className="rounded-lg border border-border bg-card px-4 py-3">
        <h2 className="font-medium">{cliente.nome}</h2>
        <p className="text-xs text-muted-foreground">
          {cliente.email} · CPF {mascararCpf(cliente.cpf)} · cadastro em {formatarDataHora(cliente.cadastradoEm)}
        </p>
      </section>
      <EstadoContaGerencia clienteId={cliente.clientId} />
      <SaldoECredito clienteId={cliente.clientId} />
      <AcoesDoisFatoresAdmin usuarioId={cliente.usuarioId} />
      <BilhetesDoCliente clienteId={cliente.clientId} />
    </div>
  );
}

function SaldoECredito({ clienteId }: { clienteId: string }) {
  const saldo = useSaldo(clienteId);
  const liberar = useLiberarCredito();
  const [valor, setValor] = useState("500");

  const valorNumero = Number(valor.replace(",", "."));
  const valorValido = Number.isFinite(valorNumero) && valorNumero > 0;

  return (
    <section className="rounded-lg border border-border bg-card">
      <div className="px-4 py-3">
        <p className="text-xs text-muted-foreground">Saldo disponível</p>
        <p className="font-mono text-2xl font-semibold tabular-nums">
          {saldo.isPending ? "…" : saldo.isError ? "–" : formatoReais.format(saldo.data.saldo)}
        </p>
        {saldo.isError && <p className="mt-1 text-xs text-destructive">{saldo.error.message}</p>}
      </div>
      <form
        className="flex flex-wrap items-center gap-2 border-t border-border px-4 py-3"
        onSubmit={(e) => {
          e.preventDefault();
          // Uma chave por envio: a API ignora a mesma liberacao repetida.
          if (valorValido) liberar.mutate({ clienteId, valor: valorNumero, idLiberacao: crypto.randomUUID() });
        }}
      >
        <label className="flex items-center gap-2 text-sm">
          <span className="text-muted-foreground">R$</span>
          <input
            inputMode="decimal"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            aria-label="Valor do crédito"
            className="w-28 rounded-md border border-border bg-muted/40 px-2 py-1 tabular-nums"
          />
        </label>
        <button
          type="submit"
          disabled={!valorValido || liberar.isPending}
          className="rounded-md bg-emerald-600 px-3 py-1 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-40"
        >
          {liberar.isPending ? "Liberando…" : "Liberar crédito"}
        </button>
        {liberar.isSuccess && <span className="text-xs text-emerald-400">Crédito liberado.</span>}
      </form>
      {liberar.isError && <p className="px-4 pb-3 text-xs text-destructive">{liberar.error.message}</p>}
    </section>
  );
}

function BilhetesDoCliente({ clienteId }: { clienteId: string }) {
  const bilhetes = useBilhetes();
  const descricoes = useDescricoesSelecoes();
  const doCliente = bilhetes.data ? bilhetesDoCliente(bilhetes.data, clienteId) : [];

  return (
    <section className="rounded-lg border border-border bg-card">
      <h2 className="border-b border-border px-4 py-2.5 font-medium">Bilhetes</h2>
      {bilhetes.isPending && <p className="px-4 py-6 text-sm text-muted-foreground">Carregando…</p>}
      {bilhetes.isError && <p className="px-4 py-6 text-sm text-destructive">{bilhetes.error.message}</p>}
      {bilhetes.data && doCliente.length === 0 && (
        <p className="px-4 py-6 text-sm text-muted-foreground">Este cliente ainda não apostou.</p>
      )}
      <ul className="divide-y divide-border">
        {doCliente.map((b) => (
          <ItemBilhete key={b.id} bilhete={b} descricoes={descricoes} />
        ))}
      </ul>
    </section>
  );
}

function ItemBilhete({ bilhete, descricoes }: { bilhete: BilheteResposta; descricoes: Descricoes }) {
  const [liquidando, setLiquidando] = useState(false);

  return (
    <li className="space-y-2 px-4 py-3 text-sm">
      <ResumoBilhete bilhete={bilhete} />

      {liquidando ? (
        <FormularioLiquidacao bilhete={bilhete} descricoes={descricoes} onFechar={() => setLiquidando(false)} />
      ) : (
        <div className="flex items-end justify-between gap-3">
          <ListaSelecoes bilhete={bilhete} descricoes={descricoes} />
          {bilhete.status === STATUS_ABERTO && (
            <button
              onClick={() => setLiquidando(true)}
              className="shrink-0 rounded-md border border-border px-3 py-1 text-sm hover:bg-muted"
            >
              Liquidar
            </button>
          )}
        </div>
      )}
    </li>
  );
}

const OPCOES_RESULTADO: readonly (readonly [ResultadoSelecao, string])[] = [
  ["Won", "Ganhou"],
  ["Lost", "Perdeu"],
];

/** Resultado (Ganhou/Perdeu) de cada selecao e envio da liquidacao. */
function FormularioLiquidacao({
  bilhete,
  descricoes,
  onFechar,
}: {
  bilhete: BilheteResposta;
  descricoes: Descricoes;
  onFechar: () => void;
}) {
  const liquidar = useLiquidarBilhete();
  const [resultados, setResultados] = useState<Record<string, ResultadoSelecao | undefined>>({});
  const corpo = montarLiquidacao(bilhete, resultados);

  return (
    <form
      className="space-y-2 rounded-md border border-border bg-muted/30 p-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (corpo) liquidar.mutate({ bilheteId: bilhete.id, clienteId: bilhete.clienteId, corpo }, { onSuccess: onFechar });
      }}
    >
      {bilhete.selecoes.map((s) => (
        <fieldset key={s.selecao} className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <legend className="sr-only">Resultado de {descricoes.get(s.selecao)?.rotulo ?? s.selecao}</legend>
          <span className="text-muted-foreground">
            <SelecaoLegivel id={s.selecao} odd={s.odd} descricoes={descricoes} />
          </span>
          <span className="flex gap-1">
            {OPCOES_RESULTADO.map(([valor, rotulo]) => {
              const marcado = resultados[s.selecao] === valor;
              return (
                <label
                  key={valor}
                  className={[
                    "cursor-pointer rounded-md border px-2 py-1 has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/50",
                    !marcado
                      ? "border-border hover:bg-muted"
                      : valor === "Won"
                        ? "border-emerald-500/60 bg-emerald-500/15 text-emerald-200"
                        : "border-rose-500/60 bg-rose-500/15 text-rose-200",
                  ].join(" ")}
                >
                  <input
                    type="radio"
                    name={`${bilhete.id}:${s.selecao}`}
                    value={valor}
                    checked={marcado}
                    onChange={() => setResultados((r) => ({ ...r, [s.selecao]: valor }))}
                    className="sr-only"
                  />
                  {rotulo}
                </label>
              );
            })}
          </span>
        </fieldset>
      ))}
      {liquidar.isError && <p className="text-xs text-destructive">{liquidar.error.message}</p>}
      <div className="flex justify-end gap-2">
        <button
          type="button"
          onClick={onFechar}
          className="rounded-md px-3 py-1 text-sm text-muted-foreground hover:text-foreground"
        >
          Cancelar
        </button>
        <button
          type="submit"
          disabled={!corpo || liquidar.isPending}
          className="rounded-md bg-emerald-600 px-3 py-1 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-40"
        >
          {liquidar.isPending ? "Liquidando…" : "Confirmar liquidação"}
        </button>
      </div>
    </form>
  );
}
