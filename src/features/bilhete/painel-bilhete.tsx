"use client";

import { useQueries, useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useRef, useState } from "react";
import { Trash2, X } from "lucide-react";
import { chaveBilhetes } from "@/features/bilhetes/api";
import { chaveConta, chaveExtrato, chaveSaldo, useConta } from "@/features/conta/api";
import { AvisoContaBloqueada } from "@/features/conta/componentes";
import { contaBloqueada, MOTIVO_CONTA_BLOQUEADA } from "@/features/conta/estado";
import { loginComRetorno } from "@/features/identidade/proximo";
import { chaveCriarAposta, opcoesCotacao } from "@/features/criar-aposta/api";
import { assinaturaPrecos } from "@/features/criar-aposta/regras";
import { buscarJogos, chaveJogosDe, precosPorSelecao, useJogos } from "@/features/jogos/api";
import { classeRealce, classeRealceTexto, useRealceOdd } from "@/features/jogos/realce-odd";
import { formatoOdd, formatoReais } from "@/lib/formatos";
import {
  assinaturaEnvio,
  jogosRepetidos,
  mensagemJogoRepetido,
  oddTotalDasPernas,
  pernasDoBilhete,
  produtoIngenuo,
  tipoAutomatico,
  turbinadaDoBilhete,
  useBilhete,
  type OddAlterada,
  type Perna,
  type SelecaoBilhete,
} from "@/store/bilhete";
import { useAuth } from "@/store/auth";
import { montarAposta, useApostar, type ResultadoAposta } from "./api";

type Aviso =
  | { tipo: "aceita"; resultado: Extract<ResultadoAposta, { tipo: "aceita" }> }
  | { tipo: "recusada"; motivo: string; oddsAlteradas?: OddAlterada[] }
  | { tipo: "bloqueada" }
  | { tipo: "erro"; mensagem: string };

/**
 * Conteudo do bilhete flutuante (.slip do redesign): UMA aposta com PERNAS agrupadas por jogo (selecao simples
 * ou bloco same-game do "Criar aposta", com a odd combinada da casa e o produto ingenuo riscado), rotulo
 * automatico (1 perna = Simples, 2+ = Multipla), um valor, odd total (produto das pernas) e retorno. A odd
 * total aqui e so exibicao: a casa re-cota tudo no aceite. Quem posiciona, abre e fecha e o BilheteFlutuante.
 */
