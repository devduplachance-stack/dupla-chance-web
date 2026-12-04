"use client";

import { formatoOdd } from "@/lib/formatos";
import { useBilhete } from "@/store/bilhete";
import { oddClicavel, type Jogo, type Mercado, type Selecao } from "./api";

/**
 * Botao de odd (.odd do prototipo): rotulo pequeno em cima, odd em destaque embaixo. Clicar poe ou
 * tira a selecao do bilhete, com o mesmo payload de sempre. `rotulo` so muda o texto do botao (ex.:
 * "Casa" no card denso); o bilhete recebe o rotulo completo da selecao.
 */
export function BotaoOdd({
  jogo,
  mercado,
  selecao: s,
  bloqueada,
  rotulo = s.rotulo,
  variante = "densa",
  className = "",
}: {
  jogo: Jogo;
  mercado: Mercado;
  selecao: Selecao;
  bloqueada: boolean;
  rotulo?: string;
  /** densa: .odd (rotulo em cima, odd embaixo), nos cards. larga: .oddwide (lado a lado), no detalhe. */
  variante?: "densa" | "larga";
  className?: string;
}) {
  const selecionada = useBilhete((st) => st.selecoes.some((x) => x.selecao === s.selecao));
  const alternarSelecao = useBilhete((st) => st.alternarSelecao);
  const disponivel = oddClicavel(s, mercado.aberto, bloqueada);

  return (
    <button
      type="button"
      disabled={!disponivel}
      title={bloqueada ? "Conta bloqueada: procure seu gerente" : `${s.rotulo} · ${mercado.nome}`}
      aria-pressed={selecionada}
      onClick={(e) => {
        // Dentro de um card clicavel: apostar nao abre o jogo.
        e.preventDefault();
        e.stopPropagation();
        alternarSelecao({
          jogo: jogo.jogo,
          mercado: mercado.mercado,
          selecao: s.selecao,
          odd: s.odd!,
          versao: s.versao ?? 0,
          descricaoJogo: `${jogo.mandante} x ${jogo.visitante}`,
          nomeMercado: mercado.nome,
          rotulo: s.rotulo,
        });
      }}
      className={[
        "group/odd flex min-w-0 rounded-[10px] border transition-[transform,background-color,border-color] duration-150",
        variante === "larga"
          ? "h-12 items-center justify-between gap-2.5 px-3.5 active:scale-[0.98]"
          : "h-[50px] flex-col items-center justify-center gap-px px-2.5 active:scale-95",
        "disabled:cursor-not-allowed disabled:border-line-soft disabled:bg-card disabled:active:scale-100",
        selecionada ? "border-primary bg-primary text-primary-foreground" : "border-line-soft bg-surface-2 hover:border-primary",
        className,
      ].join(" ")}
    >
      <span
        className={[
          "max-w-full truncate",
          variante === "larga" ? "text-[12.5px]" : "text-[10px] font-semibold",
          selecionada ? (variante === "larga" ? "text-white" : "text-white/80") : variante === "larga" ? "text-text-dim" : "text-text-faint",
        ].join(" ")}
      >
        {rotulo}
      </span>
      <span className="text-[15px] font-bold tabular-nums group-disabled/odd:text-text-faint">
        {s.odd !== null ? formatoOdd.format(s.odd) : "–"}
      </span>
    </button>
  );
}
