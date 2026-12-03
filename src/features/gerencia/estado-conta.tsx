"use client";

import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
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
    <section className="cartao">
      <div className="flex flex-wrap items-center gap-3 px-[15px] py-3">
        <span className="text-xs text-text-dim">Conta</span>
        {conta.isPending && <span className="text-sm text-text-dim">…</span>}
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
                className={buttonVariants({ variant: "destaque", size: "sm" })}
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
                className={buttonVariants({ size: "sm" })}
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
                className={buttonVariants({ variant: "destructive", size: "sm" })}
              >
                Bloquear
              </button>
            )}
          </span>
        )}
      </div>

      {detalhes && (
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 border-t border-line-soft px-[15px] py-3 text-xs [&_dt]:text-text-dim">
          <dt>Bloqueada em</dt>
          <dd className="tabular-nums">{detalhes.em ? formatarDataHora(detalhes.em) : "– (bloqueio por pendência vencida)"}</dd>
          {detalhes.motivo && (
            <>
              <dt>Motivo</dt>
              <dd className="whitespace-pre-wrap">{detalhes.motivo}</dd>
            </>
          )}
          {bloqueadoPor && (
            <>
              <dt>Bloqueado por</dt>
              <dd className={bloqueadoPor.tipo === "id" ? "font-mono break-all" : "break-all"}>{bloqueadoPor.texto}</dd>
            </>
          )}
        </dl>
      )}

      {bloqueando && (
        <form
          className="space-y-2.5 border-t border-line-soft px-[15px] py-3"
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
          <label className="block">
            <span className="rotulo-campo">Motivo do bloqueio (obrigatório)</span>
            <textarea
              value={motivo}
              onChange={(e) => setMotivo(e.target.value)}
              maxLength={500}
              rows={2}
              autoFocus
              className="campo w-full text-sm"
            />
          </label>
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => {
                setBloqueando(false);
                limparErros();
              }}
              className={buttonVariants({ variant: "ghost", size: "sm" })}
            >
              Cancelar
            </button>
            {/* Sem motivo o botao fica ativo de proposito: a API responde 400 e a mensagem aparece. */}
            <button
              type="submit"
              disabled={ocupado}
              className={buttonVariants({ variant: "perigo", size: "sm" })}
            >
              {bloquear.isPending ? "Bloqueando…" : "Confirmar bloqueio"}
            </button>
          </div>
        </form>
      )}

      {quitar.data && (
        <p role="status" className="aviso aviso-ok mx-[15px] mb-3">
          {quitar.data.pendenciasQuitadas > 1 ? `${quitar.data.pendenciasQuitadas} pendências quitadas` : "Pendência quitada"}:{" "}
          {formatoReais.format(quitar.data.valorQuitado)}. Conta {quitar.data.estado}.
        </p>
      )}
      {erro && <p className="px-[15px] pb-3 text-xs text-destructive">{erro.message}</p>}
    </section>
  );
}
