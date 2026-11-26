"use client";

import { useReducer, useState } from "react";
import { codigoTotpValido, normalizarCodigo } from "@/features/identidade/dois-fatores";
import { useConfirmarDoisFatores, useIniciarDoisFatores } from "./api";
import { PAINEL_INICIAL, painelCodigos } from "./codigos";
import { PainelCodigos } from "./painel-codigos";

/**
 * Ativar o 2FA (qualquer perfil logado): gera o segredo, mostra o QR e o segredo para o app
 * autenticador, e confirma com um codigo de 6 digitos. Ate confirmar, o login segue so com senha.
 * Confirmado, mostra os 10 codigos de recuperacao UMA vez, com a trava "guardei meus códigos".
 */
export function AtivarDoisFatores({ onConcluido }: { onConcluido?: () => void } = {}) {
  const iniciar = useIniciarDoisFatores();
  const confirmar = useConfirmarDoisFatores();
  const [codigo, setCodigo] = useState("");
  const [painel, despachar] = useReducer(painelCodigos, PAINEL_INICIAL);

  const iniciado = iniciar.data?.tipo === "iniciado" ? iniciar.data.dados : null;
  const jaAtivo = iniciar.data?.tipo === "ja-ativo" ? iniciar.data.mensagem : null;
  const valido = codigoTotpValido(codigo);

  if (painel.tipo === "mostrando") {
    return (
      <Cartao>
        <p className="mb-3 text-sm text-emerald-300">2FA ativado. Agora, os seus códigos de recuperação:</p>
        <PainelCodigos
          estado={painel}
          despachar={(acao) => {
            despachar(acao);
            // Guardou os codigos e continuou: o 2FA esta ativo (a pagina troca para o card de regenerar).
            if (acao.tipo === "continuar" && painel.guardei) onConcluido?.();
          }}
        />
      </Cartao>
    );
  }

  if (painel.tipo === "concluido") {
    return (
      <Cartao>
        <p role="status" className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-100">
          2FA ativado. A partir do próximo login, além da senha, será pedido o código do app autenticador.
        </p>
      </Cartao>
    );
  }

  if (jaAtivo) {
    return (
      <Cartao>
        <p className="text-sm">O 2FA já está ativo nesta conta.</p>
        <p className="mt-1 text-xs text-muted-foreground">({jaAtivo})</p>
      </Cartao>
    );
  }

  if (!iniciado) {
    return (
      <Cartao>
        <p className="text-sm text-muted-foreground">
          Com o 2FA ativo, o login pede, além da senha, um código de 6 dígitos gerado por um app autenticador (Google
          Authenticator, Microsoft Authenticator, 1Password…).
        </p>
        {iniciar.isError && <Erro>{iniciar.error.message}</Erro>}
        <button
          onClick={() => iniciar.mutate()}
          disabled={iniciar.isPending}
          className="mt-3 rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-40"
        >
          {iniciar.isPending ? "Gerando…" : "Ativar 2FA"}
        </button>
      </Cartao>
    );
  }

  return (
    <Cartao>
      <ol className="list-decimal space-y-3 pl-5 text-sm">
        <li>
          Escaneie o QR code no app autenticador:
          {/* eslint-disable-next-line @next/next/no-img-element -- data URL gerada no cliente, nao ha o que otimizar */}
          <img src={iniciado.qrDataUrl} alt="QR code para o app autenticador" width={192} height={192} className="mt-2 rounded bg-white p-1" />
        </li>
        <li>
          Ou digite o segredo manualmente:
          <code className="mt-1 block break-all rounded bg-muted px-2 py-1 font-mono text-xs tracking-wider">{iniciado.segredo}</code>
          <details className="mt-1 text-xs text-muted-foreground">
            <summary className="cursor-pointer">Ver a URI otpauth://</summary>
            <code className="block break-all">{iniciado.uriOtpAuth}</code>
          </details>
        </li>
        <li>
          Digite o código que o app mostra:
          <form
            className="mt-2 flex flex-wrap items-center gap-2"
            onSubmit={(e) => {
              e.preventDefault();
              if (valido)
                confirmar.mutate(normalizarCodigo(codigo), {
                  onSuccess: (r) => despachar({ tipo: "mostrar", codigos: r.codigosRecuperacao, origem: "ativacao" }),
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
              aria-label="Código de 6 dígitos"
              aria-invalid={codigo !== "" && !valido}
              className="w-32 rounded-md border border-border bg-muted/40 px-2 py-1.5 font-mono tracking-widest"
            />
            <button
              type="submit"
              disabled={!valido || confirmar.isPending}
              className="rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-500 disabled:opacity-40"
            >
              {confirmar.isPending ? "Confirmando…" : "Confirmar"}
            </button>
          </form>
          {codigo !== "" && !valido && <p className="mt-1 text-xs text-muted-foreground">O código tem 6 dígitos.</p>}
          {confirmar.isError && <Erro>{confirmar.error.message}</Erro>}
        </li>
      </ol>
    </Cartao>
  );
}

function Cartao({ children }: { children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-border bg-card">
      <h2 className="border-b border-border px-4 py-2.5 font-medium">Verificação em duas etapas (2FA)</h2>
      <div className="px-4 py-3">{children}</div>
    </section>
  );
}

function Erro({ children }: { children: React.ReactNode }) {
  return (
    <p role="alert" className="mt-2 rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
      {children}
    </p>
  );
}
