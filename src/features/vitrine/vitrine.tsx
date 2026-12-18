"use client";

import Link from "next/link";
import { LinkLeve } from "@/components/link-leve";
import type { ReactNode } from "react";
import { Check, ChevronRight, Flame, LayoutList, Pin, TrendingUp, Trophy, Zap, type LucideIcon } from "lucide-react";
import { TAMANHO_ICONE, TRACO_ICONE } from "@/components/icones";
import { QuandoVisivel } from "@/components/quando-visivel";
import { Bandeira } from "@/components/bandeira";
import { BilheteFlutuante } from "@/features/bilhete/bilhete-flutuante";
import { useConta } from "@/features/conta/api";
import { contaBloqueada } from "@/features/conta/estado";
import { esporteDoJogo, type Esporte } from "@/features/jogos/agrupamento";
import { useJogos } from "@/features/jogos/api";
import { CartaoJogoRespiro } from "@/features/jogos/cartao-jogo-respiro";
import { EscudoLiga } from "@/features/jogos/escudo";
import { formatoOdd } from "@/lib/formatos";
import { useAuth } from "@/store/auth";
import { turbinadaDoBilhete, useBilhete } from "@/store/bilhete";
import { hrefLiga, pernasDaTurbinada, useEsportes, useLanding, useLigas, usePopulares, type ApostaPopular, type LigaDoCatalogo, type OfertaTurbinada } from "./api";
import { CartaoPopular } from "./apostas-populares";
import { Carrossel } from "./carrossel";
import { FaixaEsportes, MenuEsportes, ROTA_AO_VIVO } from "./menu-esportes";

const ID_DESTAQUE = "em-destaque";

/** Quantos jogos o destaque da landing traz (o resto vem por liga ou pela busca). */
export const MAXIMO_DESTAQUE = 6;

export const NOME_ESPORTE: Record<Esporte, string> = {
  futebol: "Futebol",
  basquete: "Basquete",
  "futebol-americano": "Futebol americano",
  tenis: "Tênis",
};

/**
 * Landing de um esporte (/futebol = home, /basquete, /futebol-americano, /tenis), publica: visitante ve tudo; apostar
 * exige login. NAO traz o board inteiro: ligas populares + (futebol) Odds Turbinadas + o destaque de jogos, vindos do
 * catalogo da vitrine (por ciclo do feed no backend). Os jogos completos ficam na pagina de cada liga (/liga/[id]) e na
 * busca do topo. Secoes abaixo da dobra (destaque, todas as ligas) so carregam quando entram em vista.
 */
