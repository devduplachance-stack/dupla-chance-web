"use client";

import { useMemo, type ReactNode } from "react";
import { PainelBilhete } from "@/features/bilhete/painel-bilhete";
import { useConta } from "@/features/conta/api";
import { contaBloqueada } from "@/features/conta/estado";
import { PainelConta } from "@/features/conta/painel-conta";
import { useJogos, type Jogo } from "@/features/jogos/api";
import { ListaJogos } from "@/features/jogos/lista-jogos";
import { formatoOdd } from "@/lib/formatos";
import { useAuth } from "@/store/auth";
import { useBilhete } from "@/store/bilhete";
import { Carrossel } from "./carrossel";
import { separarHoje } from "./dias";
import { maioresOdds, multiplasSugeridas, paraBilhete, type Destaque, type MultiplaSugerida } from "./destaques";
import { FaixaEsportes, MenuEsportes } from "./menu-esportes";

const ID_LISTA = "proximos-jogos";

const formatoInicio = new Intl.DateTimeFormat("pt-BR", {
  weekday: "short",
  day: "2-digit",
  month: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "America/Sao_Paulo",
});

/**
 * Vitrine publica (/ e /jogos): visitante ve tudo; apostar exige login (o bilhete leva ao /login).
 * Carrossel e ilustrativo; "Maiores odds" e "Multiplas sugeridas" saem do book real, por regra fixa.
 */
export function Vitrine() {
  const usuario = useAuth((s) => (s.hidratado ? s.usuario : null));
  const clienteId = usuario?.clientId ?? null;
  // Sem cliente, useConta nao busca (enabled: false) e a conta conta como nao bloqueada.
  const bloqueada = contaBloqueada(useConta(clienteId).data);
  const jogos = useJogos();

  const todos = jogos.data;
  const destaques = useMemo(() => maioresOdds(todos ?? []), [todos]);
  const multiplas = useMemo(() => multiplasSugeridas(todos ?? []), [todos]);
  // "Hoje" (Brasilia) so aparece com jogo hoje; o resto (ou tudo) fica em "Proximos jogos".
  // A data so e lida com o book ja carregado (no navegador): no prerender nao ha jogos, e ler o
  // relogio ali quebraria o build (cacheComponents).
  const { hoje, idsHoje } = useMemo(() => {
    if (!todos) return { hoje: [], idsHoje: new Set<string>() };
    const { hoje } = separarHoje(todos, new Date());
    return { hoje, idsHoje: new Set(hoje.map((j) => j.jogo)) };
  }, [todos]);
  const temHoje = hoje.length > 0;
  // Carregando/erro: so "Proximos jogos", que mostra o estado da lista.
  const temProximos = !todos || todos.length > idsHoje.size;
  const soHoje = useMemo(() => (j: Jogo) => idsHoje.has(j.jogo), [idsHoje]);
  const semHoje = useMemo(() => (j: Jogo) => !idsHoje.has(j.jogo), [idsHoje]);
  const quantidadeFutebol = todos?.length ?? null;

  return (
    // Desktop: menu | conteudo | coluna direita. A coluna direita so entra no grid quando tem
    // conteudo (saldo do cliente e/ou bilhete com selecao); vazia, some (:empty) e o conteudo
    // ocupa a largura. Abaixo de lg: uma coluna so, com os esportes numa faixa no topo.
    <main
      className={[
        "grid w-full flex-1",
        "lg:grid-cols-[68px_minmax(0,1fr)] xl:grid-cols-[230px_minmax(0,1fr)]",
        "lg:has-[>[data-coluna-direita]:not(:empty)]:grid-cols-[68px_minmax(0,1fr)_20rem]",
        "xl:has-[>[data-coluna-direita]:not(:empty)]:grid-cols-[230px_minmax(0,1fr)_22rem]",
      ].join(" ")}
    >
      <MenuEsportes quantidadeFutebol={quantidadeFutebol} alvo={ID_LISTA} />

      <div className="min-w-0 px-4 pt-[14px] pb-16 lg:px-[18px]">
        <h1 className="sr-only">Dupla Chance: jogos e odds do Brasileirão</h1>
        <FaixaEsportes quantidadeFutebol={quantidadeFutebol} alvo={ID_LISTA} />
        <Carrossel alvo={ID_LISTA} />

        {destaques.length > 0 && (
          <>
            <TituloSecao icone="🔥" nota="Maior odd do Resultado final de cada jogo">
              Maiores odds
            </TituloSecao>
            <div className={`${FAIXA} gap-3 pb-1.5`}>
              {destaques.map((d) => (
                <CartaoDestaque key={d.selecao.selecao} destaque={d} bloqueada={bloqueada} />
              ))}
            </div>
          </>
        )}

        <p className="mt-[22px] flex items-center gap-2.5 rounded-(--radius) border border-dashed border-line-soft px-[14px] py-2.5 text-[12.5px] text-text-faint">
          <span aria-hidden className="size-[7px] shrink-0 rounded-full bg-text-faint" />
          <span>
            <span className="font-semibold text-text-dim">Ao vivo em breve.</span> Ainda não temos placar nem odds ao vivo.
          </span>
        </p>

        {multiplas.length > 0 && (
          <>
            <TituloSecao icone="📋" nota="Montadas por regra fixa, não são as mais apostadas">
              Múltiplas sugeridas
            </TituloSecao>
            <div className={`${FAIXA} gap-3 pb-1.5`}>
              {multiplas.map((m) => (
                <CartaoMultipla key={m.titulo} multipla={m} bloqueada={bloqueada} />
              ))}
            </div>
          </>
        )}

        <div id={ID_LISTA} className="scroll-mt-[58px]">
          {temHoje && (
            <>
              <TituloSecao icone="⚡">Hoje</TituloSecao>
              <ListaJogos filtro={soHoje} />
            </>
          )}
          {(temProximos || !temHoje) && (
            <>
              <TituloSecao icone="📅">Próximos jogos</TituloSecao>
              <ListaJogos filtro={temHoje ? semHoje : undefined} />
            </>
          )}
        </div>
      </div>

      <div
        data-coluna-direita
        className="space-y-3 px-4 pb-6 empty:hidden lg:sticky lg:top-[58px] lg:max-h-[calc(100vh-58px)] lg:self-start lg:overflow-y-auto lg:py-[14px] lg:pr-[18px] lg:pl-0"
      >
        {/* Saldo so para cliente logado. O bilhete se esconde sozinho quando esta vazio. */}
        {clienteId && <PainelConta />}
        <PainelBilhete />
      </div>
    </main>
  );
}

