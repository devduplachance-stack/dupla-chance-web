"use client";

import { useState } from "react";
import type { ClienteResposta } from "@/lib/api/tipos";
import { DetalheCliente } from "./detalhe-cliente";
import { ListaClientes } from "./lista-clientes";

/** Painel do gerente: lista de clientes a esquerda, detalhe do selecionado a direita. */
export function PainelGerencia() {
  const [selecionado, setSelecionado] = useState<ClienteResposta | null>(null);

  return (
    <main className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 py-6 lg:grid-cols-2">
      <div className="min-w-0">
        <h1 className="mb-4 text-lg font-semibold">Gerência</h1>
        <ListaClientes selecionado={selecionado?.clientId ?? null} onSelecionar={setSelecionado} />
      </div>
      <div className="min-w-0 lg:pt-11">
        {selecionado ? (
          <DetalheCliente key={selecionado.clientId} cliente={selecionado} />
        ) : (
          <p className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
            Selecione um cliente para ver saldo e bilhetes.
          </p>
        )}
      </div>
    </main>
  );
}
