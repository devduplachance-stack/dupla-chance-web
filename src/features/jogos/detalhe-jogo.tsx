"use client";

import { useId, useState, type ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, CalendarDays, ChevronDown, MapPin, Trophy, Whistle, type LucideIcon } from "lucide-react";
import { Bandeira } from "@/components/bandeira";
import { BilheteFlutuante } from "@/features/bilhete/bilhete-flutuante";
import { PainelBilhete } from "@/features/bilhete/painel-bilhete";
import { ApostaSugerida } from "@/features/vitrine/aposta-sugerida";
import { podeCriarAposta } from "@/features/criar-aposta/regras";
import { useConta } from "@/features/conta/api";
import { contaBloqueada } from "@/features/conta/estado";
import { EstrelaFavorito } from "@/features/favoritos/estrela";
import { MenuEsportes } from "@/features/vitrine/menu-esportes";
import { useEsportes } from "@/features/vitrine/api";
import { useAuth } from "@/store/auth";
import { useBilhete } from "@/store/bilhete";
import { useMercadosAbertos } from "@/store/mercados-abertos";
import { acimaDoLimite, useJogos, useLimitesCasa, type Jogo, type Mercado, type Selecao } from "./api";
import { BotaoOdd } from "./botao-odd";
import { esporteDoJogo, semEscudo } from "./agrupamento";
import { Escudo, EscudoTime, IconeEsporte } from "./escudo";
import { jogoAoVivo, mercadosVisiveis, PlacarAoVivo, SeloAoVivo, textoPlacar } from "./ao-vivo";
import { ApostasNoJogo } from "./apostas-no-jogo";
import { itensMatchInfo, type ItemMatchInfo } from "./match-info";
import {
  CATEGORIAS,
  categoriasDoJogo,
  mercadoNaCategoria,
  montarBlocos,
  rotuloComLinha,
  rotuloLinha,
  tipoDoMercado,
  type Bloco,
  type Categoria,
} from "./blocos-mercado";
import { blocoAberto, tipoDoBloco, tiposAbertosPorPadrao } from "./colapso-mercados";

/**
 * Detalhe do jogo (/jogo/[id]): layout CONTIDO. Desktop (>= lg): menu de esportes a esquerda (como a home e a liga),
 * cabecalho compacto do jogo e os mercados numa coluna unica ao centro (um por linha, largura toda da area central) e o
 * trilho direito fixo (sticky) com o bilhete ancorado, sempre visivel, e a aposta sugerida do jogo. Celular: coluna unica (sugerida acima dos mercados) e o bilhete flutuante. Le do mesmo book da
 * vitrine.
 */
export function DetalheJogo({ id }: { id: string }) {
  const usuario = useAuth((s) => (s.hidratado ? s.usuario : null));
  const clienteId = usuario?.clientId ?? null;
  const bloqueada = contaBloqueada(useConta(clienteId).data);
  // So este jogo (nao o book inteiro).
  const { data, isPending, isError, refetch } = useJogos({ jogo: [id] });
  const jogo = data?.find((j) => j.jogo === id);
  const [categoria, setCategoria] = useState<Categoria>("todos");
  // Criar aposta: so o on/off por enquanto (o comportamento vem depois). So futebol pre-jogo: ao vivo, some.
  // No bilhete (store), por jogo: ligado, os cliques neste jogo montam o bloco same-game.
  const criarAposta = useBilhete((s) => (jogo ? s.criarAposta[jogo.jogo] === true : false));
  const definirCriarAposta = useBilhete((s) => s.definirCriarAposta);
  const idTituloBilhete = useId();
  const contagens = useEsportes().data ?? null;
  const esporte = jogo ? esporteDoJogo(jogo) : null;

  return (
    // Desktop: menu | (mercados | bilhete). Abaixo de lg: coluna unica (o menu some) e o bilhete flutuante.
    <main className="grid w-full flex-1 lg:grid-cols-[68px_minmax(0,1fr)] xl:grid-cols-[230px_minmax(0,1fr)]">
      <MenuEsportes contagens={contagens} atual={esporte} />
      <div className="mx-auto w-full max-w-[1280px] min-w-0 px-4 pt-4 pb-28 lg:px-5 lg:pb-10">
        <Link href="/" className="mb-1 inline-flex min-h-10 items-center gap-2 text-corpo font-semibold text-text-dim hover:text-foreground">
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
          <div className="grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_340px]">
            <div className="min-w-0">
              <CabecalhoJogo jogo={jogo} />
              {/* Ao vivo: as apostas abertas do cliente neste jogo, com o cashout pela odd ao vivo. */}
              {clienteId && jogoAoVivo(jogo) && <ApostasNoJogo jogo={jogo.jogo} />}
              {/* Celular: a sugerida aparece antes dos mercados (no desktop, no trilho direito). */}
              <div className="mb-4 lg:hidden">
                <ApostaSugerida jogo={jogo.jogo} bloqueada={bloqueada} />
              </div>
              <MercadosDoJogo
                jogo={jogo}
                bloqueada={bloqueada}
                categoria={categoria}
                onCategoria={setCategoria}
                criarAposta={criarAposta && podeCriarAposta(jogo) && !jogoAoVivo(jogo)}
                onCriarAposta={podeCriarAposta(jogo) && !jogoAoVivo(jogo) ? (ligado) => definirCriarAposta(jogo.jogo, ligado) : null}
              />
            </div>
            {/* Trilho direito (desktop): bilhete ancorado + aposta sugerida, fixos abaixo da barra do topo. */}
            <aside aria-label="Bilhete" className="sticky top-[74px] hidden max-h-[calc(100dvh-90px)] flex-col gap-3 lg:flex">
              <div className="flex min-h-0 flex-col overflow-hidden rounded-2xl border border-border bg-card shadow-painel">
                <PainelBilhete idTitulo={idTituloBilhete} />
              </div>
              <ApostaSugerida jogo={jogo.jogo} bloqueada={bloqueada} />
            </aside>
          </div>
        )}
      </div>

      {/* Celular/tablet: o bilhete flutua; no desktop ele esta ancorado no trilho. */}
      <div className="lg:hidden">
        <BilheteFlutuante />
      </div>
    </main>
  );
}

