"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { Trash2, X } from "lucide-react";
import { chaveBilhetes } from "@/features/bilhetes/api";
import { chaveConta, chaveExtrato, chaveSaldo, useConta } from "@/features/conta/api";
import { AvisoContaBloqueada } from "@/features/conta/componentes";
import { contaBloqueada, MOTIVO_CONTA_BLOQUEADA } from "@/features/conta/estado";
import { loginComRetorno } from "@/features/identidade/proximo";
import { buscarJogos, chaveJogos, precosPorSelecao } from "@/features/jogos/api";
import { classeRealce, classeRealceTexto, useRealceOdd } from "@/features/jogos/realce-odd";
import { formatoOdd, formatoReais } from "@/lib/formatos";
import { jogosRepetidos, mensagemJogoRepetido, useBilhete, type OddAlterada } from "@/store/bilhete";
import { useAuth } from "@/store/auth";
import { montarAposta, useApostar, type ResultadoAposta } from "./api";

type Aviso =
  | { tipo: "aceita"; resultado: Extract<ResultadoAposta, { tipo: "aceita" }> }
  | { tipo: "recusada"; motivo: string; oddsAlteradas?: OddAlterada[] }
  | { tipo: "bloqueada" }
  | { tipo: "erro"; mensagem: string };

/**
 * Conteudo do bilhete flutuante (.slip do redesign): selecoes, simples/multipla, valor e envio. A odd
 * total aqui e so exibicao. Quem posiciona, abre e fecha e o BilheteFlutuante.
 */
