"use client";

import { useState } from "react";
import { codigoLoginValido, filtrarDigitacaoCodigo } from "@/features/identidade/dois-fatores";
import { useAuth } from "@/store/auth";
import { useDesativarDoisFatores } from "./api";
import { podeDesativarDoisFatores } from "./codigos";

/**
 * Desativar o proprio 2FA: pede a senha atual e um codigo (do app ou de recuperacao). Para Admin
 * o 2FA e obrigatorio: em vez do botao, um aviso.
 */
export function DesativarDoisFatores() {
  const perfil = useAuth((s) => s.usuario?.perfil);
  const desativar = useDesativarDoisFatores();
  const [aberto, setAberto] = useState(false);
  const [senha, setSenha] = useState("");
  const [codigo, setCodigo] = useState("");
  const preenchido = senha !== "" && codigoLoginValido(codigo);

  return (
    <section className="rounded-lg border border-border bg-card">
      <h2 className="border-b border-border px-4 py-2.5 font-medium">Desativar 2FA</h2>
      <div className="space-y-3 px-4 py-3 text-sm">
        {!podeDesativarDoisFatores(perfil) ? (
          <p className="text-muted-foreground">
            O 2FA é obrigatório para Admin e não pode ser desativado pelo próprio admin.
          </p>
        ) : !aberto ? (
          <>
            <p className="text-muted-foreground">Sem o 2FA, o login volta a pedir só a senha. Os códigos de recuperação são apagados.</p>
            <button
              type="button"
              onClick={() => {
                desativar.reset();
                setSenha("");
                setCodigo("");
                setAberto(true);
              }}
              className="rounded-md border border-rose-500/50 px-3 py-1.5 text-rose-200 hover:bg-rose-500/10"
            >
              Desativar 2FA
            </button>
          </>
        ) : (
          <form
            className="space-y-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (preenchido) desativar.mutate({ senha, codigo });
            }}
          >
            <label className="block space-y-1">
              <span className="text-muted-foreground">Senha atual</span>
              <input
                type="password"
                autoComplete="current-password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                className="w-full rounded-md border border-border bg-muted/40 px-2 py-1.5"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-muted-foreground">Código do app ou de recuperação</span>
              <input
                autoComplete="one-time-code"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={13}
                placeholder="000000"
                value={codigo}
                onChange={(e) => setCodigo(filtrarDigitacaoCodigo(e.target.value))}
                className="w-48 rounded-md border border-border bg-muted/40 px-2 py-1.5 font-mono tracking-widest"
              />
            </label>
            {desativar.isError && (
              <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2">
                {desativar.error.message}
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={!preenchido || desativar.isPending}
                className="rounded-md bg-rose-600 px-3 py-1.5 font-medium text-white hover:bg-rose-500 disabled:opacity-40"
              >
                {desativar.isPending ? "Desativando…" : "Confirmar desativação"}
              </button>
              <button type="button" onClick={() => setAberto(false)} className="px-2 py-1.5 text-muted-foreground hover:text-foreground">
                Cancelar
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
