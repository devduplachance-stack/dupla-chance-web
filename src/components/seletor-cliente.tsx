"use client";

import { CLIENTES_DE_TESTE, useCliente, type ClienteDeTeste } from "@/store/cliente";

/** Seletor de cliente de DEV (sem autenticacao). */
export function SeletorCliente() {
  const clienteId = useCliente((s) => s.clienteId);
  const selecionar = useCliente((s) => s.selecionar);

  return (
    <label className="ml-auto flex items-center gap-2 text-xs text-muted-foreground">
      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 font-medium text-amber-300">dev</span>
      Cliente
      <select
        value={clienteId}
        onChange={(e) => selecionar(e.target.value as ClienteDeTeste["id"])}
        className="rounded-md border border-border bg-muted/40 px-2 py-1 text-sm text-foreground"
      >
        {CLIENTES_DE_TESTE.map((c) => (
          <option key={c.id} value={c.id}>
            {c.nome}
          </option>
        ))}
      </select>
    </label>
  );
}
