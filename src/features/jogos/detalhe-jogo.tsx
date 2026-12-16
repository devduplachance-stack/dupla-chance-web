"use client";

import { useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, ChevronDown, MapPin, Trophy, Whistle, type LucideIcon } from "lucide-react";
import { Bandeira } from "@/components/bandeira";
import { BilheteFlutuante } from "@/features/bilhete/bilhete-flutuante";
import { CriarAposta } from "@/features/criar-aposta/criar-aposta";
import { podeCriarAposta } from "@/features/criar-aposta/regras";
import { useConta } from "@/features/conta/api";
import { contaBloqueada } from "@/features/conta/estado";
import { EstrelaFavorito } from "@/features/favoritos/estrela";
import { useAuth } from "@/store/auth";
import { useJogos, type Jogo, type Mercado } from "./api";
import { BotaoOdd } from "./botao-odd";
import { esporteDoJogo, semEscudo } from "./agrupamento";
import { Escudo, IconeEsporte } from "./escudo";
import { jogoAoVivo, SeloAoVivo } from "./ao-vivo";
import { itensMatchInfo, type ItemMatchInfo } from "./match-info";

/**
 * Detalhe do jogo (/jogo/[id], view "Detalhe do jogo" do redesign): cabecalho com liga e times, faixa
 * de match info e todos os mercados em grupos colapsaveis. Le do mesmo book da vitrine (sem chamada
 * nova). O bilhete flutua no canto.
 */
export function DetalheJogo({ id }: { id: string }) {
  const usuario = useAuth((s) => (s.hidratado ? s.usuario : null));
  const clienteId = usuario?.clientId ?? null;
  const bloqueada = contaBloqueada(useConta(clienteId).data);
  const { data, isPending, isError, refetch } = useJogos();
  const jogo = data?.find((j) => j.jogo === id);
  const [modo, setModo] = useState<"mercados" | "criar">("mercados");
  // Criar aposta: futebol, pre-jogo (ao vivo fica para depois). Se o jogo comecar, volta aos mercados.
  const criar = !!jogo && podeCriarAposta(jogo) && modo === "criar";

  return (
    <main className="w-full flex-1">
      <div className="mx-auto w-full max-w-[760px] min-w-0 px-4 pt-[14px] pb-28 lg:px-[18px]">
        <Link href="/" className="mb-1 inline-flex min-h-10 items-center gap-[7px] text-[13px] font-semibold text-text-dim hover:text-foreground">
          <ArrowLeft aria-hidden size={16} strokeWidth={2} />
          Voltar aos jogos
        </Link>

        {isPending ? (
          <p className="text-sm text-text-dim">Carregando jogo…</p>
        ) : isError ? (
          <div className="aviso aviso-bad">
            Não foi possível carregar o jogo.{" "}
            <button type="button" onClick={() => refetch()} className="font-semibold underline underline-offset-2">
              Tentar de novo
            </button>
          </div>
        ) : !jogo ? (
          <div className="cartao p-6 text-center">
            <h1 className="titulo-secao mb-1">Jogo não encontrado</h1>
            <p className="text-sm text-text-dim">Ele pode ter saído da lista. Volte aos jogos para ver os disponíveis.</p>
          </div>
        ) : (
          <>
            <CabecalhoJogo jogo={jogo} />
            {podeCriarAposta(jogo) && <SeletorModo modo={criar ? "criar" : "mercados"} onModo={setModo} />}
            {criar ? (
              <>
                <h2 className="sr-only">Criar aposta</h2>
                <CriarAposta jogo={jogo} bloqueada={bloqueada} />
              </>
            ) : (
              <>
                <h2 className="sr-only">Mercados</h2>
                {jogo.mercados.map((m) => (
                  <GrupoMercado key={m.mercado} jogo={jogo} mercado={m} bloqueada={bloqueada} />
                ))}
              </>
            )}
          </>
        )}
      </div>

      <BilheteFlutuante />
    </main>
  );
}

/** Alterna entre os mercados (bilhete simples/multipla) e o Criar aposta (combo do mesmo jogo). */
function SeletorModo({ modo, onModo }: { modo: "mercados" | "criar"; onModo: (m: "mercados" | "criar") => void }) {
  const opcoes = [
    ["mercados", "Mercados"],
    ["criar", "Criar aposta"],
  ] as const;
  return (
    <div role="group" aria-label="Modo" className="mb-3 grid grid-cols-2 gap-1 rounded-[11px] bg-surface-2 p-1">
      {opcoes.map(([valor, rotulo]) => (
        <button
          key={valor}
          type="button"
          aria-pressed={modo === valor}
          onClick={() => onModo(valor)}
          className={`rounded-lg py-2 text-[13.5px] font-bold transition-colors ${
            modo === valor ? "bg-primary text-primary-foreground" : "text-text-dim hover:text-foreground"
          }`}
        >
          {rotulo}
        </button>
      ))}
    </div>
  );
}

