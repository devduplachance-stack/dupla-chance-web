"use client";

import { formatoOdd } from "@/lib/formatos";
import { dicaForaDoBloco } from "@/features/criar-aposta/regras";
import { useBilhete } from "@/store/bilhete";
import { oddClicavel, type Jogo, type Mercado, type Selecao } from "./api";
import { classeRealce, classeRealceTexto, classeSeta, setaRealce, useRealceOdd } from "./realce-odd";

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
  acimaDoLimite = false,
}: {
  jogo: Jogo;
  mercado: Mercado;
  selecao: Selecao;
  bloqueada: boolean;
  rotulo?: string;
  /**
   * densa: .odd (rotulo em cima, odd embaixo), nos cards. larga: .oddwide (lado a lado), no detalhe.
   * adaptavel: densa no celular (3 colunas estreitas nao cabem rotulo + odd lado a lado), larga a partir de sm.
   */
  variante?: "densa" | "larga" | "adaptavel";
  className?: string;
  /** Odd acima da maxima por selecao da casa: aparece (cinza), mas nao e clicavel, porque o aceite recusaria. */
  acimaDoLimite?: boolean;
}) {
  const selecionada = useBilhete((st) => st.selecoes.some((x) => x.selecao === s.selecao));
  const alternarSelecao = useBilhete((st) => st.alternarSelecao);
  // "Criar aposta" ligado no jogo: so os mercados cobertos pelo bloco same-game (escanteios, cartoes, props etc.
  // seguem como simples: desligue o Criar aposta para aposta-los).
  const criarAposta = useBilhete((st) => st.criarAposta[jogo.jogo] === true);
  const foraDoBloco = dicaForaDoBloco(criarAposta, jogo.jogo, mercado.mercado);
  const disponivel = oddClicavel(s, mercado.aberto, bloqueada) && !foraDoBloco && !acimaDoLimite;
  // Tempo real: a odd mudou (SSE) -> realce verde/vermelho por ~1s. Mercado suspenso: desabilita na hora.
  const realce = useRealceOdd(s.odd);

  return (
    <button
      type="button"
      disabled={!disponivel}
      title={
        bloqueada
          ? "Conta bloqueada: procure seu gerente"
          : acimaDoLimite
            ? "acima do limite da casa"
            : foraDoBloco
            ? foraDoBloco
            : `${s.rotulo} · ${mercado.nome}`
      }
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
        "group/odd relative flex min-w-0 rounded-md border transition-[transform,background-color,border-color] duration-150",
        variante === "larga"
          ? "h-12 items-center justify-between gap-2.5 px-3.5 active:scale-[0.98]"
          : variante === "adaptavel"
            ? "h-[50px] flex-col items-center justify-center gap-px px-2.5 active:scale-95 sm:h-11 sm:flex-row sm:justify-between sm:gap-2.5 sm:px-3 sm:active:scale-[0.98]"
            : "h-[50px] flex-col items-center justify-center gap-px px-2.5 active:scale-95",
        "disabled:cursor-not-allowed disabled:border-line-soft disabled:bg-card disabled:active:scale-100",
        selecionada ? "border-primary bg-primary text-primary-foreground" : "border-line-soft bg-surface-2 hover:border-primary",
        className,
      ].join(" ")}
    >
      <span
        className={[
          "max-w-full truncate",
          { larga: "text-corpo", densa: "text-micro font-semibold", adaptavel: "text-micro font-semibold sm:text-corpo sm:font-normal" }[variante],
          selecionada
            ? { larga: "text-white", densa: "text-white/80", adaptavel: "text-white/80 sm:text-white" }[variante]
            : { larga: "text-text-dim", densa: "text-text-faint", adaptavel: "text-text-faint sm:text-text-dim" }[variante],
        ].join(" ")}
      >
        {rotulo}
      </span>
      <span
        key={realce.n}
        className={`text-destaque font-bold tabular-nums group-disabled/odd:text-text-faint ${classeRealceTexto(realce.direcao)}`}
      >
        {s.odd !== null ? formatoOdd.format(s.odd) : "–"}
      </span>
      {realce.direcao && (
        <span
          key={`seta-${realce.n}`}
          aria-hidden
          data-seta-odd={realce.direcao}
          className={`pointer-events-none absolute top-0.5 right-1 text-[9px] leading-none ${classeSeta(realce.direcao)}`}
        >
          {setaRealce(realce.direcao)}
        </span>
      )}
      {realce.direcao && (
        <span
          key={`realce-${realce.n}`}
          aria-hidden
          className={`pointer-events-none absolute -inset-px rounded-md ${classeRealce(realce.direcao)}`}
        />
      )}
    </button>
  );
}
