"use client";

import { useMemo, type ReactNode } from "react";
import { CalendarDays, Check, ClipboardList, Flame, Pin, Sparkles, Timer, Trophy, type LucideIcon } from "lucide-react";
import { TAMANHO_ICONE, TRACO_ICONE } from "@/components/icones";
import { BilheteFlutuante } from "@/features/bilhete/bilhete-flutuante";
import { useConta } from "@/features/conta/api";
import { contaBloqueada } from "@/features/conta/estado";
import { contarPorEsporte, ligasPopulares, type LigaPopular } from "@/features/jogos/agrupamento";
import { useJogos, type Jogo } from "@/features/jogos/api";
import { jogoAoVivo, SeloAoVivo } from "@/features/jogos/ao-vivo";
import { CartaoJogoRespiro } from "@/features/jogos/cartao-jogo-respiro";
import { EscudoLiga } from "@/features/jogos/escudo";
import { ListaJogos } from "@/features/jogos/lista-jogos";
import { formatoOdd } from "@/lib/formatos";
import { useAuth } from "@/store/auth";
import { useBilhete } from "@/store/bilhete";
import { Carrossel } from "./carrossel";
import { separarHoje } from "./dias";
import { CRITERIO_EM_DESTAQUE, jogosEmDestaque } from "./em-destaque";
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

  // O backend ja tira os jogos encerrados do book e do /precos.
  const todos = jogos.data;
  const destaques = useMemo(() => maioresOdds(todos ?? []), [todos]);
  const multiplas = useMemo(() => multiplasSugeridas(todos ?? []), [todos]);
  const emDestaque = useMemo(() => jogosEmDestaque(todos ?? []), [todos]);
  const ligas = useMemo(() => ligasPopulares(todos ?? []), [todos]);
  const aoVivo = useMemo(() => (todos ?? []).filter(jogoAoVivo).length, [todos]);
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
  const contagens = useMemo(() => (todos ? contarPorEsporte(todos) : null), [todos]);

  return (
    // Desktop: menu | conteudo. Abaixo de lg: uma coluna so, com os esportes numa faixa no topo. O
    // bilhete flutua no canto (BilheteFlutuante) e o saldo do cliente fica na barra do topo.
    <main className="grid w-full flex-1 lg:grid-cols-[68px_minmax(0,1fr)] xl:grid-cols-[230px_minmax(0,1fr)]">
      <MenuEsportes contagens={contagens} alvo={ID_LISTA} />

      <div className="min-w-0 px-4 pt-[14px] pb-28 lg:px-[18px]">
        <h1 className="sr-only">Dupla Chance: jogos e odds de futebol, por liga</h1>
        <FaixaEsportes contagens={contagens} alvo={ID_LISTA} />
        <Carrossel alvo={ID_LISTA} />

        {ligas.length > 0 && (
          <>
            <TituloSecao icone={Trophy}>Ligas populares</TituloSecao>
            <ul aria-label="Ligas populares" className={`${FAIXA} gap-2.5 pb-1.5`}>
              {ligas.map((l) => (
                <li key={l.slug} className="shrink-0">
                  <BotaoLiga liga={l} />
                </li>
              ))}
            </ul>
          </>
        )}

        {destaques.length > 0 && (
          <>
            <TituloSecao icone={Flame} nota="Maior odd do resultado de cada jogo">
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
          {aoVivo > 0 ? (
            <>
              <span aria-hidden className="size-[7px] shrink-0 animate-pulse rounded-full bg-bad-fg" />
              <span>
                <span className="font-semibold text-text-dim">
                  {aoVivo === 1 ? "1 jogo ao vivo." : `${aoVivo} jogos ao vivo.`}
                </span>{" "}
                As odds mudam em tempo real e os mercados suspendem a cada lance. Placar ainda não.
              </span>
            </>
          ) : (
            <>
              <span aria-hidden className="size-[7px] shrink-0 rounded-full bg-text-faint" />
              <span>
                <span className="font-semibold text-text-dim">Ao vivo em breve.</span> Ainda não temos placar nem odds ao vivo.
              </span>
            </>
          )}
        </p>

        {multiplas.length > 0 && (
          <>
            <TituloSecao icone={ClipboardList} nota="Montadas por regra fixa, não são as mais apostadas">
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
          {emDestaque.length > 0 && (
            <>
              <TituloSecao icone={Pin} nota={CRITERIO_EM_DESTAQUE}>
                Em destaque
              </TituloSecao>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {emDestaque.map((j) => (
                  <CartaoJogoRespiro key={j.jogo} jogo={j} bloqueada={bloqueada} />
                ))}
              </div>
            </>
          )}
          {temHoje && (
            <>
              <TituloSecao icone={Timer}>Hoje</TituloSecao>
              <ListaJogos filtro={soHoje} />
            </>
          )}
          {(temProximos || !temHoje) && (
            <>
              <TituloSecao icone={CalendarDays}>Próximos jogos</TituloSecao>
              <ListaJogos filtro={temHoje ? semHoje : undefined} />
            </>
          )}
        </div>
      </div>

      <BilheteFlutuante />
    </main>
  );
}

// Faixa com rolagem horizontal sem barra (.chip-row / .hscroll).
const FAIXA = "flex overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden";

function TituloSecao({ id, icone: Icone, nota, children }: { id?: string; icone: LucideIcon; nota?: string; children: ReactNode }) {
  return (
    <h2 id={id} className="titulo-secao mx-0.5 mt-[22px] mb-[11px] flex scroll-mt-[72px] flex-wrap items-center gap-x-[9px] gap-y-0.5">
      {/* .secth .ic do redesign: icone de linha laranja */}
      <Icone aria-hidden size={TAMANHO_ICONE} strokeWidth={TRACO_ICONE} className="shrink-0 text-primary" />
      {children}
      {nota && (
        // O criterio nao some no celular: quebra para a linha de baixo.
        <span className="w-full font-sans text-xs font-semibold normal-case not-italic text-text-faint sm:ml-auto sm:w-auto">
          {nota}
        </span>
      )}
    </h2>
  );
}

/**
 * Liga no carrossel "Ligas populares": badge num circulo claro + nome. Rola ate o primeiro grupo
 * dessa liga na lista ("Hoje" ou "Proximos jogos") e foca o grupo, para teclado e leitor de tela.
 */
function BotaoLiga({ liga }: { liga: LigaPopular }) {
  function irParaLiga() {
    const grupo = document.querySelector<HTMLElement>(`[data-grupo-liga="${CSS.escape(liga.chave)}"]`);
    if (!grupo) return;
    const suave = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    grupo.scrollIntoView({ behavior: suave ? "smooth" : "auto", block: "start" });
    grupo.focus({ preventScroll: true });
  }

  return (
    <button
      type="button"
      onClick={irParaLiga}
      title={`Ver os jogos de ${liga.liga}`}
      className="flex w-[104px] flex-col items-center gap-2 rounded-(--radius) border border-line-soft bg-card px-2 pt-3 pb-2.5 transition-colors hover:border-text-faint hover:bg-surface-2"
    >
      <EscudoLiga nome={liga.liga} logoUrl={liga.logoUrl} esporte={liga.esporte} />
      <span className="line-clamp-2 text-center text-[12px] leading-tight font-semibold">{liga.liga}</span>
    </button>
  );
}

function CartaoDestaque({ destaque, bloqueada }: { destaque: Destaque; bloqueada: boolean }) {
  const { jogo, mercado, selecao } = destaque;
  const noBilhete = useBilhete((s) => s.selecoes.some((x) => x.selecao === selecao.selecao));
  const alternarSelecao = useBilhete((s) => s.alternarSelecao);

  return (
    <div className="relative w-[260px] shrink-0 overflow-hidden rounded-(--radius) border border-gold bg-linear-160 from-surface-2 to-card p-[14px]">
      <span className="absolute top-0 right-0 rounded-bl-[10px] bg-gold px-2.5 py-[3px] text-[11px] font-extrabold tracking-[0.03em] text-on-accent">
        TOP
      </span>
      {jogoAoVivo(jogo) ? (
        <p className="mb-2">
          <SeloAoVivo />
        </p>
      ) : (
        <p className="mb-2 text-[11px] font-semibold capitalize text-text-faint">{formatoInicio.format(new Date(jogo.inicio))}</p>
      )}
      <p className="mb-1 truncate text-sm font-bold">{selecao.rotulo}</p>
      <p className="mb-3 truncate text-xs text-text-dim">
        {jogo.mandante} x {jogo.visitante} · {mercado.nome}
      </p>
      <div className="flex items-center gap-[9px]">
        <span className="font-heading text-2xl font-extrabold text-gold-ink tabular-nums">{formatoOdd.format(selecao.odd!)}</span>
        <button
          type="button"
          disabled={bloqueada}
          aria-pressed={noBilhete}
          title={bloqueada ? "Conta bloqueada: procure seu gerente" : undefined}
          onClick={() => alternarSelecao(paraBilhete(jogo, mercado, selecao))}
          className={[
            "ml-auto min-h-10 rounded-[9px] px-3.5 py-2 text-[13px] font-bold transition-colors disabled:cursor-not-allowed disabled:opacity-40 sm:min-h-0",
            noBilhete ? "border border-gold bg-transparent text-gold-ink" : "bg-gold text-on-accent hover:bg-gold-hover",
          ].join(" ")}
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

function CartaoMultipla({ multipla, bloqueada }: { multipla: MultiplaSugerida; bloqueada: boolean }) {
  const noBilhete = useBilhete((s) => multipla.pernas.every((p) => s.selecoes.some((x) => x.selecao === p.selecao)));
  const adicionar = useBilhete((s) => s.adicionar);
  // O tipo (simples/multipla) sai das pernas do bilhete (tipoAutomatico): nada a fixar aqui.
  function adicionarTodas() {
    for (const p of multipla.pernas) adicionar(p);
  }

  return (
    <div className="flex w-[280px] shrink-0 flex-col rounded-(--radius) border border-line-soft bg-card p-[14px]">
      <p className="mb-2.5 flex items-center gap-[7px] text-[11.5px] font-semibold text-text-faint">
        <Sparkles aria-hidden size={14} strokeWidth={TRACO_ICONE} className="shrink-0 text-amber-ink" />
        <span className="text-text-dim">{multipla.titulo}</span>· {multipla.criterio}
      </p>
      {multipla.pernas.map((p) => (
        <div key={p.selecao} className="flex items-start gap-[9px] py-1.5 text-[12.5px]">
          <Check aria-hidden size={15} strokeWidth={2.5} className="mt-0.5 shrink-0 text-green-ink" />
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
          className="ml-auto min-h-10 rounded-[9px] bg-primary px-3.5 py-2 text-[13px] sm:min-h-0 font-bold text-primary-foreground transition-colors hover:bg-orange-deep disabled:cursor-not-allowed disabled:bg-surface-3 disabled:text-text-faint"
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