/** .match: liga + pais, os dois times com escudo, estrela, e a faixa .info. */
function CabecalhoJogo({ jogo }: { jogo: Jogo }) {
  const descricao = `${jogo.mandante} x ${jogo.visitante}`;
  const info = itensMatchInfo(jogo);
  const comEscudo = !semEscudo(esporteDoJogo(jogo)); // tenis: jogadores, sem escudo

  return (
    <section aria-label="Informações do jogo" className="cartao mb-4 overflow-hidden">
      {(jogo.liga || jogo.pais) && (
        <div className="flex items-center gap-2.5 border-b border-line-soft px-[18px] py-2.5">
          {comEscudo ? (
            <Escudo nome={jogo.liga ?? jogo.pais ?? null} logoUrl={jogo.ligaLogoUrl} className="size-[30px] rounded-lg text-[11px] text-amber-ink" />
          ) : (
            <IconeEsporte className="size-[30px] rounded-lg" tamanho={16} />
          )}
          <div className="min-w-0">
            {jogo.liga && <p className="truncate text-[13px] leading-tight font-bold">{jogo.liga}</p>}
            {jogo.pais && (
              <p className="flex items-center gap-[5px] text-[11.5px] text-text-faint">
                <Bandeira pais={jogo.pais} />
                {jogo.pais}
              </p>
            )}
          </div>
          {jogoAoVivo(jogo) && <SeloAoVivo className="ml-auto" />}
        </div>
      )}

      <div className="flex items-center gap-4 border-b border-line-soft p-[18px]">
        <h1 className="flex flex-1 items-center justify-center gap-[18px] text-center">
          <Time nome={jogo.mandante} logoUrl={jogo.mandanteLogoUrl} comEscudo={comEscudo} />
          <span className="font-heading text-xl font-extrabold text-text-faint italic">
            <span aria-hidden>x</span>
            <span className="sr-only"> contra </span>
          </span>
          <Time nome={jogo.visitante} logoUrl={jogo.visitanteLogoUrl} comEscudo={comEscudo} />
        </h1>
        <EstrelaFavorito tipo="jogo" id={jogo.jogo} rotulo={descricao} tamanho={22} />
      </div>

      {info.length > 0 && (
        <ul className="flex flex-wrap gap-x-[22px] gap-y-2 bg-surface-2 px-[18px] py-[13px]">
          {info.map((i) => (
            <ItemInfo key={i.tipo} item={i} />
          ))}
        </ul>
      )}
    </section>
  );
}

function Time({ nome, logoUrl, comEscudo }: { nome: string; logoUrl: string | null | undefined; comEscudo: boolean }) {
  return (
    <span className="flex min-w-0 flex-1 flex-col items-center gap-2">
      {comEscudo && <Escudo nome={nome} logoUrl={logoUrl} className="size-[46px] rounded-xl text-[15px] text-text-dim" />}
      <span className="max-w-full text-[15px] font-bold break-words">{nome}</span>
    </span>
  );
}

const ICONES_INFO: Record<ItemMatchInfo["tipo"], LucideIcon> = {
  data: CalendarDays,
  local: MapPin,
  arbitro: Whistle,
  rodada: Trophy,
};

function ItemInfo({ item }: { item: ItemMatchInfo }) {
  const Icone = ICONES_INFO[item.tipo];
  let conteudo: ReactNode;
  if (item.tipo === "arbitro")
    conteudo = (
      <>
        Árbitro: <b className="font-semibold text-foreground">{item.destaque}</b>
        {item.resto && ` (${item.resto})`}
      </>
    );
  else
    conteudo = (
      <>
        <b className={`font-semibold text-foreground ${item.tipo === "data" ? "capitalize" : ""}`}>{item.destaque}</b>
        {item.resto && ` · ${item.resto}`}
      </>
    );

  return (
    <li className="flex items-center gap-2 text-[12.5px] text-text-dim">
      <Icone aria-hidden size={15} strokeWidth={2} className="shrink-0 text-text-faint" />
      <span>{conteudo}</span>
    </li>
  );
}

/** .mgroup: titulo do mercado e as selecoes em botoes largos; abre e fecha (aberto por padrao). */
function GrupoMercado({ jogo, mercado, bloqueada }: { jogo: Jogo; mercado: Mercado; bloqueada: boolean }) {
  // Celular: uma selecao por linha (rotulo inteiro, nada corta: "Empate ou Corinthians", "Menos de 2.5").
  // A partir de sm, 2 ou 3 colunas.
  const colunas = mercado.selecoes.length === 2 ? "grid-cols-1 sm:grid-cols-2" : "grid-cols-1 sm:grid-cols-3";
  return (
    <details open className="group cartao mb-3 overflow-hidden">
      <summary className="flex cursor-pointer list-none items-center gap-2.5 px-4 py-[13px] select-none [&::-webkit-details-marker]:hidden">
        <h3 className="titulo-secao text-base">{mercado.nome}</h3>
        {!mercado.aberto && <span className="pill pill-neutral">Fechado</span>}
        <ChevronDown
          aria-hidden
          size={18}
          strokeWidth={2}
          className="ml-auto shrink-0 text-text-faint transition-transform group-open:rotate-180"
        />
      </summary>
      <div className={`grid gap-2 px-4 pb-4 ${colunas}`}>
        {mercado.selecoes.map((s) => (
          <BotaoOdd key={s.selecao} jogo={jogo} mercado={mercado} selecao={s} bloqueada={bloqueada} variante="larga" />
        ))}
      </div>
    </details>
  );
}
