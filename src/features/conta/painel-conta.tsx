"use client";

import { useState } from "react";
import { useCliente, nomeDoCliente } from "@/store/cliente";
import { useLiberarCredito, useSaldo } from "./api";
import { formatoReais } from "@/lib/formatos";

/** Saldo do cliente atual e, em dev, um atalho para liberar credito. */
export function PainelConta() {
  const clienteId = useCliente((s) => s.clienteId);
  const saldo = useSaldo(clienteId);
  const liberar = useLiberarCredito();
  const [valor, setValor] = useState("500");

  const valorNumero = Number(valor.replace(",", "."));
  const valorValido = Number.isFinite(valorNumero) && valorNumero > 0;

  return (
    <section className="rounded-lg border border-border bg-card">
      <div className="flex items-baseline justify-between border-b border-border px-4 py-2.5">
        <h2 className="font-medium">Conta</h2>
        <span className="text-xs text-muted-foreground">{nomeDoCliente(clienteId)}</span>
      </div>

      <div className="px-4 py-3">
        <p className="text-xs text-muted-foreground">Saldo disponível</p>
        <p className="font-mono text-2xl font-semibold tabular-nums">
          {saldo.isPending ? "…" : saldo.isError ? "–" : formatoReais.format(saldo.data.saldo)}
        </p>
        {saldo.isError && <p className="mt-1 text-xs text-destructive">{saldo.error.message}</p>}
      </div>

      <form
        className="flex items-center gap-2 border-t border-border px-4 py-3"
        onSubmit={(e) => {
          e.preventDefault();
          if (valorValido) liberar.mutate({ clienteId, valor: valorNumero });
        }}
      >
        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-xs font-medium text-amber-300">dev</span>
        <input
          inputMode="decimal"
          value={valor}
          onChange={(e) => setValor(e.target.value)}
          aria-label="Valor do crédito"
          className="w-24 rounded-md border border-border bg-muted/40 px-2 py-1 text-sm tabular-nums"
        />
        <button
          type="submit"
          disabled={!valorValido || liberar.isPending}
          className="rounded-md bg-muted px-3 py-1 text-sm hover:bg-muted/70 disabled:opacity-50"
        >
          {liberar.isPending ? "Liberando…" : "Liberar crédito"}
        </button>
      </form>
      {liberar.isError && <p className="px-4 pb-3 text-xs text-destructive">{liberar.error.message}</p>}
    </section>
  );
}