export function PainelBilhete({ idTitulo, onFechar }: { idTitulo: string; /** Sem: bilhete ancorado (sem fechar). */ onFechar?: () => void }) {
  const { selecoes, remover, limpar, atualizarOdds, requestIdPara } = useBilhete();
  const enviando = useRef(false);
  // O cliente da aposta e o do token. O backend ainda le clienteId do corpo, entao vai la tambem.
  const clienteId = useAuth((s) => s.usuario?.clientId ?? null);
  // Visitante (vitrine publica): monta o bilhete a vontade; para apostar, entra.
  const logado = useAuth((s) => s.usuario !== null);
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const apostar = useApostar();
  const [valor, setValor] = useState("10");
  const [aviso, setAviso] = useState<Aviso | null>(null);
  // Conta bloqueada: o fluxo de aposta some e fica so o aviso (o backend recusa de qualquer jeito).
  const conta = useConta(clienteId);
  const bloqueada = contaBloqueada(conta.data);

  const pernas = pernasDoBilhete(selecoes);
  const tipo = tipoAutomatico(pernas);
  // Cada bloco same-game e cotado pela casa (odd combinada por correlacao); refaz quando os precos do jogo mudam.
  // So os jogos do bilhete (nao o book inteiro): a mesma consulta serve o "odd mudou" abaixo.
  const idsJogos = [...new Set(selecoes.map((s) => s.jogo))].sort();
  const filtroJogos = { jogo: idsJogos };
  // Direto na API (sem borda): o bilhete precisa do preco vigente.
  const jogos = useJogos(filtroJogos, { enabled: idsJogos.length > 0, direto: true }).data;
  const blocos = pernas.filter((p): p is Extract<Perna, { tipo: "sameGame" }> => p.tipo === "sameGame");
  // Odd Turbinada: o bilhete e exatamente o bloco dela e a odd e a da oferta (sem re-cotar).
  const oferta = turbinadaDoBilhete(selecoes) !== null ? (selecoes[0]?.turbinada ?? null) : null;
  const cotacoes = useQueries({
    queries: blocos.map((b) => {
      const jogo = jogos?.find((j) => j.jogo === b.jogo);
      const comoPernas = b.selecoes.map((s) => ({ selecao: s.selecao, mercado: s.mercado, descricao: s.rotulo }));
      const opcoes = opcoesCotacao(
        b.selecoes.map((s) => s.selecao),
        jogo ? assinaturaPrecos(jogo, comoPernas) : "",
      );
      return oferta ? { ...opcoes, enabled: false } : opcoes;
    }),
  });
  const cotacaoPorJogo = new Map(blocos.map((b, i) => [b.jogo, cotacoes[i]] as const));
  const oddsBlocos = new Map(
    blocos.map((b, i) => [b.jogo, oferta ? oferta.oddBloco : cotacoes[i].data?.motivo ? null : (cotacoes[i].data?.odd ?? null)] as const),
  );
  const oddTotal = oddTotalDasPernas(pernas, oddsBlocos);
  const cotando = cotacoes.some((c) => c.isFetching);

  const valorNumero = Number(valor.replace(",", "."));
  const valorValido = Number.isFinite(valorNumero) && valorNumero > 0;
  // UMA perna por jogo (a casa recusa; aqui o bilhete ja avisa e trava o botao). O bloco same-game conta como uma.
  const repetidos = jogosRepetidos(selecoes);
  const jogosComRepeticao = new Set(repetidos.map((r) => r.jogo));
  const quantidadeOk = pernas.length > 0 && repetidos.length === 0 && oddTotal !== null;
  const podeApostar = clienteId !== null && quantidadeOk && !cotando && valorValido && !apostar.isPending;

  async function enviar() {
    // Trava sincrona: um duplo clique chega antes de o isPending re-renderizar o botao desabilitado.
    if (!clienteId || enviando.current) return;
    enviando.current = true;
    setAviso(null);
    const oddsVistas = new Map([...oddsBlocos].filter((e): e is [string, number] => e[1] !== null));
    const corpo = montarAposta({ clienteId, selecoes, valor: valorNumero, requestId: "", oddsBlocos: oddsVistas });
    // Idempotencia: o mesmo conteudo reusa o requestId da tentativa (o backend devolve o mesmo bilhete, nao cria outro).
    const req = { ...corpo, requestId: requestIdPara(assinaturaEnvio(corpo)) };

    try {
      const resultado = await apostar.mutateAsync(req);

      if (resultado.tipo === "aceita") {
        limpar();
        setAviso({ tipo: "aceita", resultado });
        // Saldo caiu e ha um bilhete novo em Minhas apostas.
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: chaveSaldo(clienteId) }),
          queryClient.invalidateQueries({ queryKey: chaveExtrato(clienteId) }),
          queryClient.invalidateQueries({ queryKey: chaveBilhetes }),
        ]);
        return;
      }

      const motivo = resultado.resposta.motivo ?? "aposta recusada";
      if (motivo === MOTIVO_CONTA_BLOQUEADA) {
        // Bloqueada depois que a tela carregou: atualiza o estado (o painel passa a mostrar o aviso).
        setAviso({ tipo: "bloqueada" });
        await queryClient.invalidateQueries({ queryKey: chaveConta(clienteId) });
        return;
      }
      if (motivo === "odd mudou") {
        // Busca o book de novo, para a lista mostrar o preco novo, e atualiza o bilhete com ele.
        // Os blocos same-game sao re-cotados (a odd combinada nova aparece no bilhete).
        const jogos = await queryClient.fetchQuery({ queryKey: chaveJogosDe(filtroJogos), queryFn: () => buscarJogos(filtroJogos, { direto: true }), staleTime: 0 });
        await queryClient.invalidateQueries({ queryKey: chaveCriarAposta });
        setAviso({ tipo: "recusada", motivo, oddsAlteradas: atualizarOdds(precosPorSelecao(jogos)) });
        return;
      }
      setAviso({ tipo: "recusada", motivo });
    } catch (e) {
      // Erro de rede/servidor: a tentativa fica guardada; reenviar o mesmo bilhete reusa o requestId (sem duplicar).
      setAviso({ tipo: "erro", mensagem: e instanceof Error ? e.message : String(e) });
    } finally {
      enviando.current = false;
    }
  }

  const cabecalho = (
    <div className="flex shrink-0 items-center gap-2.5 border-b border-line-soft px-4 py-3">
      <h2 id={idTitulo} className="titulo-secao text-lg">
        Bilhete <span className="font-sans text-destaque font-bold not-italic text-text-dim tabular-nums">({selecoes.length})</span>
      </h2>
      {selecoes.length > 0 && !bloqueada && (
        <button
          type="button"
          onClick={limpar}
          className="ml-auto flex items-center gap-1 rounded-md px-1.5 py-1 text-xs font-semibold text-text-faint hover:text-foreground"
        >
          <Trash2 aria-hidden size={13} strokeWidth={2} />
          Limpar
        </button>
      )}
      {onFechar && (
        <button
          type="button"
          onClick={onFechar}
          aria-label="Fechar bilhete"
          className={`${selecoes.length > 0 && !bloqueada ? "" : "ml-auto"} grid place-items-center rounded-md p-1 text-text-faint hover:text-foreground`}
        >
          <X aria-hidden size={18} strokeWidth={2} />
        </button>
      )}
    </div>
  );

  if (bloqueada) {
    return (
      <>
        {cabecalho}
        <div className="p-4">
          <AvisoContaBloqueada desde={conta.data?.bloqueio?.em} />
        </div>
      </>
    );
  }

  return (
    <>
      {cabecalho}

      {selecoes.length === 0 ? (
        // Logo depois de uma aposta aceita o bilhete esta vazio, mas a confirmacao (aviso) e o que importa.
        aviso === null && <p className="px-5 py-8 text-center text-corpo text-text-faint">Clique numa odd para montar seu bilhete.</p>
      ) : (
        // .legs: so a lista rola; cabecalho e rodape ficam fixos no painel. Agrupada por jogo.
        <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-4 py-1.5">
          {agruparPorJogo(pernas).map(({ jogo, descricaoJogo, pernas: doJogo }) => (
            <li key={jogo} className="border-b border-line-soft py-3 last:border-b-0">
              <p className="truncate text-xs font-semibold text-text-faint">{descricaoJogo}</p>
              {jogosComRepeticao.has(jogo) && (
                <p className="mt-0.5 text-mini font-semibold text-destructive">Este jogo está em mais de uma perna</p>
              )}
              {doJogo.map((p) =>
                p.tipo === "simples" ? (
                  <PernaSimples key={p.selecao.selecao} s={p.selecao} onRemover={remover} />
                ) : (
                  <PernaSameGame
                    key={`sgm:${p.jogo}`}
                    perna={p}
                    oferta={oferta}
                    odd={oddsBlocos.get(p.jogo) ?? null}
                    motivo={cotacaoPorJogo.get(p.jogo)?.data?.motivo ?? null}
                    cotando={cotacaoPorJogo.get(p.jogo)?.isFetching ?? false}
                    erro={cotacaoPorJogo.get(p.jogo)?.isError ?? false}
                    onRemover={remover}
                  />
                ),
              )}
            </li>
          ))}
        </ul>
      )}

      {selecoes.length > 0 && (
        <div className="shrink-0 space-y-2.5 border-t border-line-soft px-4 py-3 text-corpo">
          <div className="flex justify-between">
            <span className="text-text-dim">
              {tipo === "Multipla" ? "Múltipla" : "Simples"} · {pernas.length} {pernas.length === 1 ? "perna" : "pernas"}
            </span>
            <span className="font-bold tabular-nums">
              {oddTotal !== null ? <>Odd total {formatoOdd.format(oddTotal)}</> : <span className="font-normal text-text-faint">Cotando…</span>}
            </span>
          </div>
          <label className="flex items-center gap-2.5 rounded-md border border-border bg-surface-2 px-3 py-2.5 focus-within:border-primary">
            <span className="text-mini tracking-[0.05em] text-text-faint uppercase">Valor da aposta (R$)</span>
            <input
              inputMode="decimal"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              className="ml-auto w-24 min-w-0 bg-transparent text-right text-destaque font-bold tabular-nums outline-none"
            />
          </label>
          {valorValido && quantidadeOk && oddTotal !== null && (
            <div className="flex items-center justify-between">
              <span className="text-text-dim">Retorno potencial</span>
              <span className="text-base font-extrabold tabular-nums text-amber-ink">{formatoReais.format(valorNumero * oddTotal)}</span>
            </div>
          )}
          {logado && clienteId === null && (
            <p className="text-mini text-text-faint">Só clientes apostam: entre com uma conta de cliente.</p>
          )}
          {repetidos.map((r) => (
            <p key={r.jogo} role="alert" className="text-xs font-semibold text-destructive">
              {mensagemJogoRepetido(r)}
            </p>
          ))}

          {!logado ? (
            <Link
              href={loginComRetorno(pathname)}
              className="block w-full rounded-md bg-primary p-3 text-center text-destaque font-bold text-primary-foreground transition-colors hover:bg-orange-deep"
            >
              Entrar para apostar
            </Link>
          ) : (
            <button
              onClick={enviar}
              disabled={!podeApostar}
              className="w-full rounded-md bg-primary p-3 text-destaque font-bold text-primary-foreground transition-colors hover:bg-orange-deep disabled:cursor-not-allowed disabled:bg-surface-3 disabled:text-text-faint"
            >
              {apostar.isPending ? "Enviando…" : "Apostar"}
            </button>
          )}
        </div>
      )}

      {aviso?.tipo === "bloqueada" ? (
        <div className="shrink-0 px-4 pb-4">
          <AvisoContaBloqueada desde={conta.data?.bloqueio?.em} />
        </div>
      ) : (
        aviso && <AvisoAposta aviso={aviso} onFechar={() => setAviso(null)} />
      )}
    </>
  );
}

