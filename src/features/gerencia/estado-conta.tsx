"use client";

import { useState } from "react";
import { useConta } from "@/features/conta/api";
import { SeloEstadoConta } from "@/features/conta/componentes";
import { contaBloqueada, detalhesDoBloqueio, podeQuitarPendencia } from "@/features/conta/estado";
import { quemFez } from "@/lib/auth/perfis";
import { formatarDataHora, formatoReais } from "@/lib/formatos";
import { useAuth } from "@/store/auth";
import { useBloquear, useDesbloquear, useQuitarPendencia } from "./api";

/**
 * Estado da conta do cliente, com bloquear (motivo obrigatorio), desbloquear e, com a conta
 * Pendente, quitar a pendencia. So gestao.
 */
export function EstadoContaGerencia({ clienteId }: { clienteId: string }) {
  const conta = useConta(clienteId);
  const bloquear = useBloquear();
  const desbloquear = useDesbloquear();
  const quitar = useQuitarPendencia();
  const eu = useAuth((s) => s.usuario?.usuarioId);
  const [bloqueando, setBloqueando] = useState(false);
  const [motivo, setMotivo] = useState("");

  const ocupado = bloquear.isPending || desbloquear.isPending || quitar.isPending;
  // Erro da ultima acao (400 motivo faltando; 409 ja bloqueada, nao bloqueada ou sem pendencia a
  // quitar): mensagem da API.
  const erro = bloquear.error ?? desbloquear.error ?? quitar.error;
  const detalhes = conta.data ? detalhesDoBloqueio(conta.data) : null;
  const bloqueadoPor = detalhes
    ? quemFez(detalhes.bloqueadoPor, detalhes.bloqueadoPorEmail, eu, detalhes.bloqueadoPorSistema)
    : null;

  function limparErros() {
    bloquear.reset();
    desbloquear.reset();
    quitar.reset();
  }

  return (
    <section className="rounded-lg border border-border bg-card">
      <div className="flex flex-wrap items-center gap-3 px-4 py-3">
        <span className="text-xs text-muted-foreground">Conta</span>
        {conta.isPending && <span className="text-sm text-muted-foreground">…</span>}
        {conta.isError && <span className="text-sm text-destructive">{conta.error.message}</span>}
        {conta.data && <SeloEstadoConta estado={conta.data.estado} />}

        {conta.data && !bloqueando && (
          <span className="ml-auto flex gap-2">
            {podeQuitarPendencia(conta.data) && (
              <button
                onClick={() => {
                  limparErros();
                  quitar.mutate({ clienteId });
                }}
                disabled={ocupado}
                className="rounded-md bg-amber-600 px-3 py-1 text-sm font-medium text-white hover:bg-amber-500 disabled:opacity-40"
              >
                {quitar.isPending ? "Quitando…" : "Quitar pendência"}
              </button>
            )}
            {contaBloqueada(conta.data) ? (
              <button
                onClick={() => {
                  limparErros();
                  desbloquear.mutate({ clienteId });
                }}
                disabled={ocupado}
                className="rounded-md bg-emerald-600 px-3 py-1 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-40"
              >
                {desbloquear.isPending ? "Desbloqueando…" : "Desbloquear"}
              </button>
            ) : (
              <button
                onClick={() => {
                  limparErros();
                  setBloqueando(true);
                }}
                disabled={ocupado}
                className="rounded-md border border-rose-500/50 px-3 py-1 text-sm text-rose-200 hover:bg-rose-500/10 disabled:opacity-40"
              >
                Bloquear
              </button>
            )}
          </span>
        )}
      </div>

      {detalhes && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 border-t border-border px-4 py-3 text-xs">
          <dt className="text-muted-foreground">Bloqueada em</dt>
          <dd className="tabular-nums">{detalhes.em ? formatarDataHora(detalhes.em) : "– (bloqueio por pendência vencida)"}</dd>
          {detalhes.motivo && (
            <>
              <dt className="text-muted-foreground">Motivo</dt>
              <dd className="whitespace-pre-wrap">{detalhes.motivo}</dd>
            </>
          )}
          {bloqueadoPor && (
            <>
              <dt className="text-muted-foreground">Bloqueado por</dt>
              <dd className={bloqueadoPor.tipo === "id" ? "font-mono break-all" : "break-all"}>{bloqueadoPor.texto}</dd>
            </>
          )}
        </dl>
      )}

      {bloqueando && (
        <form
          className="space-y-2 border-t border-border px-4 py-3"
          onSubmit={(e) => {
            e.preventDefault();
            bloquear.mutate(
              { clienteId, motivo: motivo.trim() },
              {
                onSuccess: () => {
                  setBloqueando(false);
                  setMotivo("");
                },
              },
            );
          }}
        >
          <label className="block space-y-1 text-sm">
            <span className="text-muted-foreground">Motivo do bloqueio (obrigatório)</span>
            <textarea
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              maxLength={500}
              rows={2}
              autoFocus
              className="w-full rounded-md border border-border bg-muted/40 px-2 py-1 text-sm"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setBloqueando(false);
                limparErros();
              }}
              className="rounded-md px-3 py-1 text-sm text-muted-foreground hover:text-foreground"
            >
              Cancelar
            </button>
            {/* Sem motivo o botao fica ativo de proposito: a API responde 400 e a mensagem aparece. */}
            <button
              type="submit"
              disabled={ocupado}
              className="rounded-md bg-rose-600 px-3 py-1 text-sm font-medium text-white hover:bg-rose-500 disabled:opacity-40"
            >
              {bloquear.isPending ? "Bloqueando…" : "Confirmar bloqueio"}
            </button>
          </div>
        </form>
      )}

      {quitar.data && (
        <p className="px-4 pb-3 text-xs text-emerald-400">
          {quitar.data.pendenciasQuitadas > 1 ? `${quitar.data.pendenciasQuitadas} pendências quitadas` : "Pendência quitada"}:{" "}
          {formatoReais.format(quitar.data.valorQuitado)}. Conta {quitar.data.estado}.
        </p>
      )}
      {erro && <p className="px-4 pb-3 text-xs text-destructive">{erro.message}</p>}
    </section>
  );
}
