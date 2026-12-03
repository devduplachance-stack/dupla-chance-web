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
    <section className="cartao overflow-hidden">
      <h2 className="titulo-secao flex items-center gap-2 px-[15px] pt-[14px] pb-2.5">
        Clientes
        {clientes.data && (
          <span className="rounded-full bg-surface-2 px-[7px] py-px font-sans text-[11px] font-semibold not-italic text-text-faint">
            {clientes.data.length}
          </span>
        )}
      </h2>

      {clientes.isPending && <p className="px-[15px] pb-[14px] text-sm text-text-dim">Carregando…</p>}
      {clientes.isError && <p className="px-[15px] pb-[14px] text-sm text-destructive">{clientes.error.message}</p>}
      {clientes.data?.length === 0 && (
        <p className="px-[15px] pb-[14px] text-sm text-text-faint">Nenhum cliente cadastrado ainda.</p>
      )}

      {clientes.data && clientes.data.length > 0 && (
        <div className="overflow-x-auto">
          <table className="tabela">
            <thead>
              <tr>
                <th>Nome</th>
                <th>E-mail</th>
                <th>CPF</th>
                <th>Cadastro</th>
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
                    // Selecionado: fundo surface-2 e filete laranja na primeira celula.
                    className={[
                      "cursor-pointer",
                      ativo ? "[&>td]:bg-surface-2 [&>td:first-child]:shadow-[inset_3px_0_0_var(--primary)]" : "",
                    ].join(" ")}
                  >
                    <td>
                      {/* Botao para quem navega por teclado; a linha inteira tambem e clicavel. */}
                      <button
                        type="button"
                        onClick={(e) => {
                          e.stopPropagation();
                          onSelecionar(c);
                        }}
                        className="text-left font-semibold hover:text-primary"
                      >
                        {c.nome}
                      </button>
                    </td>
                    <td className="text-text-dim">{c.email}</td>
                    <td className="whitespace-nowrap tabular-nums">{mascararCpf(c.cpf)}</td>
                    <td className="whitespace-nowrap tabular-nums text-text-faint">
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
