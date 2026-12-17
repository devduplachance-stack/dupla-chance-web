"use client";

import { LinkLeve } from "@/components/link-leve";
import { Bandeira } from "@/components/bandeira";
import { EstrelaFavorito } from "@/features/favoritos/estrela";
import { jogoAoVivo, PlacarAoVivo, SeloAoVivo } from "./ao-vivo";
import { esporteDoJogo, mercadoPrincipal, rotuloCurto } from "./agrupamento";
import type { Jogo } from "./api";
import { BotaoOdd } from "./botao-odd";
import { formatoData, hrefJogo } from "./lista-jogos";

/**
 * Card com respiro (.evb, variacao B do redesign), para destaques: liga, horario, times e estrela em
 * cima; as odds do mercado principal numa faixa embaixo. O card inteiro abre o detalhe (link esticado);
 * odds e estrela ficam por cima e nao navegam.
 */
export function CartaoJogoRespiro({ jogo, bloqueada }: { jogo: Jogo; bloqueada: boolean }) {
  const principal = mercadoPrincipal(jogo);
  const descricao = `${jogo.mandante} x ${jogo.visitante}`;
  const colunas = principal?.selecoes.length === 2 ? "grid-cols-2" : "grid-cols-3";

  return (
    <article className="cartao relative min-w-0 px-4 py-3 transition-colors hover:bg-surface-2">
      {(jogo.liga || jogo.pais) && (
        <p className="mb-1.5 flex items-center gap-1.5 truncate text-mini text-text-faint">
          <Bandeira pais={jogo.pais ?? null} />
          {jogo.liga ?? jogo.pais}
        </p>
      )}
      <div className="mb-2 flex items-center gap-2.5">
        {jogoAoVivo(jogo) ? (
          <span className="flex min-w-[78px] shrink-0 items-center gap-2">
            <SeloAoVivo />
            <PlacarAoVivo aoVivo={jogo.aoVivo} comRelogio={esporteDoJogo(jogo) === "futebol"} />
          </span>
        ) : (
          <span className="min-w-[78px] shrink-0 text-mini capitalize text-text-dim">
            {formatoData.format(new Date(jogo.inicio))}
          </span>
        )}
        <LinkLeve
          href={hrefJogo(jogo.jogo)}
          aria-label={`${descricao}: ver todos os mercados`}
          className="min-w-0 truncate rounded-md text-sm font-semibold after:absolute after:inset-0 after:content-['']"
        >
          {jogo.mandante} <span className="mx-1 font-medium text-text-faint">x</span> {jogo.visitante}
        </LinkLeve>
        <EstrelaFavorito tipo="jogo" id={jogo.jogo} rotulo={descricao} className="relative z-10 ml-auto" />
      </div>
      {principal && (
        <div className={`relative z-10 grid gap-2 ${colunas}`}>
          {principal.selecoes.map((s) => (
            <BotaoOdd
              key={s.selecao}
              jogo={jogo}
              mercado={principal}
              selecao={s}
              bloqueada={bloqueada}
              rotulo={rotuloCurto(principal, s)}
              variante="adaptavel"
            />
          ))}
        </div>
      )}
    </article>
  );
}
