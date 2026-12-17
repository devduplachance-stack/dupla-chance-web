"use client";

import { useBilhetes } from "@/features/bilhetes/api";
import { maisRecentesPrimeiro, STATUS_ABERTO } from "@/features/bilhetes/apresentacao";
import { ListaSelecoes, ResumoBilhete } from "@/features/bilhetes/componentes";
import { BotaoCashout } from "@/features/cashout/botao-cashout";
import type { BilheteResposta } from "@/lib/api/tipos";

/** Bilhetes abertos com alguma selecao do jogo (o cashout ao vivo deles usa a odd ao vivo). */
export function apostasAbertasDoJogo<B extends Pick<BilheteResposta, "status" | "selecoes">>(
  bilhetes: readonly B[],
  jogo: string,
): B[] {
  return bilhetes.filter((b) => b.status === STATUS_ABERTO && b.selecoes.some((s) => s.jogo === jogo));
}

/**
 * "Suas apostas neste jogo" (detalhe de um jogo ao vivo, cliente logado): as apostas abertas com selecao do jogo, cada
 * uma com o "Encerrar por R$ X". Com perna ao vivo o cashout espera o atraso de aceite antes de pagar (como a aposta).
 * Sem aposta aberta no jogo: nada.
 */
export function ApostasNoJogo({ jogo }: { jogo: string }) {
  const bilhetes = useBilhetes({ status: STATUS_ABERTO });
  const doJogo = apostasAbertasDoJogo(bilhetes.data ?? [], jogo);
  if (doJogo.length === 0) return null;
  return (
    <section aria-label="Suas apostas neste jogo" className="mb-4 space-y-2">
      <h2 className="titulo-secao text-base">Suas apostas neste jogo</h2>
      <ul className="space-y-2">
        {maisRecentesPrimeiro(doJogo).map((b) => (
          <li key={b.id} className="cartao space-y-2.5 px-4 py-3">
            <ResumoBilhete bilhete={b} />
            <ListaSelecoes bilhete={b} />
            <BotaoCashout bilhete={b} />
          </li>
        ))}
      </ul>
    </section>
  );
}