export function Vitrine({ esporte = "futebol" }: { esporte?: Esporte }) {
  const usuario = useAuth((s) => (s.hidratado ? s.usuario : null));
  const clienteId = usuario?.clientId ?? null;
  // Sem cliente, useConta nao busca (enabled: false) e a conta conta como nao bloqueada.
  const bloqueada = contaBloqueada(useConta(clienteId).data);
  const contagens = useEsportes().data ?? null;
  const landing = useLanding(esporte);
  const ligas = landing.data?.ligasPopulares ?? [];
  const turbinadas = landing.data?.turbinadas ?? [];
  // Apostas populares: so na landing do futebol (a home).
  const populares = usePopulares(esporte === "futebol").data ?? [];
  const aoVivo = landing.data?.aoVivo ?? 0;
  const semJogos = landing.data?.quantidade === 0;
  const nome = NOME_ESPORTE[esporte];

  return (
    // Desktop: menu | conteudo. Abaixo de lg: uma coluna so, com os esportes numa faixa no topo. O
    // bilhete flutua no canto (BilheteFlutuante) e o saldo do cliente fica na barra do topo.
    <main className="grid w-full flex-1 lg:grid-cols-[68px_minmax(0,1fr)] xl:grid-cols-[230px_minmax(0,1fr)]">
      <MenuEsportes contagens={contagens} atual={esporte} />

      <div className="min-w-0 px-4 pt-4 pb-28 lg:px-5">
        <h1 className="sr-only">Dupla Chance: {nome}, jogos e odds por liga</h1>
        <FaixaEsportes contagens={contagens} atual={esporte} />
        {esporte === "futebol" && <Carrossel alvo={ID_DESTAQUE} />}

        {landing.isError && (
          <div className="mt-6 rounded-lg border border-bad-line bg-card p-4 text-sm">
            <p className="font-semibold text-bad-text">Não foi possível carregar {nome.toLowerCase()}.</p>
            <button
              type="button"
              onClick={() => landing.refetch()}
              className="mt-3 rounded-md border border-border bg-surface-2 px-3 py-1.5 text-xs font-semibold hover:border-text-faint"
            >
              Tentar de novo
            </button>
          </div>
        )}

        {semJogos ? (
          <p className="mt-6 rounded-lg border border-dashed border-line-soft px-4 py-11 text-center text-sm text-text-faint">
            <span className="font-semibold text-text-dim">{nome}: em breve.</span> Ainda não temos jogos deste esporte.
          </p>
        ) : (
          <>
            {ligas.length > 0 && (
              <>
                <TituloSecao icone={Trophy}>Ligas populares</TituloSecao>
                <ul aria-label="Ligas populares" className={`${FAIXA} gap-2.5 pb-1.5`}>
                  {ligas.map((l) => (
                    <li key={l.id} className="shrink-0">
                      <CartaoLiga liga={l} />
                    </li>
                  ))}
                </ul>
              </>
            )}

            {turbinadas.length > 0 && (
              <>
                <TituloSecao icone={Flame}>Odds turbinadas</TituloSecao>
                <div className={`${FAIXA} gap-3 pb-1.5`}>
                  {turbinadas.map((t) => (
                    <CartaoTurbinada key={t.id} oferta={t} bloqueada={bloqueada} />
                  ))}
                </div>
              </>
            )}

            <SecaoPopulares populares={populares} bloqueada={bloqueada} />

            {landing.data && <AvisoAoVivo aoVivo={aoVivo} />}

            <div id={ID_DESTAQUE} className="scroll-mt-[58px]">
              <TituloSecao icone={Pin}>Em destaque</TituloSecao>
              <QuandoVisivel altura={320}>
                <Destaque esporte={esporte} bloqueada={bloqueada} />
              </QuandoVisivel>
            </div>

            <TituloSecao icone={LayoutList}>Todas as ligas</TituloSecao>
            <QuandoVisivel altura={200}>
              <TodasAsLigas esporte={esporte} />
            </QuandoVisivel>
          </>
        )}
      </div>

      <BilheteFlutuante />
    </main>
  );
}

/** Trilho "Apostas populares": some quando nao ha nada (o backend completa com o destaque, entao e raro). */
export function SecaoPopulares({ populares, bloqueada }: { populares: readonly ApostaPopular[]; bloqueada: boolean }) {
  if (populares.length === 0) return null;
  return (
    <>
      <TituloSecao icone={TrendingUp}>Apostas populares</TituloSecao>
      <div className={`${FAIXA} gap-3 pb-1.5`}>
        {populares.map((p) => (
          <CartaoPopular key={p.selecao} aposta={p} bloqueada={bloqueada} />
        ))}
      </div>
    </>
  );
}