// Faixa com rolagem horizontal sem barra (.chip-row / .hscroll).
const FAIXA = "flex overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

function TituloSecao({ id, icone, nota, children }: { id?: string; icone: string; nota?: string; children: ReactNode }) {
  return (
    <h2 id={id} className="titulo-secao mx-0.5 mt-[22px] mb-[11px] flex scroll-mt-[72px] items-center gap-[9px]">
      <span aria-hidden className="text-base not-italic">
        {icone}
      </span>
      {children}
      {nota && (
        <span className="ml-auto hidden font-sans text-xs font-semibold normal-case not-italic text-text-faint sm:inline">
          {nota}
        </span>
      )}
    </h2>
  );
}

function CartaoDestaque({ destaque, bloqueada }: { destaque: Destaque; bloqueada: boolean }) {
  const { jogo, mercado, selecao } = destaque;
  const noBilhete = useBilhete((s) => s.selecoes.some((x) => x.selecao === selecao.selecao));
  const alternarSelecao = useBilhete((s) => s.alternarSelecao);

  return (
    <div className="relative w-[260px] shrink-0 overflow-hidden rounded-(--radius) border border-gold bg-linear-160 from-surface-2 to-card p-[14px]">
      <span className="absolute top-0 right-0 rounded-bl-[10px] bg-gold px-2.5 py-[3px] text-[11px] font-extrabold tracking-[0.03em] text-[#3a2600]">
        TOP
      </span>
      <p className="mb-2 text-[11px] font-semibold capitalize text-text-faint">{formatoInicio.format(new Date(jogo.inicio))}</p>
      <p className="mb-1 truncate text-sm font-bold">{selecao.rotulo}</p>
      <p className="mb-3 truncate text-xs text-text-dim">
        {jogo.mandante} x {jogo.visitante} · {mercado.nome}
      </p>
      <div className="flex items-center gap-[9px]">
        <span className="font-heading text-2xl font-extrabold text-gold tabular-nums">{formatoOdd.format(selecao.odd!)}</span>
        <button
          type="button"
          disabled={bloqueada}
          aria-pressed={noBilhete}
          title={bloqueada ? "Conta bloqueada: procure seu gerente" : undefined}
          onClick={() => alternarSelecao(paraBilhete(jogo, mercado, selecao))}
          className={[
            "ml-auto rounded-[9px] px-3.5 py-2 text-[13px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40",
            noBilhete ? "border border-gold bg-transparent text-gold" : "bg-gold text-[#3a2600] hover:bg-[#ffd06e]",
          ].join(" ")}
        >
          {noBilhete ? "No bilhete ✓" : "Adicionar"}
        </button>
      </div>
    </div>
  );
}

function CartaoMultipla({ multipla, bloqueada }: { multipla: MultiplaSugerida; bloqueada: boolean }) {
  const noBilhete = useBilhete((s) => multipla.pernas.every((p) => s.selecoes.some((x) => x.selecao === p.selecao)));
  const adicionar = useBilhete((s) => s.adicionar);
  const definirTipo = useBilhete((s) => s.definirTipo);

  function adicionarTodas() {
    for (const p of multipla.pernas) adicionar(p);
    definirTipo("Multipla");
  }

  return (
    <div className="flex w-[280px] shrink-0 flex-col rounded-(--radius) border border-line-soft bg-card p-[14px]">
      <p className="mb-2.5 flex items-center gap-[7px] text-[11.5px] font-semibold text-text-faint">
        <span aria-hidden className="text-amber">✦</span>
        <span className="text-text-dim">{multipla.titulo}</span>· {multipla.criterio}
      </p>
      {multipla.pernas.map((p) => (
        <div key={p.selecao} className="flex items-start gap-[9px] py-1.5 text-[12.5px]">
          <span aria-hidden className="shrink-0 text-green">✓</span>
          <div className="min-w-0">
            <p className="truncate font-semibold">{p.rotulo}</p>
            <p className="truncate text-[11px] text-text-faint">
              {p.descricaoJogo} · {p.nomeMercado} · {formatoOdd.format(p.odd)}
            </p>
          </div>
        </div>
      ))}
      <div className="mt-auto flex items-center border-t border-line-soft pt-[11px]">
        <span className="font-heading text-[22px] font-extrabold tabular-nums">{formatoOdd.format(multipla.oddTotal)}</span>
        <button
          type="button"
          disabled={bloqueada || noBilhete}
          title={bloqueada ? "Conta bloqueada: procure seu gerente" : undefined}
          onClick={adicionarTodas}
          className="ml-auto rounded-[9px] bg-primary px-3.5 py-2 text-[13px] font-bold text-primary-foreground transition-colors hover:bg-orange-deep disabled:cursor-not-allowed disabled:bg-surface-3 disabled:text-text-faint"
        >
          {noBilhete ? "No bilhete ✓" : "Adicionar"}
        </button>
      </div>
    </div>
  );
}
