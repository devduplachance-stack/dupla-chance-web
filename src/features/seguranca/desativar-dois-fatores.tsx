"use client";

import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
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
    <section className="cartao">
      <h2 className="titulo-secao px-[15px] pt-[14px] pb-2">Desativar 2FA</h2>
      <div className="space-y-3 px-[15px] pb-[15px] text-sm">
        {!podeDesativarDoisFatores(perfil) ? (
          <p className="text-text-dim">
            O 2FA é obrigatório para Admin e não pode ser desativado pelo próprio admin.
          </p>
        ) : !aberto ? (
          <>
            <p className="text-text-dim">Sem o 2FA, o login volta a pedir só a senha. Os códigos de recuperação são apagados.</p>
            <button
              type="button"
              onClick={() => {
                desativar.reset();
                setSenha("");
                setCodigo("");
                setAberto(true);
              }}
              className={buttonVariants({ variant: "destructive" })}
            >
              Desativar 2FA
            </button>
          </>
        ) : (
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              if (preenchido) desativar.mutate({ senha, codigo });
            }}
          >
            <label className="block">
              <span className="rotulo-campo">Senha atual</span>
              <input
                type="password"
                autoComplete="current-password"
                value={senha}
                onChange={(e) => setSenha(e.target.value)}
                className="campo w-full"
              />
            </label>
            <label className="block">
              <span className="rotulo-campo">Código do app ou de recuperação</span>
              <input
                autoComplete="one-time-code"
                autoCapitalize="characters"
                spellCheck={false}
                maxLength={13}
                placeholder="000000"
                value={codigo}
                onChange={(e) => setCodigo(filtrarDigitacaoCodigo(e.target.value))}
                className="campo w-52 font-mono tracking-widest"
              />
            </label>
            {desativar.isError && (
              <p role="alert" className="aviso aviso-bad">
                {desativar.error.message}
              </p>
            )}
            <div className="flex gap-2">
              <button
                type="submit"
                disabled={!preenchido || desativar.isPending}
                className={buttonVariants({ variant: "perigo" })}
              >
                {desativar.isPending ? "Desativando…" : "Confirmar desativação"}
              </button>
              <button type="button" onClick={() => setAberto(false)} className={buttonVariants({ variant: "ghost" })}>
                Cancelar
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  );
}
