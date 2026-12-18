"use client";

import { TrendingUp } from "lucide-react";
import { TRACO_ICONE } from "@/components/icones";
import { useBilhete } from "@/store/bilhete";
import { CartaoAposta } from "./aposta-sugerida";
import { contextoDaPopular, selecaoDaPopular, type ApostaPopular } from "./api";

/**
 * Cartao do trilho "Apostas populares" (home): uma selecao, no preco do book. "Adicionar" coloca a selecao no bilhete
 * como qualquer clique numa odd (entra no bloco same-game se o Criar aposta estiver ligado no jogo).
 */
export function CartaoPopular({ aposta, bloqueada }: { aposta: ApostaPopular; bloqueada: boolean }) {
  const noBilhete = useBilhete((s) => popularNoBilhete(s.selecoes, aposta));
  const alternarSelecao = useBilhete((s) => s.alternarSelecao);

  return (
    <CartaoAposta
      rotulo={`Aposta popular: ${aposta.descricaoJogo}`}
      className="flex w-[260px] shrink-0 flex-col"
      cabecalho={
        <>
          <TrendingUp aria-hidden size={14} strokeWidth={TRACO_ICONE} className="shrink-0 text-amber-ink" />
          <span className="min-w-0 truncate">{aposta.descricaoJogo}</span>
        </>
      }
      pernas={[aposta]}
      rodape={<p className="mb-1 text-mini text-text-faint">{contextoDaPopular(aposta)}</p>}
      odd={aposta.odd}
      noBilhete={noBilhete}
      bloqueada={bloqueada}
      onAdicionar={() => adicionarPopular(aposta, alternarSelecao)}
    />
  );
}

/** A selecao da aposta popular ja esta no bilhete. */
export function popularNoBilhete(selecoes: readonly { selecao: string }[], aposta: ApostaPopular): boolean {
  return selecoes.some((x) => x.selecao === aposta.selecao);
}

/** Clique em "Adicionar": entra no bilhete (o botao fica desabilitado enquanto ela ja esta la). */
export function adicionarPopular(
  aposta: ApostaPopular,
  alternarSelecao: (s: ReturnType<typeof selecaoDaPopular>) => void = useBilhete.getState().alternarSelecao,
) {
  if (popularNoBilhete(useBilhete.getState().selecoes, aposta)) return;
  alternarSelecao(selecaoDaPopular(aposta));
}
