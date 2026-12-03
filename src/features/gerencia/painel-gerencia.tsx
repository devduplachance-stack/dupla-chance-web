"use client";

import { useState } from "react";
import type { ClienteResposta } from "@/lib/api/tipos";
import { DetalheCliente } from "./detalhe-cliente";
import { ListaClientes } from "./lista-clientes";

/** Painel do gerente: lista de clientes a esquerda, detalhe do selecionado a direita. */
export function PainelGerencia() {
  const [selecionado, setSelecionado] = useState<ClienteResposta | null>(null);

  return (
    <main className="mx-auto grid w-full max-w-6xl flex-1 gap-[18px] px-4 pt-[14px] pb-16 lg:grid-cols-2">
      <div className="min-w-0">
        <ListaClientes selecionado={selecionado?.clientId ?? null} onSelecionar={setSelecionado} />
      </div>
      <div className="min-w-0">
        {selecionado ? (
          <DetalheCliente key={selecionado.clientId} cliente={selecionado} />
        ) : (
          <p className="rounded-(--radius) border border-dashed border-border px-4 py-11 text-center text-sm text-text-faint">
            Selecione um cliente para ver saldo e bilhetes.
          </p>
        )}
      </div>
    </main>
  );
}
