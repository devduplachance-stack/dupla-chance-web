"use client";

import { useAuth } from "@/store/auth";
import { formatoReais } from "@/lib/formatos";
import { useSaldo } from "./api";

/** Saldo do cliente logado. Credito e liberado pelo gerente (/gerencia), nao aqui. */
export function PainelConta() {
  const usuario = useAuth((s) => s.usuario);

  // Admin e Gerente nao tem carteira (o token so traz clientId para Cliente).
  if (!usuario?.clientId) {
    return (
      <section className="rounded-lg border border-border bg-card px-4 py-3 text-sm text-muted-foreground">
        O perfil {usuario?.perfil ?? "atual"} não tem carteira: só clientes apostam.
      </section>
    );
  }
  return <ContaDoCliente clienteId={usuario.clientId} email={usuario.email} />;
}

function ContaDoCliente({ clienteId, email }: { clienteId: string; email: string | null }) {
  const saldo = useSaldo(clienteId);

  return (
    <section className="rounded-lg border border-border bg-card">
      <div className="flex items-baseline justify-between border-b border-border px-4 py-2.5">
        <h2 className="font-medium">Conta</h2>
        <span className="text-xs text-muted-foreground">{email ?? clienteId}</span>
      </div>

      <div className="px-4 py-3">
        <p className="text-xs text-muted-foreground">Saldo disponível</p>
        <p className="font-mono text-2xl font-semibold tabular-nums">
          {saldo.isPending ? "…" : saldo.isError ? "–" : formatoReais.format(saldo.data.saldo)}
        </p>
        {saldo.isError && <p className="mt-1 text-xs text-destructive">{saldo.error.message}</p>}
        {!saldo.isPending && !saldo.isError && saldo.data.saldo <= 0 && (
          <p className="mt-1 text-xs text-muted-foreground">Sem crédito: peça ao seu gerente para liberar.</p>
        )}
      </div>
    </section>
  );
}