function AvisoAoVivo({ aoVivo }: { aoVivo: number }) {
  return (
    <p className="mt-6 flex items-center gap-2.5 rounded-lg border border-dashed border-line-soft px-4 py-2.5 text-corpo text-text-faint">
      {aoVivo > 0 ? (
        <>
          <span aria-hidden className="size-[7px] shrink-0 animate-pulse rounded-full bg-bad-fg" />
          <span>
            <Link href={ROTA_AO_VIVO} className="font-semibold text-text-dim underline-offset-4 hover:underline">
              {aoVivo === 1 ? "1 jogo ao vivo." : `${aoVivo} jogos ao vivo.`}
            </Link>{" "}
            As odds mudam em tempo real e os mercados suspendem a cada lance.
          </span>
        </>
      ) : (
        <>
          <span aria-hidden className="size-[7px] shrink-0 rounded-full bg-text-faint" />
          <span>
            <span className="font-semibold text-text-dim">Nenhum jogo ao vivo agora.</span> Os jogos aparecem aqui quando começam.
          </span>
        </>
      )}
    </p>
  );
}

/** Os jogos em destaque do esporte (regra do backend), em cards; so os precos desses jogos sao buscados. */
function Destaque({ esporte, bloqueada }: { esporte: Esporte; bloqueada: boolean }) {
  const { data, isPending, isError, refetch } = useJogos({ esporte, destaque: true, limite: MAXIMO_DESTAQUE });
  if (isPending) return <p className="text-sm text-text-dim">Carregando jogos…</p>;
  if (isError)
    return (
      <p className="text-sm text-bad-text">
        Não foi possível carregar os jogos.{" "}
        <button type="button" onClick={() => refetch()} className="font-semibold underline underline-offset-2">
          Tentar de novo
        </button>
      </p>
    );
  if (data.length === 0) return <p className="py-8 text-center text-sm text-text-faint">Nenhum jogo em destaque no momento.</p>;
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      {data.map((j) => (
        <CartaoJogoRespiro key={j.jogo} jogo={j} bloqueada={bloqueada} />
      ))}
    </div>
  );
}

/** Todas as ligas do esporte (com jogos), em lista: cada uma abre a pagina dela. */
function TodasAsLigas({ esporte }: { esporte: Esporte }) {
  const { data, isPending, isError } = useLigas(esporte);
  if (isPending) return <p className="text-sm text-text-dim">Carregando ligas…</p>;
  if (isError) return <p className="text-sm text-bad-text">Não foi possível carregar as ligas.</p>;
  if (data.length === 0) return <p className="py-8 text-center text-sm text-text-faint">Nenhuma liga no momento.</p>;
  return (
    <ul aria-label="Todas as ligas" className="grid grid-cols-1 gap-2 sm:grid-cols-2 xl:grid-cols-3">
      {data.map((l) => (
        <li key={l.id}>
          <LinkLeve
            href={hrefLiga(l.id)}
            className="flex min-h-12 items-center gap-3 rounded-lg border border-line-soft bg-card px-3 py-2 transition-colors hover:border-text-faint hover:bg-surface-2"
          >
            <span className="min-w-0 flex-1">
              <span className="block truncate text-sm font-semibold">{l.nome}</span>
              {l.pais && (
                <span className="mt-px flex items-center gap-1.5 text-xs text-text-faint">
                  <Bandeira pais={l.pais} />
                  {l.pais}
                </span>
              )}
            </span>
            <span className="rounded-full bg-surface-2 px-2 py-px text-mini font-semibold text-text-faint tabular-nums">{l.quantidade}</span>
            <ChevronRight aria-hidden size={16} className="shrink-0 text-text-faint" />
          </LinkLeve>
        </li>
      ))}
    </ul>
  );
}

// Faixa com rolagem horizontal sem barra (.chip-row / .hscroll).
const FAIXA = "flex overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

function TituloSecao({ id, icone: Icone, children }: { id?: string; icone: LucideIcon; children: ReactNode }) {
  return (
    <h2 id={id} className="titulo-secao mx-0.5 mt-6 mb-3 flex scroll-mt-[72px] flex-wrap items-center gap-x-2 gap-y-0.5">
      {/* .secth .ic do redesign: icone de linha laranja */}
      <Icone aria-hidden size={TAMANHO_ICONE} strokeWidth={TRACO_ICONE} className="shrink-0 text-primary" />
      {children}
    </h2>
  );
}