export function PainelBilhete({ idTitulo, onFechar }: { idTitulo: string; onFechar: () => void }) {
  const { selecoes, tipo, remover, definirTipo, limpar, atualizarOdds } = useBilhete();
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

  const oddTotal = selecoes.reduce((produto, s) => produto * s.odd, 1);
  const valorNumero = Number(valor.replace(",", "."));
  const valorValido = Number.isFinite(valorNumero) && valorNumero > 0;
  // Multipla padrao: UMA selecao por jogo (a casa recusa; aqui o bilhete ja avisa e trava o botao).
  const repetidos = tipo === "Multipla" ? jogosRepetidos(selecoes) : [];
  const jogosComRepeticao = new Set(repetidos.map((r) => r.jogo));
  const quantidadeOk = (tipo === "Simples" ? selecoes.length === 1 : selecoes.length >= 2) && repetidos.length === 0;
  const podeApostar = clienteId !== null && selecoes.length > 0 && quantidadeOk && valorValido && !apostar.isPending;

  async function enviar() {
    if (!clienteId) return;
    setAviso(null);
    const req = montarAposta({ clienteId, tipo, selecoes, valor: valorNumero, requestId: crypto.randomUUID() });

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
        const jogos = await queryClient.fetchQuery({ queryKey: chaveJogos, queryFn: buscarJogos, staleTime: 0 });
        setAviso({ tipo: "recusada", motivo, oddsAlteradas: atualizarOdds(precosPorSelecao(jogos)) });
        return;
      }
      setAviso({ tipo: "recusada", motivo });
    } catch (e) {
      setAviso({ tipo: "erro", mensagem: e instanceof Error ? e.message : String(e) });
    }
  }

  const cabecalho = (
    <div className="flex shrink-0 items-center gap-2.5 border-b border-line-soft px-[15px] py-[13px]">
      <h2 id={idTitulo} className="titulo-secao text-[17px]">
        Bilhete <span className="font-sans text-[15px] font-bold not-italic text-text-dim tabular-nums">({selecoes.length})</span>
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
      <button
        type="button"
        onClick={onFechar}
        aria-label="Fechar bilhete"
        className={`${selecoes.length > 0 && !bloqueada ? "" : "ml-auto"} grid place-items-center rounded-md p-1 text-text-faint hover:text-foreground`}
      >
        <X aria-hidden size={18} strokeWidth={2} />
      </button>
    </div>
  );

  if (bloqueada) {
    return (
      <>
        {cabecalho}
        <div className="p-[15px]">
          <AvisoContaBloqueada desde={conta.data?.bloqueio?.em} />
        </div>
      </>
    );
  }

  return (
    <>
      {cabecalho}

      <div className="mx-[15px] mt-3 mb-1.5 flex shrink-0 rounded-full border border-border bg-surface-2 p-[3px]" role="tablist">
        {(["Simples", "Multipla"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tipo === t}
            onClick={() => definirTipo(t)}
            className={[
              "flex-1 rounded-full p-[7px] text-[12.5px] font-semibold transition-colors",
              tipo === t ? "bg-primary text-primary-foreground" : "text-text-dim hover:text-foreground",
            ].join(" ")}
          >
            {t === "Multipla" ? "Múltipla" : t}
          </button>
        ))}
      </div>

      {selecoes.length === 0 ? (
        // Logo depois de uma aposta aceita o bilhete esta vazio, mas a confirmacao (aviso) e o que importa.
        aviso === null && <p className="px-5 py-[30px] text-center text-[13px] text-text-faint">Clique numa odd para montar seu bilhete.</p>
      ) : (
        // .legs: so a lista rola; cabecalho e rodape ficam fixos no painel.
        <ul className="min-h-0 flex-1 overflow-y-auto overscroll-contain px-[15px] py-1.5">
          {selecoes.map((s) => (
            <li key={s.selecao} className="border-b border-line-soft py-[11px] last:border-b-0">
              <div className="flex items-start gap-2">
                <p className="min-w-0 text-[13.5px] font-semibold">{s.rotulo}</p>
                <button
                  type="button"
                  onClick={() => remover(s.selecao)}
                  aria-label={`Remover ${s.rotulo} (${s.descricaoJogo})`}
                  className="ml-auto grid shrink-0 place-items-center rounded-md p-0.5 text-text-faint hover:text-destructive"
                >
                  <X aria-hidden size={15} strokeWidth={2} />
                </button>
              </div>
              <p className="mt-0.5 truncate text-[11.5px] text-text-faint">{s.descricaoJogo}</p>
              {jogosComRepeticao.has(s.jogo) && (
                <p className="mt-0.5 text-[11px] font-semibold text-destructive">Mesmo jogo de outra seleção do bilhete</p>
              )}
              <div className="mt-1.5 flex items-center gap-2">
                <span className="min-w-0 truncate text-[11.5px] text-text-dim">{s.nomeMercado}</span>
                <OddDoBilhete odd={s.odd} />
              </div>
            </li>
          ))}
        </ul>
      )}

      {selecoes.length > 0 && (
        <div className="shrink-0 space-y-2.5 border-t border-line-soft px-[15px] py-[13px] text-[13px]">
          {tipo === "Multipla" && selecoes.length > 1 && (
            <div className="flex justify-between">
              <span className="text-text-dim">Odd total</span>
              <span className="font-bold tabular-nums">{formatoOdd.format(oddTotal)}</span>
            </div>
          )}
          <label className="flex items-center gap-2.5 rounded-[10px] border border-border bg-surface-2 px-3 py-2.5 focus-within:border-primary">
            <span className="text-[11px] tracking-[0.05em] text-text-faint uppercase">Valor da aposta (R$)</span>
            <input
              inputMode="decimal"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              className="ml-auto w-24 min-w-0 bg-transparent text-right text-[15px] font-bold tabular-nums outline-none"
            />
          </label>
          {valorValido && quantidadeOk && (
            <div className="flex items-center justify-between">
              <span className="text-text-dim">Retorno potencial</span>
              <span className="text-base font-extrabold tabular-nums text-amber-ink">{formatoReais.format(valorNumero * oddTotal)}</span>
            </div>
          )}
          {logado && clienteId === null && (
            <p className="text-[11px] text-text-faint">Só clientes apostam: entre com uma conta de cliente.</p>
          )}
          {repetidos.map((r) => (
            <p key={r.jogo} role="alert" className="text-[11.5px] font-semibold text-destructive">
              {mensagemJogoRepetido(r)}
            </p>
          ))}
          {!quantidadeOk && repetidos.length === 0 && (
            <p className="text-[11px] text-text-faint">
              {tipo === "Simples"
                ? "Simples aceita uma seleção só: remova as outras ou troque para Múltipla."
                : "Múltipla precisa de pelo menos duas seleções."}
            </p>
          )}
          {!logado ? (
            <Link
              href={loginComRetorno(pathname)}
              className="block w-full rounded-[11px] bg-primary p-[13px] text-center text-[15px] font-bold text-primary-foreground transition-colors hover:bg-orange-deep"
            >
              Entrar para apostar
            </Link>
          ) : (
            <button
              onClick={enviar}
              disabled={!podeApostar}
              className="w-full rounded-[11px] bg-primary p-[13px] text-[15px] font-bold text-primary-foreground transition-colors hover:bg-orange-deep disabled:cursor-not-allowed disabled:bg-surface-3 disabled:text-text-faint"
            >
              {apostar.isPending ? "Enviando…" : "Apostar"}
            </button>
          )}
        </div>
      )}

      {aviso?.tipo === "bloqueada" ? (
        <div className="shrink-0 px-[15px] pb-[15px]">
          <AvisoContaBloqueada desde={conta.data?.bloqueio?.em} />
        </div>
      ) : (
        aviso && <AvisoAposta aviso={aviso} onFechar={() => setAviso(null)} />
      )}
    </>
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
    <div role="status" className={`mx-[15px] mb-[15px] shrink-0 rounded-[10px] border bg-surface-2 px-3 py-2.5 text-xs ${estilo}`}>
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
