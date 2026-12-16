"use client";

import { Check, Sparkles } from "lucide-react";
import { TRACO_ICONE } from "@/components/icones";
import { useVisivel } from "@/components/quando-visivel";
import { formatoOdd } from "@/lib/formatos";
import { useBilhete } from "@/store/bilhete";
import { pernasDaTurbinada, useSugerida } from "./api";

/**
 * Aposta sugerida do jogo (GET /api/vitrine/jogos/{jogo}/sugerida): combo same-game long-shot daquele jogo, montado
 * pelo modelo, no preco NORMAL do Criar aposta (sem boost, sem riscado). "Adicionar" troca o bilhete pelas pernas como
 * um bloco same-game comum (a casa cota de novo e da a mesma odd). Sem sugestao (204): nada aparece.
 * Lazy: so busca quando o lugar do card entra em vista (a copia escondida pelo layout, display: none, nunca busca).
 */
export function ApostaSugerida({ jogo, bloqueada }: { jogo: string; bloqueada: boolean }) {
  const [ref, visivel] = useVisivel<HTMLDivElement>();
  return (
    <div ref={ref}>
      <CartaoSugerida jogo={jogo} bloqueada={bloqueada} carregar={visivel} />
    </div>
  );
}

function CartaoSugerida({ jogo, bloqueada, carregar }: { jogo: string; bloqueada: boolean; carregar: boolean }) {
  const { data: oferta } = useSugerida(jogo, carregar);
  // No bilhete = o bilhete e exatamente as pernas da sugestao.
  const noBilhete = useBilhete(
    (s) => oferta != null && s.selecoes.length === oferta.pernas.length && oferta.pernas.every((p) => s.selecoes.some((x) => x.selecao === p.selecao)),
  );
  const adicionarTurbinada = useBilhete((s) => s.adicionarTurbinada);
  if (!oferta) return null;

  return (
    <section aria-label="Aposta sugerida" className="rounded-2xl border border-line-soft bg-card p-[14px]">
      <p className="mb-2 flex items-center gap-[7px] text-[12px] font-bold">
        <Sparkles aria-hidden size={14} strokeWidth={TRACO_ICONE} className="shrink-0 text-amber-ink" />
        Aposta sugerida
      </p>
      <ul className="mb-1">
        {oferta.pernas.map((p) => (
          <li key={p.selecao} className="flex items-start gap-[7px] py-[3px] text-[12.5px]">
            <Check aria-hidden size={14} strokeWidth={2.5} className="mt-0.5 shrink-0 text-green-ink" />
            <span className="min-w-0">
              <span className="font-semibold">{p.rotulo}</span> <span className="text-[11px] text-text-faint">· {p.nomeMercado}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-2 flex items-center border-t border-line-soft pt-[11px]">
        <span className="font-heading text-[22px] font-extrabold tabular-nums">{formatoOdd.format(oferta.oddTurbinada)}</span>
        <button
          type="button"
          disabled={bloqueada || noBilhete}
          title={bloqueada ? "Conta bloqueada: procure seu gerente" : undefined}
          onClick={() => adicionarTurbinada(pernasDaTurbinada(oferta))}
          className="ml-auto min-h-10 rounded-[9px] bg-primary px-3.5 py-2 text-[13px] font-bold text-primary-foreground transition-colors hover:bg-orange-deep disabled:cursor-not-allowed disabled:bg-surface-3 disabled:text-text-faint sm:min-h-0"
        >
          {noBilhete ? (
            <span className="inline-flex items-center gap-1">
              No bilhete <Check aria-hidden size={14} strokeWidth={2.5} />
            </span>
          ) : (
            "Adicionar"
          )}
        </button>
      </div>
    </section>
  );
}