/** Liga em "Ligas populares": badge num circulo claro + nome, numa caixa fixa. Abre a pagina da liga. */
function CartaoLiga({ liga }: { liga: LigaDoCatalogo }) {
  return (
    <LinkLeve
      href={hrefLiga(liga.id)}
      title={`Ver os jogos de ${liga.nome}`}
      // Caixa FIXA (largura e altura): nome longo quebra em ate 2 linhas e trunca dentro dela; nenhum card mais largo.
      className="flex h-[108px] w-[104px] flex-col items-center gap-2 overflow-hidden rounded-lg border border-line-soft bg-card px-2 pt-3 pb-2.5 transition-colors hover:border-text-faint hover:bg-surface-2"
    >
      <EscudoLiga nome={liga.nome} logoUrl={liga.logoUrl} esporte={esporteDoJogo({ esporte: liga.esporte })} />
      <span className="line-clamp-2 w-full min-w-0 text-center text-xs leading-tight font-semibold break-words">{liga.nome}</span>
    </LinkLeve>
  );
}

/**
 * Odd Turbinada: combo same-game de UM jogo (pernas do modelo de gols), odd original riscada -> turbinada em destaque.
 * "Adicionar" troca o bilhete pelo bloco da oferta; o aceite honra enquanto o bilhete for exatamente ela e os precos
 * do book nao mudarem.
 */
function CartaoTurbinada({ oferta, bloqueada }: { oferta: OfertaTurbinada; bloqueada: boolean }) {
  const noBilhete = useBilhete((s) => turbinadaDoBilhete(s.selecoes) === oferta.id);
  const adicionarTurbinada = useBilhete((s) => s.adicionarTurbinada);

  return (
    <div className="relative flex w-[280px] shrink-0 flex-col overflow-hidden rounded-lg border border-gold bg-linear-160 from-surface-2 to-card p-4">
      <span className="absolute top-0 right-0 inline-flex items-center gap-1 rounded-bl-md bg-gold px-2.5 py-1 text-mini font-extrabold tracking-[0.03em] text-on-accent">
        <Zap aria-hidden size={12} strokeWidth={2.5} />
        TURBINADA
      </span>
      <p className="mb-1.5 truncate pr-24 text-corpo font-bold">{oferta.titulo}</p>
      <ul className="mb-1">
        {oferta.pernas.map((p) => (
          <li key={p.selecao} className="flex items-start gap-2 py-1 text-corpo">
            <Check aria-hidden size={14} strokeWidth={2.5} className="mt-0.5 shrink-0 text-green-ink" />
            <span className="min-w-0 truncate">
              {p.rotulo} <span className="text-mini text-text-faint">· {p.nomeMercado}</span>
            </span>
          </li>
        ))}
      </ul>
      <div className="mt-auto flex items-center gap-2 border-t border-line-soft pt-3">
        <span className="text-sm text-text-faint line-through tabular-nums" aria-label={`Odd original ${formatoOdd.format(oferta.oddOriginal)}`}>
          {formatoOdd.format(oferta.oddOriginal)}
        </span>
        <span className="font-heading text-2xl font-extrabold text-gold-ink tabular-nums" aria-label={`Odd turbinada ${formatoOdd.format(oferta.oddTurbinada)}`}>
          {formatoOdd.format(oferta.oddTurbinada)}
        </span>
        <button
          type="button"
          disabled={bloqueada || noBilhete}
          title={bloqueada ? "Conta bloqueada: procure seu gerente" : undefined}
          onClick={() => adicionarTurbinada(pernasDaTurbinada(oferta))}
          className="ml-auto min-h-10 rounded-md bg-gold px-3.5 py-2 text-corpo font-bold text-on-accent transition-colors hover:bg-gold-hover disabled:cursor-not-allowed disabled:opacity-60 sm:min-h-0"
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
    </div>
  );
}