/** Pernas agrupadas por jogo, na ordem do bilhete. */
function agruparPorJogo(pernas: readonly Perna[]) {
  const grupos: { jogo: string; descricaoJogo: string; pernas: Perna[] }[] = [];
  for (const p of pernas) {
    const g = grupos.find((x) => x.jogo === p.jogo);
    if (g) g.pernas.push(p);
    else grupos.push({ jogo: p.jogo, descricaoJogo: p.descricaoJogo, pernas: [p] });
  }
  return grupos;
}

function BotaoRemover({ s, onRemover }: { s: SelecaoBilhete; onRemover: (selecao: string) => void }) {
  return (
    <button
      type="button"
      onClick={() => onRemover(s.selecao)}
      aria-label={`Remover ${s.rotulo} (${s.descricaoJogo})`}
      className="ml-auto grid shrink-0 place-items-center rounded-md p-0.5 text-text-faint hover:text-destructive"
    >
      <X aria-hidden size={15} strokeWidth={2} />
    </button>
  );
}

function PernaSimples({ s, onRemover }: { s: SelecaoBilhete; onRemover: (selecao: string) => void }) {
  return (
    <div className="mt-1.5">
      <div className="flex items-start gap-2">
        <p className="min-w-0 text-sm font-semibold">{s.rotulo}</p>
        <BotaoRemover s={s} onRemover={onRemover} />
      </div>
      <div className="mt-0.5 flex items-center gap-2">
        <span className="min-w-0 truncate text-xs text-text-dim">{s.nomeMercado}</span>
        <OddDoBilhete odd={s.odd} />
      </div>
    </div>
  );
}

