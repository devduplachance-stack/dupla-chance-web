"use client";

import type { ReactNode } from "react";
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
    <CartaoAposta
      rotulo="Aposta sugerida"
      cabecalho={
        <>
          <Sparkles aria-hidden size={14} strokeWidth={TRACO_ICONE} className="shrink-0 text-amber-ink" />
          Aposta sugerida
        </>
      }
      pernas={oferta.pernas}
      odd={oferta.oddTurbinada}
      noBilhete={noBilhete}
      bloqueada={bloqueada}
      onAdicionar={() => adicionarTurbinada(pernasDaTurbinada(oferta))}
    />
  );
}

/**
 * Cartao de aposta da vitrine (aposta sugerida do jogo, apostas populares da home): cabecalho, pernas
 * (rotulo · mercado), a odd e o botao "Adicionar" ("No bilhete" quando ja esta). Sem estado proprio: quem usa decide
 * o que entra no bilhete.
 */
export function CartaoAposta({
  rotulo,
  cabecalho,
  pernas,
  odd,
  noBilhete,
  bloqueada,
  onAdicionar,
  rodape,
  className = "",
}: {
  rotulo: string;
  cabecalho: ReactNode;
  pernas: readonly { selecao: string; rotulo: string; nomeMercado: string }[];
  odd: number;
  noBilhete: boolean;
  bloqueada: boolean;
  onAdicionar: () => void;
  rodape?: ReactNode;
  className?: string;
}) {
  return (
    <section aria-label={rotulo} className={`rounded-2xl border border-line-soft bg-card p-4 ${className}`.trim()}>
      <p className="mb-2 flex items-center gap-2 text-xs font-bold">{cabecalho}</p>
      <ul className="mb-1">
        {pernas.map((p) => (
          <li key={p.selecao} className="flex items-start gap-2 py-1 text-corpo">
            <Check aria-hidden size={14} strokeWidth={2.5} className="mt-0.5 shrink-0 text-green-ink" />
            <span className="min-w-0">
              <span className="font-semibold">{p.rotulo}</span> <span className="text-mini text-text-faint">· {p.nomeMercado}</span>
            </span>
          </li>
        ))}
      </ul>
      {rodape}
      <div className="mt-2 flex items-center border-t border-line-soft pt-3">
        <span className="font-heading text-2xl font-extrabold tabular-nums">{formatoOdd.format(odd)}</span>
        <button
          type="button"
          disabled={bloqueada || noBilhete}
          title={bloqueada ? "Conta bloqueada: procure seu gerente" : undefined}
          onClick={onAdicionar}
          className="ml-auto min-h-10 rounded-md bg-primary px-3.5 py-2 text-corpo font-bold text-primary-foreground transition-colors hover:bg-orange-deep disabled:cursor-not-allowed disabled:bg-surface-3 disabled:text-text-faint sm:min-h-0"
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
