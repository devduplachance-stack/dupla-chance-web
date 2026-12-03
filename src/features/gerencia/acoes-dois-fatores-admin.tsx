"use client";

import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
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
    <section className="cartao">
      <h2 className="titulo-secao flex items-center gap-2 px-[15px] pt-[14px] pb-2">
        2FA do cliente
        <span className="pill pill-live font-sans not-italic normal-case">admin</span>
      </h2>
      <div className="space-y-3 px-[15px] pb-[14px] text-sm">
        {confirmandoReset ? (
          <div className="aviso aviso-bad space-y-2.5">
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
                className={buttonVariants({ variant: "perigo", size: "sm" })}
              >
                {resetar.isPending ? "Resetando…" : "Confirmar reset"}
              </button>
              <button
                type="button"
                onClick={() => setConfirmandoReset(false)}
                className={buttonVariants({ variant: "ghost", size: "sm" })}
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
              className={buttonVariants({ variant: "destructive" })}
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
              className={buttonVariants({ variant: "outline" })}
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
                ? "aviso aviso-ok"
                : "aviso aviso-wait"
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