/**
 * Barra de categorias (filtra os blocos; categoria vazia some) + o botao on/off do Criar aposta, e a lista de blocos:
 * coluna unica em qualquer largura (um mercado por linha, largura toda da area central). Abertos por padrao so os
 * populares do topo; o resto mostra nome + chevron e abre no clique.
 */
export function MercadosDoJogo({
  jogo: jogoDoBook,
  bloqueada,
  categoria,
  onCategoria,
  criarAposta,
  onCriarAposta,
}: {
  jogo: Jogo;
  bloqueada: boolean;
  categoria: Categoria;
  onCategoria: (c: Categoria) => void;
  criarAposta: boolean;
  /** null = sem Criar aposta neste jogo (ao vivo ou fora do futebol): o botao some. */
  onCriarAposta: ((ligado: boolean) => void) | null;
}) {
  // Ao vivo: os mercados so pre-jogo (fechados para sempre) somem; o ao vivo suspenso fica, com o selo "Suspenso".
  const jogo = mercadosVisiveis(jogoDoBook);
  const disponiveis = categoriasDoJogo(jogo);
  // A categoria escolhida ficou vazia (o book mudou): volta para Todos.
  const ativa = disponiveis.includes(categoria) ? categoria : "todos";
  const blocos = montarBlocos(
    jogo,
    jogo.mercados.filter((m) => mercadoNaCategoria(tipoDoMercado(jogo.jogo, m.mercado), ativa)),
  );
  // Abertos por padrao: so os populares do topo (calculado sobre todos os blocos, nao so os da categoria).
  const padrao = tiposAbertosPorPadrao(jogo.jogo, montarBlocos(jogo, jogo.mercados));
  const preferencias = useMercadosAbertos((s) => s.preferencias);
  const alternar = useMercadosAbertos((s) => s.alternar);

  return (
    <>
      <div className="mb-3 flex flex-wrap items-center gap-2">
        <nav aria-label="Categorias de mercado" className="flex min-w-0 flex-1 flex-wrap gap-1.5">
          {CATEGORIAS.filter((c) => disponiveis.includes(c.id)).map((c) => (
            <button
              key={c.id}
              type="button"
              aria-pressed={ativa === c.id}
              onClick={() => onCategoria(c.id)}
              className={`min-h-9 rounded-full px-3.5 text-corpo font-semibold transition-colors ${
                ativa === c.id ? "bg-primary text-primary-foreground" : "bg-surface-2 text-text-dim hover:text-foreground"
              }`}
            >
              {c.rotulo}
            </button>
          ))}
        </nav>
        {onCriarAposta && (
          <button
            type="button"
            role="switch"
            aria-checked={criarAposta}
            onClick={() => onCriarAposta(!criarAposta)}
            className="flex min-h-9 shrink-0 items-center gap-2 rounded-full bg-surface-2 py-1 pr-1.5 pl-3.5 text-corpo font-semibold text-foreground"
          >
            Criar aposta
            <span
              aria-hidden
              className={`relative h-5 w-9 rounded-full transition-colors ${criarAposta ? "bg-primary" : "bg-surface-3"}`}
            >
              <span
                className={`absolute top-0.5 size-4 rounded-full bg-white shadow transition-[left] ${criarAposta ? "left-[18px]" : "left-0.5"}`}
              />
            </span>
          </button>
        )}
      </div>

      <h2 className="sr-only">{CATEGORIAS.find((c) => c.id === ativa)?.rotulo}</h2>
      {blocos.length === 0 && jogoAoVivo(jogo) && (
        <p className="rounded-lg border border-dashed border-line-soft px-4 py-6 text-center text-corpo text-text-faint">
          Nenhum mercado ao vivo neste jogo agora.
        </p>
      )}
      <div data-lista-mercados className={CLASSE_LISTA_MERCADOS}>
        {blocos.map((b) => {
          const tipo = tipoDoBloco(jogo.jogo, b);
          const aberto = blocoAberto(tipo, padrao, preferencias);
          return (
            <BlocoMercado
              key={b.chave}
              jogo={jogo}
              bloco={b}
              bloqueada={bloqueada}
              aberto={aberto}
              onAlternar={() => alternar(tipo, aberto)}
            />
          );
        })}
      </div>
    </>
  );
}