/** Bloco same-game: os mercados do jogo e a odd COMBINADA da casa, com o produto ingenuo riscado ao lado. */
function PernaSameGame({
  perna,
  oferta,
  odd,
  motivo,
  cotando,
  erro,
  onRemover,
}: {
  perna: Extract<Perna, { tipo: "sameGame" }>;
  /** Odd Turbinada no bilhete: o rotulo e, riscado, o preco do Criar aposta (no lugar do produto ingenuo). */
  oferta: SelecaoBilhete["turbinada"] | null;
  odd: number | null;
  motivo: string | null;
  cotando: boolean;
  erro: boolean;
  onRemover: (selecao: string) => void;
}) {
  const ingenuo = produtoIngenuo(perna.selecoes);
  return (
    <div className="mt-1.5 rounded-md border border-line-soft bg-surface-2 px-2.5 py-2">
      <p className="text-mini font-bold tracking-[0.05em] text-amber-ink uppercase">
        {oferta ? "Odd turbinada" : "Criar aposta"}
      </p>
      <ul className="mt-1 space-y-1">
        {perna.selecoes.map((s) => (
          <li key={s.selecao} className="flex items-start gap-2">
            <span className="min-w-0 text-corpo">
              <b className="font-semibold">{s.rotulo}</b> <span className="text-xs text-text-dim">· {s.nomeMercado}</span>
            </span>
            <BotaoRemover s={s} onRemover={onRemover} />
          </li>
        ))}
      </ul>
      <div className="mt-1.5 flex items-baseline justify-end gap-2 border-t border-line-soft pt-1.5" aria-live="polite">
        {motivo ? (
          <span className="text-xs font-semibold text-destructive">{motivo}</span>
        ) : odd !== null ? (
          <>
            {oferta ? (
              oferta.oddBlocoOriginal < odd && (
                <span className="text-xs text-text-faint line-through tabular-nums" title="Preço do Criar aposta (sem o boost)">
                  {formatoOdd.format(oferta.oddBlocoOriginal)}
                </span>
              )
            ) : (
              Math.abs(ingenuo - odd) >= 0.005 && (
                <span className="text-xs text-text-faint line-through tabular-nums" title="Multiplicação simples das odds">
                  {formatoOdd.format(ingenuo)}
                </span>
              )
            )}
            <span className={cotando ? "opacity-60" : ""}>
              <OddDoBilhete odd={odd} />
            </span>
          </>
        ) : erro ? (
          <span className="text-xs text-destructive">Não foi possível cotar.</span>
        ) : (
          <span className="text-xs text-text-faint">Cotando…</span>
        )}
      </div>
    </div>
  );
}

