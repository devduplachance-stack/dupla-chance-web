"use client";

import type { ClienteResposta } from "@/lib/api/tipos";
import { formatarDataHora, mascararCpf } from "@/lib/formatos";
import { useClientes } from "./api";

/** Tabela de clientes cadastrados. Clicar numa linha seleciona o cliente. */
export function ListaClientes({
  selecionado,
  onSelecionar,
}: {
  selecionado: string | null;
  onSelecionar: (cliente: ClienteResposta) => void;
}) {
  const clientes = useClientes();

  return (
    <section className="rounded-lg border border-border bg-card">
      <h2 className="border-b border-border px-4 py-2.5 font-medium">
        Clientes
        {clientes.data && <span className="ml-2 text-xs text-muted-foreground">{clientes.data.length}</span>}
      </h2>

      {clientes.isPending && <p className="px-4 py-6 text-sm text-muted-foreground">Carregando…</p>}
      {clientes.isError && <p className="px-4 py-6 text-sm text-destructive">{clientes.error.message}</p>}
      {clientes.data?.length === 0 && (
        <p className="px-4 py-6 text-sm text-muted-foreground">Nenhum cliente cadastrado ainda.</p>
      )}

      {clientes.data && clientes.data.length > 0 && (
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="text-left text-xs text-muted-foreground">
              <tr className="border-b border-border">
                <th className="px-4 py-2 font-normal">Nome</th>
                <th className="px-4 py-2 font-normal">E-mail</th>
                <th className="px-4 py-2 font-normal">CPF</th>
                <th className="px-4 py-2 font-normal">Cadastro</th>
              </tr>
            </thead>
            <tbody>
              {clientes.data.map((c) => {
                const ativo = c.clientId === selecionado;
                return (
                  <tr
                    key={c.clientId}
                    onClick={() => onSelecionar(c)}
                    aria-selected={ativo}
                    className={[
                      "cursor-pointer border-b border-border last:border-0",
                      ativo ? "bg-muted" : "hover:bg-muted/50",
                    ].join(" ")}
                  >
                    <td className="px-4 py-2">
                      {/* Botao para quem navega por teclado; a linha inteira tambem e clicavel. */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelecionar(c);
                        }}
                        className="text-left font-medium hover:underline"
                      >
                        {c.nome}
                      </button>
                    </td>
                    <td className="px-4 py-2 text-muted-foreground">{c.email}</td>
                    <td className="px-4 py-2 whitespace-nowrap font-mono tabular-nums">{mascararCpf(c.cpf)}</td>
                    <td className="px-4 py-2 whitespace-nowrap tabular-nums text-muted-foreground">
                      {formatarDataHora(c.cadastradoEm)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
