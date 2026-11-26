"use client";

import { useState } from "react";
import { useAuth } from "@/store/auth";
import { useDestravarDoisFatores, useResetarDoisFatores } from "./api";
import { mostrarAcoesDoisFatoresAdmin, type ResultadoAcaoAdmin } from "./dois-fatores-admin";

/**
 * So Admin: "Resetar 2FA" (com confirmacao: o cliente perde o 2FA ate reativar) e "Destravar 2FA"
 * (zera o bloqueio por tentativas). Gerente nao ve. Mostra a mensagem do resultado.
 */
export function AcoesDoisFatoresAdmin({ usuarioId }: { usuarioId: string }) {
  const perfil = useAuth((s) => s.usuario?.perfil);
  const resetar = useResetarDoisFatores();
  const destravar = useDestravarDoisFatores();
  const [confirmandoReset, setConfirmandoReset] = useState(false);
  const [resultado, setResultado] = useState<ResultadoAcaoAdmin | null>(null);

  if (!mostrarAcoesDoisFatoresAdmin(perfil)) return null;

  const ocupado = resetar.isPending || destravar.isPending;
  const mostrar = (r: ResultadoAcaoAdmin) => setResultado(r);
  const erro = resetar.error ?? destravar.error;

  return (
    <section className="rounded-lg border border-border bg-card">
      <h2 className="flex items-center gap-2 border-b border-border px-4 py-2.5 font-medium">
        2FA do cliente
        <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-xs font-medium text-amber-300">admin</span>
      </h2>
      <div className="space-y-3 px-4 py-3 text-sm">
        {confirmandoReset ? (
          <div className="space-y-2 rounded-md border border-rose-500/40 bg-rose-500/10 p-3">
            <p>
              Resetar o 2FA? O cliente fica sem 2FA até ativar de novo, e os códigos de recuperação dele deixam de
              valer. Use quando ele perdeu o celular e os códigos.
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={ocupado}
                onClick={() =>
                  resetar.mutate(usuarioId, {
                    onSuccess: (r) => {
                      mostrar(r);
                      setConfirmandoReset(false);
                    },
                  })
                }
                className="rounded-md bg-rose-600 px-3 py-1.5 font-medium text-white hover:bg-rose-500 disabled:opacity-40"
              >
                {resetar.isPending ? "Resetando…" : "Confirmar reset"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmandoReset(false)}
                className="px-2 py-1.5 text-muted-foreground hover:text-foreground"
              >
                Cancelar
              </button>
            </div>
          </div>
        ) : (
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              disabled={ocupado}
              onClick={() => {
                setResultado(null);
                setConfirmandoReset(true);
              }}
              className="rounded-md border border-rose-500/50 px-3 py-1.5 text-rose-200 hover:bg-rose-500/10 disabled:opacity-40"
            >
              Resetar 2FA
            </button>
            <button
              type="button"
              disabled={ocupado}
              onClick={() => {
                setResultado(null);
                destravar.mutate(usuarioId, { onSuccess: mostrar });
              }}
              className="rounded-md border border-border px-3 py-1.5 hover:bg-muted disabled:opacity-40"
            >
              {destravar.isPending ? "Destravando…" : "Destravar 2FA"}
            </button>
          </div>
        )}

        {resultado && (
          <p
            role="status"
            className={
              resultado.tipo === "sucesso"
                ? "rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-emerald-100"
                : "rounded-md border border-amber-500/40 bg-amber-500/10 px-3 py-2 text-amber-100"
            }
          >
            {resultado.mensagem}
          </p>
        )}
        {erro && <p className="text-xs text-destructive">{erro.message}</p>}
      </div>
    </section>
  );
}
