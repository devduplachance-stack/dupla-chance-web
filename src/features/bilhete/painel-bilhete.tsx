"use client";

import { useBilhete } from "@/store/bilhete";

const formatoOdd = new Intl.NumberFormat("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/**
 * Esqueleto do bilhete: mostra as selecoes, remove e alterna simples/multipla.
 * Ainda sem valor apostado e sem envio. A odd total aqui e so exibicao; quem decide e a casa.
 */
export function PainelBilhete() {
  const { selecoes, tipo, remover, definirTipo, limpar } = useBilhete();
  const oddTotal = selecoes.reduce((produto, s) => produto * s.odd, 1);

  return (
    <aside className="rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <h2 className="font-medium">Bilhete</h2>
        {selecoes.length > 0 && (
          <button onClick={limpar} className="text-xs text-muted-foreground hover:text-foreground">
            Limpar
          </button>
        )}
      </div>

      <div className="flex gap-1 border-b border-border p-2" role="tablist">
        {(["Simples", "Multipla"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tipo === t}
            onClick={() => definirTipo(t)}
            className={[
              "flex-1 rounded-md px-3 py-1.5 text-sm",
              tipo === t ? "bg-muted font-medium" : "text-muted-foreground hover:text-foreground",
            ].join(" ")}
          >
            {t === "Multipla" ? "Múltipla" : t}
          </button>
        ))}
      </div>

      {selecoes.length === 0 ? (
        <p className="px-4 py-6 text-center text-sm text-muted-foreground">Clique numa odd para adicionar.</p>
      ) : (
        <ul className="divide-y divide-border">
          {selecoes.map((s) => (
            <li key={s.selecao} className="flex items-start justify-between gap-3 px-4 py-2.5 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium">{s.rotulo}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {s.nomeMercado} · {s.descricaoJogo}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-semibold tabular-nums text-amber-300">{formatoOdd.format(s.odd)}</span>
                <button
                  onClick={() => remover(s.selecao)}
                  aria-label={`Remover ${s.rotulo}`}
                  className="text-muted-foreground hover:text-foreground"
                >
                  ×
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {tipo === "Multipla" && selecoes.length > 1 && (
        <div className="flex justify-between border-t border-border px-4 py-2.5 text-sm">
          <span className="text-muted-foreground">Odd total</span>
          <span className="font-mono font-semibold tabular-nums text-amber-300">{formatoOdd.format(oddTotal)}</span>
        </div>
      )}
    </aside>
  );
}
