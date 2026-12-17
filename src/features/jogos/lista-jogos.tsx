"use client";

import { LinkLeve } from "@/components/link-leve";
import type { ReactNode } from "react";
import { ChevronRight, Clock } from "lucide-react";
import { Bandeira } from "@/components/bandeira";
import { EstrelaFavorito } from "@/features/favoritos/estrela";
import { useConta } from "@/features/conta/api";
import { contaBloqueada } from "@/features/conta/estado";
import { ApiError } from "@/lib/api/client";
import { useAuth } from "@/store/auth";
import { agruparPorLiga, esporteDoJogo, mercadoPrincipal, rotuloCurto, semEscudo, type GrupoLiga } from "./agrupamento";
import { jogoAoVivo, PlacarAoVivo, SeloAoVivo } from "./ao-vivo";
import { useJogos, type FiltroJogos, type Jogo } from "./api";
import { BotaoOdd } from "./botao-odd";
import { EscudoTime, EscudoLiga } from "./escudo";

export const formatoData = new Intl.DateTimeFormat("pt-BR", {
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});

/** Rota de detalhe de um jogo. */
export function hrefJogo(id: string) {
  return `/jogo/${encodeURIComponent(id)}`;
}

/**
 * Jogos agrupados por pais + liga (.league do redesign), cada jogo num card denso com o mercado principal.
 * `consulta`: o que buscar no /precos (liga, jogos, pagina; sem ela, o book inteiro). `filtro` (opcional): so os jogos
 * que passam nele; `maximo`: mostra so os primeiros (a pagina pede um a mais para saber se ha "Mostrar mais");
 * `vazio`: texto (ou bloco pronto) quando nada passa.
 */
export function ListaJogos({
  consulta,
  filtro,
  maximo,
  vazio = "Nenhum jogo no momento.",
}: { consulta?: FiltroJogos; filtro?: (jogo: Jogo) => boolean; maximo?: number; vazio?: ReactNode } = {}) {
  // Trocar de pagina (consulta nova) segura a lista atual ate a nova chegar.
  const { data, isPending, isError, error, refetch } = useJogos(consulta, { manterAnterior: true });
  // Conta bloqueada (so cliente tem conta): as odds ficam desabilitadas, alem do aviso no painel.
  const clienteId = useAuth((s) => s.usuario?.clientId ?? null);
  const bloqueada = contaBloqueada(useConta(clienteId).data);

  if (isPending) {
    return <p className="text-sm text-text-dim">Carregando jogos…</p>;
  }

  if (isError) {
    const detalhe = error instanceof ApiError ? `${error.status}: ${error.message}` : error.message;
    return (
      <div className="rounded-lg border border-bad-line bg-card p-4 text-sm">
        <p className="font-semibold text-bad-text">Não foi possível carregar os jogos.</p>
        <p className="mt-1 text-xs text-text-dim">{detalhe}</p>
        <button
          onClick={() => refetch()}
          className="mt-3 rounded-md border border-border bg-surface-2 px-3 py-1.5 text-xs font-semibold hover:border-text-faint"
        >
          Tentar de novo
        </button>
      </div>
    );
  }

  const filtrados = filtro ? data.filter(filtro) : data;
  const visiveis = maximo != null ? filtrados.slice(0, maximo) : filtrados;
  if (visiveis.length === 0) {
    return typeof vazio === "string" ? <p className="py-11 text-center text-sm text-text-faint">{vazio}</p> : vazio;
  }

  return (
    <div className="space-y-3.5">
      {agruparPorLiga(visiveis).map((g) => (
        <GrupoDeLiga key={g.chave} grupo={g} bloqueada={bloqueada} />
      ))}
    </div>
  );
}

function GrupoDeLiga({ grupo, bloqueada }: { grupo: GrupoLiga; bloqueada: boolean }) {
  const nome = grupo.liga ?? "Outros jogos";
  return (
    // data-grupo-liga + tabIndex: alvo do "Ligas populares" da vitrine (rola ate aqui e foca o grupo).
    // data-esporte: alvo do menu de esportes (o primeiro grupo do esporte).
    <section
      aria-label={nome}
      data-grupo-liga={grupo.chave}
      data-esporte={grupo.esporte}
      tabIndex={-1}
      className="scroll-mt-[72px] overflow-hidden rounded-lg border border-line-soft bg-card outline-none focus-visible:ring-2 focus-visible:ring-primary"
    >
      <header className="flex items-center gap-3 border-b border-line-soft px-4 py-3">
        <EscudoLiga nome={grupo.liga} logoUrl={grupo.logoUrl} esporte={grupo.esporte} />
        <div className="min-w-0">
          <h3 className="truncate text-destaque leading-tight font-bold">{nome}</h3>
          {grupo.pais && (
            <p className="mt-px flex items-center gap-1.5 text-xs text-text-faint">
              <Bandeira pais={grupo.pais} />
              {grupo.pais}
            </p>
          )}
        </div>
        {grupo.liga && <EstrelaFavorito tipo="liga" id={grupo.chave} rotulo={nome} tamanho={18} className="ml-auto" />}
      </header>
      <ul>
        {grupo.jogos.map((jogo) => (
          <CartaoJogo key={jogo.jogo} jogo={jogo} bloqueada={bloqueada} />
        ))}
      </ul>
    </section>
  );
}