/** Um mercado por linha em qualquer largura (sem colunas responsivas). */
export const CLASSE_LISTA_MERCADOS = "flex flex-col gap-3";

/** Abre/fecha: controlado pela pagina (padrao do topo + preferencia salva); o clique no cabecalho alterna. */
type Colapso = { aberto: boolean; onAlternar: () => void };

export function BlocoMercado({
  jogo,
  bloco,
  bloqueada,
  aberto,
  onAlternar,
}: { jogo: Jogo; bloco: Bloco; bloqueada: boolean } & Colapso) {
  const [escolhida, setEscolhida] = useState<number | null>(null);
  const colapso = { aberto, onAlternar };
  if (bloco.tipo === "simples")
    return <GrupoMercado jogo={jogo} titulo={bloco.titulo} mercado={bloco.mercado} bloqueada={bloqueada} {...colapso} />;
  if (bloco.tipo === "placar") return <BlocoPlacar jogo={jogo} bloco={bloco} bloqueada={bloqueada} {...colapso} />;

  // Linha escolhida; se ela saiu do feed (ou nenhuma escolhida), a padrao (gols: 2.5).
  const atual = bloco.linhas.find((l) => l.linha === escolhida) ?? bloco.linhas.find((l) => l.linha === bloco.padrao) ?? bloco.linhas[0];
  const handicap = /handicap_$/.test(bloco.chave);
  const seletor =
    bloco.linhas.length > 1 ? (
      <div role="group" aria-label={`Linha de ${bloco.titulo}`} className="flex flex-wrap gap-1.5 px-4 pb-2.5">
        {bloco.linhas.map((l) => (
          <button
            key={l.linha}
            type="button"
            aria-pressed={l.linha === atual.linha}
            onClick={() => setEscolhida(l.linha)}
            className={`min-h-8 rounded-full px-3 text-corpo font-semibold tabular-nums transition-colors ${
              l.linha === atual.linha ? "bg-foreground text-background" : "bg-surface-2 text-text-dim hover:text-foreground"
            }`}
          >
            {rotuloLinha(l.linha, handicap)}
          </button>
        ))}
      </div>
    ) : null;

  return (
    <GrupoMercado
      jogo={jogo}
      titulo={bloco.titulo}
      mercado={atual.mercado}
      bloqueada={bloqueada}
      {...colapso}
      antes={seletor}
      rotulo={handicap ? (s) => rotuloComLinha(s, atual.linha) : undefined}
    />
  );
}

/**
 * Placar exato em grade (linhas = gols do mandante, colunas = do visitante) + "Outro placar". Cada celula e um
 * botao de odd normal: vai ao bilhete como simples, ou entra no bloco same-game com o Criar aposta ligado. A grade
 * fica completa: celula com odd acima da maxima por selecao da casa aparece cinza ("acima do limite da casa"), sem
 * clique, para nenhuma aposta ser recusada no aceite.
 */
