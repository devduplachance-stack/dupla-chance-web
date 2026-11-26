"use client";

import { useState } from "react";
import { useAuth } from "@/store/auth";
import { AVISO_EXIBICAO_UNICA, podeContinuar, textoDosCodigos, type AcaoPainelCodigos, type EstadoPainelCodigos } from "./codigos";

/**
 * Exibicao UNICA dos codigos de recuperacao: aviso forte, copiar, baixar .txt e a confirmacao
 * "guardei meus códigos", sem a qual nao da para continuar. Ao continuar, os codigos somem do estado.
 */
export function PainelCodigos({
  estado,
  despachar,
}: {
  estado: Extract<EstadoPainelCodigos, { tipo: "mostrando" }>;
  despachar: (acao: AcaoPainelCodigos) => void;
}) {
  const conta = useAuth((s) => s.usuario?.email ?? null);
  const [copiado, setCopiado] = useState(false);

  function baixar() {
    const blob = new Blob([textoDosCodigos(estado.codigos, conta, new Date())], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = "dupla-chance-codigos-recuperacao.txt";
    a.click();
    URL.revokeObjectURL(url);
  }

  async function copiar() {
    await navigator.clipboard.writeText(estado.codigos.join("\n"));
    setCopiado(true);
  }

  return (
    <div className="space-y-3">
      <div role="alert" className="rounded-md border border-amber-500/50 bg-amber-500/10 px-3 py-2 text-sm text-amber-100">
        <p className="font-semibold">{AVISO_EXIBICAO_UNICA}</p>
        <p className="mt-1 text-xs">
          Cada código vale uma vez, no lugar do código do app, se você perder o celular.
          {estado.origem === "regeneracao" && " Os códigos antigos deixaram de valer."}
        </p>
      </div>

      <ol className="grid grid-cols-2 gap-x-6 gap-y-1 rounded-md bg-muted px-4 py-3 font-mono text-sm tracking-wider">
        {estado.codigos.map((c) => (
          <li key={c}>{c}</li>
        ))}
      </ol>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={copiar} className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted">
          {copiado ? "Copiado" : "Copiar"}
        </button>
        <button type="button" onClick={baixar} className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted">
          Baixar .txt
        </button>
      </div>

      <label className="flex items-center gap-2 text-sm">
        <input
          type="checkbox"
          checked={estado.guardei}
          onChange={(e) => despachar({ tipo: "marcar-guardei", guardei: e.target.checked })}
        />
        Guardei meus códigos em lugar seguro
      </label>

      <button
        type="button"
        onClick={() => despachar({ tipo: "continuar" })}
        disabled={!podeContinuar(estado)}
        className="rounded-md bg-emerald-600 px-3 py-1.5 text-sm font-medium text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
      >
        Continuar
      </button>
    </div>
  );
}