/**
 * Linha de um time no card: escudo pequeno (decorativo, aria-hidden no proprio Escudo) + nome. O
 * min-w-0 deixa o truncate do nome funcionar dentro do flex; o escudo nao encolhe. Tenis (jogador):
 * so o nome, sem escudo.
 */
function TimeNoCartao({
  nome,
  logoUrl,
  competicao,
  comEscudo,
}: {
  nome: string;
  logoUrl: string | null | undefined;
  competicao: string | null | undefined;
  comEscudo: boolean;
}) {
  return (
    <span className="flex min-w-0 items-center gap-2 py-px">
      {comEscudo && <EscudoTime nome={nome} logoUrl={logoUrl} competicao={competicao} contexto="lista" />}
      <span className="truncate text-sm font-semibold">{nome}</span>
    </span>
  );
}

/**
 * Card denso (.ev, variacao A): horario, times, as odds do mercado principal e "+N mercados". O card
 * inteiro abre o detalhe (link esticado sobre ele); odds e estrela ficam por cima e nao navegam.
 */
function CartaoJogo({ jogo, bloqueada }: { jogo: Jogo; bloqueada: boolean }) {
  const principal = mercadoPrincipal(jogo);
  const outros = jogo.mercados.length - (principal ? 1 : 0);
  const descricao = `${jogo.mandante} x ${jogo.visitante}`;
  const comEscudo = !semEscudo(esporteDoJogo(jogo));

  return (
    <li className="relative grid items-center gap-x-3.5 gap-y-2.5 border-b border-line-soft px-4 py-3 transition-colors last:border-b-0 hover:bg-surface-2 md:grid-cols-[150px_minmax(0,1fr)_auto]">
      {jogoAoVivo(jogo) ? (
        <div className="flex items-center gap-2.5">
          <SeloAoVivo />
          <PlacarAoVivo aoVivo={jogo.aoVivo} comRelogio={esporteDoJogo(jogo) === "futebol"} />
        </div>
      ) : (
        <p className="flex items-center gap-1.5 text-xs capitalize text-text-dim">
          <Clock aria-hidden size={13} strokeWidth={2} className="shrink-0" />
          {formatoData.format(new Date(jogo.inicio))}
        </p>
      )}

      <LinkLeve
        href={hrefJogo(jogo.jogo)}
        aria-label={`${descricao}: ver todos os mercados`}
        className="flex min-w-0 flex-col gap-1 rounded-md after:absolute after:inset-0 after:content-['']"
      >
        <TimeNoCartao nome={jogo.mandante} logoUrl={jogo.mandanteLogoUrl} competicao={jogo.competicao} comEscudo={comEscudo} />
        <TimeNoCartao nome={jogo.visitante} logoUrl={jogo.visitanteLogoUrl} competicao={jogo.competicao} comEscudo={comEscudo} />
      </LinkLeve>

      {principal && (
        <div className="relative z-10 flex items-stretch gap-2">
          <span className="mr-1 hidden max-w-[66px] self-center text-micro tracking-[0.05em] text-text-faint uppercase lg:block">
            {principal.nome}
          </span>
          {principal.selecoes.map((s) => (
            <BotaoOdd
              key={s.selecao}
              jogo={jogo}
              mercado={principal}
              selecao={s}
              bloqueada={bloqueada}
              rotulo={rotuloCurto(principal, s)}
              className="flex-1 md:min-w-[62px] md:flex-none"
            />
          ))}
        </div>
      )}

      <div className="flex items-center justify-end gap-1.5 text-xs text-text-faint md:col-start-3">
        <EstrelaFavorito tipo="jogo" id={jogo.jogo} rotulo={descricao} className="relative z-10" />
        {outros > 0 && (
          <span aria-hidden className="flex items-center gap-1">
            +{outros} {outros === 1 ? "mercado" : "mercados"}
            <ChevronRight size={14} strokeWidth={2} />
          </span>
        )}
      </div>
    </li>
  );
}