function BlocoPlacar({
  jogo,
  bloco,
  bloqueada,
  aberto,
  onAlternar,
}: { jogo: Jogo; bloco: Extract<Bloco, { tipo: "placar" }>; bloqueada: boolean } & Colapso) {
  const { mercado, grade } = bloco;
  const cap = useLimitesCasa().data?.oddMaximaPorSelecao;
  return (
    <details open={aberto} className="group cartao @container min-w-0 overflow-hidden">
      <summary {...cabecalho(onAlternar)}>
        <h3 className="titulo-secao text-base">{bloco.titulo}</h3>
        {!mercado.aberto && <SeloFechado jogo={jogo} />}
        <ChevronDown aria-hidden size={18} strokeWidth={2} className="ml-auto shrink-0 text-text-faint transition-transform group-open:rotate-180" />
      </summary>
      <div className="overflow-x-auto px-4 pb-4">
        <table className="w-full border-separate border-spacing-1.5 text-xs">
          <caption className="sr-only">{`Placar exato: linhas = gols de ${jogo.mandante}, colunas = gols de ${jogo.visitante}`}</caption>
          <thead>
            <tr>
              <th scope="col" className="text-left font-semibold text-text-faint">
                <span className="sr-only">Gols</span>
              </th>
              {grade.celulas[0].map((_, f) => (
                <th key={f} scope="col" className="font-semibold text-text-dim">
                  {f}
                  <span className="sr-only"> de {jogo.visitante}</span>
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {grade.celulas.map((linha, c) => (
              <tr key={c}>
                <th scope="row" className="pr-1 text-left font-semibold whitespace-nowrap text-text-dim">
                  {c}
                  <span className="sr-only"> de {jogo.mandante}</span>
                </th>
                {linha.map((s, f) => (
                  // title tambem na celula: botao desabilitado nao mostra tooltip em todo navegador.
                  <td key={f} className="min-w-[64px]" title={s && acimaDoLimite(s.odd, cap) ? "acima do limite da casa" : undefined}>
                    {s ? (
                      <BotaoOdd
                        jogo={jogo}
                        mercado={mercado}
                        selecao={s}
                        bloqueada={bloqueada}
                        rotulo={`${c}-${f}`}
                        className="w-full"
                        acimaDoLimite={acimaDoLimite(s.odd, cap)}
                      />
                    ) : null}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
        {grade.outro && (
          <div className="mt-2 max-w-xs">
            <BotaoOdd
              jogo={jogo}
              mercado={mercado}
              selecao={grade.outro}
              bloqueada={bloqueada}
              variante="larga"
              rotulo={grade.outro.rotulo}
              acimaDoLimite={acimaDoLimite(grade.outro.odd, cap)}
            />
          </div>
        )}
      </div>
    </details>
  );
}

/** Mercado fechado: "Suspenso" no ao vivo (volta a abrir com o proximo preco), "Fechado" no pre-jogo. */
function SeloFechado({ jogo }: { jogo: Jogo }) {
  return <span className="pill pill-neutral">{jogoAoVivo(jogo) ? "Suspenso" : "Fechado"}</span>;
}

/** .match: liga + pais, os dois times com escudo, estrela, e a faixa .info. */
function CabecalhoJogo({ jogo }: { jogo: Jogo }) {
  const descricao = `${jogo.mandante} x ${jogo.visitante}`;
  const info = itensMatchInfo(jogo);
  const comEscudo = !semEscudo(esporteDoJogo(jogo)); // tenis: jogadores, sem escudo

  return (
    <section aria-label="Informações do jogo" className="cartao mb-4 overflow-hidden">
      {(jogo.liga || jogo.pais) && (
        <div className="flex items-center gap-2.5 border-b border-line-soft px-5 py-2.5">
          {comEscudo ? (
            <Escudo nome={jogo.liga ?? jogo.pais ?? null} logoUrl={jogo.ligaLogoUrl} className="size-[30px] rounded-lg text-mini text-amber-ink" />
          ) : (
            <IconeEsporte className="size-[30px] rounded-lg" tamanho={16} />
          )}
          <div className="min-w-0">
            {jogo.liga && <p className="truncate text-corpo leading-tight font-bold">{jogo.liga}</p>}
            {jogo.pais && (
              <p className="flex items-center gap-1.5 text-xs text-text-faint">
                <Bandeira pais={jogo.pais} />
                {jogo.pais}
              </p>
            )}
          </div>
          {jogoAoVivo(jogo) && <SeloAoVivo className="ml-auto" />}
        </div>
      )}

      <div className="flex items-center gap-4 border-b border-line-soft px-5 py-3">
        <h1 className="flex flex-1 items-center justify-center gap-5 text-center">
          <Time nome={jogo.mandante} logoUrl={jogo.mandanteLogoUrl} competicao={jogo.competicao} comEscudo={comEscudo} />
          {jogoAoVivo(jogo) && (textoPlacar(jogo.aoVivo) || jogo.aoVivo?.segundosJogados != null) ? (
            <PlacarAoVivo aoVivo={jogo.aoVivo} comRelogio={esporteDoJogo(jogo) === "futebol"} destaque />
          ) : (
            <span className="font-heading text-xl font-extrabold text-text-faint italic">
              <span aria-hidden>x</span>
              <span className="sr-only"> contra </span>
            </span>
          )}
          <Time nome={jogo.visitante} logoUrl={jogo.visitanteLogoUrl} competicao={jogo.competicao} comEscudo={comEscudo} />
        </h1>
        <EstrelaFavorito tipo="jogo" id={jogo.jogo} rotulo={descricao} tamanho={22} />
      </div>

      {info.length > 0 && (
        <ul className="flex flex-wrap gap-x-6 gap-y-2 bg-surface-2 px-5 py-2.5">
          {info.map((i) => (
            <ItemInfo key={i.tipo} item={i} />
          ))}
        </ul>
      )}
    </section>
  );
}

function Time({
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
    <span className="flex min-w-0 flex-1 flex-col items-center gap-2">
      {comEscudo && <EscudoTime nome={nome} logoUrl={logoUrl} competicao={competicao} contexto="evento" />}
      <span className="max-w-full text-destaque font-bold break-words">{nome}</span>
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
    <li className="flex items-center gap-2 text-corpo text-text-dim">
      <Icone aria-hidden size={15} strokeWidth={2} className="shrink-0 text-text-faint" />
      <span>{conteudo}</span>
    </li>
  );
}

/**
 * Cabecalho clicavel do bloco (summary): o clique (e Enter/Espaco, que o navegador converte em clique) alterna pelo
 * estado da pagina, nao pelo toggle nativo do details, para o React continuar dono do "open".
 */
function cabecalho(onAlternar: () => void) {
  return {
    className:
      "flex cursor-pointer list-none items-center gap-2.5 px-4 py-3 select-none [&::-webkit-details-marker]:hidden",
    onClick: (e: { preventDefault: () => void }) => {
      e.preventDefault();
      onAlternar();
    },
  };
}

/** .mgroup: titulo do bloco, seletor de linha (opcional) e as selecoes em botoes largos; abre e fecha (fechado salvo o topo). */
function GrupoMercado({
  jogo,
  titulo,
  mercado,
  bloqueada,
  antes = null,
  rotulo,
  aberto,
  onAlternar,
}: {
  jogo: Jogo;
  titulo: string;
  mercado: Mercado;
  bloqueada: boolean;
  antes?: ReactNode;
  rotulo?: (s: Selecao) => string;
} & Colapso) {
  // Celular: uma selecao por linha (rotulo inteiro, nada corta: "Empate ou Corinthians", "Menos de 2.5").
  // A partir de sm, 2 ou 3 colunas.
  // Colunas pela largura do CARD (container query), nao da tela: na grade de 2-3 colunas o card e estreito.
  const colunas = mercado.selecoes.length === 2 ? "grid-cols-1 @xs:grid-cols-2" : "grid-cols-1 @md:grid-cols-3";
  return (
    <details open={aberto} className="group cartao @container min-w-0 overflow-hidden">
      <summary {...cabecalho(onAlternar)}>
        <h3 className="titulo-secao text-base">{titulo}</h3>
        {!mercado.aberto && <SeloFechado jogo={jogo} />}
        <ChevronDown
          aria-hidden
          size={18}
          strokeWidth={2}
          className="ml-auto shrink-0 text-text-faint transition-transform group-open:rotate-180"
        />
      </summary>
      {antes}
      <div className={`grid gap-2 px-4 pb-4 ${colunas}`}>
        {mercado.selecoes.map((s) => (
          <BotaoOdd
            key={s.selecao}
            jogo={jogo}
            mercado={mercado}
            selecao={s}
            bloqueada={bloqueada}
            variante="larga"
            rotulo={rotulo ? rotulo(s) : s.rotulo}
          />
        ))}
      </div>
    </details>
  );
}