function AvisoAposta({ aviso, onFechar }: { aviso: Exclude<Aviso, { tipo: "bloqueada" }>; onFechar: () => void }) {
  const estilo =
    aviso.tipo === "aceita"
      ? "border-ok-line text-ok-fg"
      : aviso.tipo === "recusada"
        ? "border-wait-line text-wait-text"
        : "border-bad-line text-bad-text";

  return (
    <div role="status" className={`mx-4 mb-4 shrink-0 rounded-md border bg-surface-2 px-3 py-2.5 text-xs ${estilo}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          {aviso.tipo === "aceita" && <ApostaAceita resultado={aviso.resultado} />}
          {aviso.tipo === "recusada" && (
            <>
              <p className="font-semibold">Aposta recusada: {aviso.motivo}</p>
              {aviso.oddsAlteradas && aviso.oddsAlteradas.length > 0 && (
                <ul className="text-text-dim">
                  {aviso.oddsAlteradas.map((o) => (
                    <li key={o.selecao}>
                      {o.rotulo}: {formatoOdd.format(o.de)} →{" "}
                      {o.para === null ? "indisponível (removida)" : formatoOdd.format(o.para)}
                    </li>
                  ))}
                </ul>
              )}
              {aviso.oddsAlteradas && <p>Confira o bilhete atualizado e aposte de novo.</p>}
            </>
          )}
          {aviso.tipo === "erro" && <p className="font-semibold">Erro ao apostar: {aviso.mensagem}</p>}
        </div>
        <button type="button" onClick={onFechar} aria-label="Fechar aviso" className="text-text-faint hover:text-foreground">
          <X aria-hidden size={14} strokeWidth={2} />
        </button>
      </div>
    </div>
  );
}

function ApostaAceita({ resultado }: { resultado: Extract<ResultadoAposta, { tipo: "aceita" }> }) {
  const r = resultado.resposta;
  return (
    <>
      <p className="font-semibold">
        Aposta aceita{r.mesaDeRisco ? " (em análise pela mesa de risco)" : ""}
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 text-foreground">
        <dt className="text-text-dim">Bilhete</dt>
        <dd className="truncate font-mono">{r.bilheteId}</dd>
        <dt className="text-text-dim">Valor</dt>
        <dd className="font-semibold tabular-nums">{formatoReais.format(resultado.valor)}</dd>
        <dt className="text-text-dim">Odd total</dt>
        <dd className="font-semibold tabular-nums">{r.oddTotal != null ? formatoOdd.format(r.oddTotal) : "–"}</dd>
        <dt className="text-text-dim">Prêmio potencial</dt>
        <dd className="font-semibold tabular-nums">
          {r.premioPotencial != null ? formatoReais.format(r.premioPotencial) : "–"}
        </dd>
      </dl>
    </>
  );
}

/** Odd de uma selecao do bilhete; realca (verde/vermelho, ~1s) quando muda em tempo real. */
function OddDoBilhete({ odd }: { odd: number }) {
  const realce = useRealceOdd(odd);
  return (
    <span
      key={realce.n}
      className={`ml-auto rounded px-1 text-sm font-extrabold tabular-nums ${classeRealce(realce.direcao)} ${classeRealceTexto(realce.direcao)}`}
    >
      {formatoOdd.format(odd)}
    </span>
  );
}
