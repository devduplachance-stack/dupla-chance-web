"use client";

import { useReducer, useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { codigoTotpValido } from "@/features/identidade/dois-fatores";
import { useRegenerarCodigos } from "./api";
import { PAINEL_INICIAL, painelCodigos } from "./codigos";
import { PainelCodigos } from "./painel-codigos";

/**
 * Regenerar os codigos de recuperacao (2FA ja ativo): pede um TOTP atual, mostra o conjunto novo
 * uma vez (com a mesma trava da ativacao) e avisa que os antigos deixaram de valer.
 */
export function RegenerarCodigos() {
  const regenerar = useRegenerarCodigos();
  const [painel, despachar] = useReducer(painelCodigos, PAINEL_INICIAL);
  const [aberto, setAberto] = useState(false);
  const [codigo, setCodigo] = useState("");
  const valido = codigoTotpValido(codigo);

  return (
    <section className="cartao">
      <h2 className="titulo-secao px-[15px] pt-[14px] pb-2">Códigos de recuperação</h2>
      <div className="space-y-3 px-[15px] pb-[15px] text-sm">
        {painel.tipo === "mostrando" ? (
          <PainelCodigos estado={painel} despachar={despachar} />
        ) : (
          <>
            {painel.tipo === "concluido" && (
              <p role="status" className="aviso aviso-ok">
                Códigos novos gerados. Os antigos não valem mais.
              </p>
            )}
            <p className="text-text-dim">
              Perdeu ou usou seus códigos? Gere um conjunto novo. Os códigos atuais deixam de valer.
            </p>
            {!aberto ? (
              <button
                type="button"
                onClick={() => {
                  regenerar.reset();
                  setCodigo("");
                  setAberto(true);
                }}
                className={buttonVariants({ variant: "outline" })}
              >
                Regenerar códigos de recuperação
              </button>
            ) : (
              <form
                className="flex flex-wrap items-center gap-2"
                onSubmit={(e) => {
                  e.preventDefault();
                  if (!valido) return;
                  regenerar.mutate(codigo, {
                    onSuccess: (codigos) => {
                      setAberto(false);
                      despachar({ tipo: "mostrar", codigos, origem: "regeneracao" });
                    },
                  });
                }}
              >
                <input
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={7}
                  placeholder="000000"
                  value={codigo}
                  onChange={(e) => setCodigo(e.target.value.replace(/[^\d ]/g, ""))}
                  aria-label="Código atual do app autenticador"
                  className="campo w-36 font-mono tracking-widest"
                />
                <button
                  type="submit"
                  disabled={!valido || regenerar.isPending}
                  className={buttonVariants()}
                >
                  {regenerar.isPending ? "Gerando…" : "Gerar novos"}
                </button>
                <button
                  type="button"
                  onClick={() => setAberto(false)}
                  className={buttonVariants({ variant: "ghost" })}
                >
                  Cancelar
                </button>
                <p className="w-full text-[11px] text-text-faint">
                  Confirme com o código atual do app autenticador (um código de recuperação não serve aqui).
                </p>
              </form>
            )}
            {regenerar.isError && (
              <p role="alert" className="aviso aviso-bad">
                {regenerar.error.message}
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}
