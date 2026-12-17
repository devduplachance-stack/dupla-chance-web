"use client";

import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { formatarDataHora } from "@/lib/formatos";
import { useCriarGerente, useGerentes } from "./api";
import { mensagemErroCriarGerente, SENHA_MINIMA, validarNovoGerente } from "./gerentes";

/**
 * So Admin: cria conta de gerente (e-mail + senha temporaria, que o Admin repassa) e lista os gerentes. A senha fica
 * so no estado do formulario e e limpa depois de criar.
 */
export function PainelGerentes() {
  const gerentes = useGerentes();
  const criar = useCriarGerente();
  const [email, setEmail] = useState("");
  const [senha, setSenha] = useState("");
  const [mostrarSenha, setMostrarSenha] = useState(false);
  const [tentou, setTentou] = useState(false);
  const [criado, setCriado] = useState<string | null>(null);

  const erroLocal = validarNovoGerente(email, senha);

  return (
    <div className="mx-auto w-full max-w-3xl space-y-4 px-4 py-4">
      <section className="cartao px-4 py-4">
        <h2 className="titulo-secao flex items-center gap-2">
          Criar gerente
          <span className="pill pill-live font-sans not-italic normal-case">admin</span>
        </h2>
        <form
          className="mt-3 space-y-3"
          onSubmit={(e) => {
            e.preventDefault();
            setTentou(true);
            setCriado(null);
            if (erroLocal) return;
            criar.mutate(
              { email: email.trim(), senha },
              {
                onSuccess: (u) => {
                  setCriado(u.login);
                  setEmail("");
                  setSenha("");
                  setMostrarSenha(false);
                  setTentou(false);
                },
              },
            );
          }}
        >
          <div>
            <label htmlFor="gerente-email" className="rotulo-campo">
              E-mail
            </label>
            <input
              id="gerente-email"
              type="email"
              autoComplete="off"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="campo w-full"
            />
          </div>
          <div>
            <label htmlFor="gerente-senha" className="rotulo-campo">
              Senha temporária (mín. {SENHA_MINIMA} caracteres)
            </label>
            <input
              id="gerente-senha"
              type={mostrarSenha ? "text" : "password"}
              autoComplete="new-password"
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              className="campo w-full"
            />
            <label className="mt-1.5 flex items-center gap-2 text-xs text-text-dim">
              <input type="checkbox" checked={mostrarSenha} onChange={(e) => setMostrarSenha(e.target.checked)} />
              Mostrar senha
            </label>
          </div>
          <p className="min-h-4 text-xs" aria-live="polite">
            {tentou && erroLocal ? (
              <span className="text-destructive">{erroLocal}</span>
            ) : criar.isError ? (
              <span className="text-destructive">{mensagemErroCriarGerente(criar.error)}</span>
            ) : criado ? (
              <span className="text-ok-fg">
                Gerente {criado} criado. Repasse a senha temporária por um canal seguro.
              </span>
            ) : null}
          </p>
          <button type="submit" disabled={criar.isPending} className={buttonVariants()}>
            {criar.isPending ? "Criando…" : "Criar gerente"}
          </button>
        </form>
      </section>

      <section className="cartao px-4 py-4">
        <h2 className="titulo-secao">Gerentes</h2>
        {gerentes.isPending && <p className="mt-2 text-sm text-text-dim">Carregando…</p>}
        {gerentes.isError && <p className="mt-2 text-sm text-destructive">{gerentes.error.message}</p>}
        {gerentes.data && gerentes.data.length === 0 && (
          <p className="mt-2 text-sm text-text-faint">Nenhum gerente cadastrado.</p>
        )}
        {gerentes.data && gerentes.data.length > 0 && (
          <ul className="mt-2 divide-y divide-border">
            {gerentes.data.map((g) => (
              <li key={g.usuarioId} className="flex flex-wrap items-center justify-between gap-2 py-2 text-sm">
                <span className="font-medium break-all">{g.email}</span>
                <span className="flex items-center gap-2 text-xs text-text-dim">
                  <span className={`pill ${g.doisFatoresAtivo ? "pill-ok" : "pill-neutral"}`}>
                    {g.doisFatoresAtivo ? "2FA ativo" : "sem 2FA"}
                  </span>
                  desde {formatarDataHora(g.criadoEm)}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
