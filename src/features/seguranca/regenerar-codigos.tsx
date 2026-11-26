"use client";

import { useReducer, useState } from "react";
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
    <section className="rounded-lg border border-border bg-card">
      <h2 className="border-b border-border px-4 py-2.5 font-medium">Códigos de recuperação</h2>
      <div className="space-y-3 px-4 py-3 text-sm">
        {painel.tipo === "mostrando" ? (
          <PainelCodigos estado={painel} despachar={despachar} />
        ) : (
          <>
            {painel.tipo === "concluido" && (
              <p role="status" className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-emerald-100">
                Códigos novos gerados. Os antigos não valem mais.
              </p>
            )}
            <p className="text-muted-foreground">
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
                className="rounded-md border border-border px-3 py-1.5 hover:bg-muted"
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
                  className="w-32 rounded-md border border-border bg-muted/40 px-2 py-1.5 font-mono tracking-widest"
                />
                <button
                  type="submit"
                  disabled={!valido || regenerar.isPending}
                  className="rounded-md bg-emerald-600 px-3 py-1.5 font-medium text-white hover:bg-emerald-500 disabled:opacity-40"
                >
                  {regenerar.isPending ? "Gerando…" : "Gerar novos"}
                </button>
                <button
                  type="button"
                  onClick={() => setAberto(false)}
                  className="px-2 py-1.5 text-muted-foreground hover:text-foreground"
                >
                  Cancelar
                </button>
                <p className="w-full text-xs text-muted-foreground">
                  Confirme com o código atual do app autenticador (um código de recuperação não serve aqui).
                </p>
              </form>
            )}
            {regenerar.isError && (
              <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2">
                {regenerar.error.message}
              </p>
            )}
          </>
        )}
      </div>
    </section>
  );
}
