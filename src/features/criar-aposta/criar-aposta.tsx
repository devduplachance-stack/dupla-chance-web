"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { X } from "lucide-react";
import { useApostar } from "@/features/bilhete/api";
import { chaveBilhetes } from "@/features/bilhetes/api";
import { chaveConta, chaveExtrato, chaveSaldo } from "@/features/conta/api";
import { MOTIVO_CONTA_BLOQUEADA } from "@/features/conta/estado";
import { loginComRetorno } from "@/features/identidade/proximo";
import type { Jogo } from "@/features/jogos/api";
import { formatoOdd, formatoReais } from "@/lib/formatos";
import { useAuth } from "@/store/auth";
import { useCotacaoCriarAposta } from "./api";
import {
  alternarPerna,
  assinaturaPrecos,
  GOLS_GRADE,
  idPlacarExato,
  MAX_PERNAS,
  mercadoPlacarExato,
  mercadosCobertos,
  montarApostaCriarAposta,
  type PernaCriarAposta,
} from "./regras";

type Aviso = { tipo: "aceita"; premio: number | null } | { tipo: "recusada"; motivo: string } | { tipo: "erro"; mensagem: string };

/**
 * Modo "Criar aposta" do detalhe do jogo (futebol, pre-jogo): o cliente junta pernas do MESMO jogo (resultado,
 * total de gols, ambas marcam, handicap de gols, placar exato) e ve a odd combinada da casa, que considera a
 * correlacao (nao e o produto das odds) e ja vem com o fator global. Refaz a cotacao quando o book muda.
 * Limites (minimo, maximo de pernas, risco) sao da casa: a recusa aparece com o motivo dela.
 */
export function CriarAposta({ jogo, bloqueada }: { jogo: Jogo; bloqueada: boolean }) {
  const [pernas, setPernas] = useState<PernaCriarAposta[]>([]);
  const [valor, setValor] = useState("10");
  const [aviso, setAviso] = useState<Aviso | null>(null);
  const clienteId = useAuth((s) => s.usuario?.clientId ?? null);
  const pathname = usePathname();
  const queryClient = useQueryClient();
  const apostar = useApostar();

  const selecoes = pernas.map((p) => p.selecao);
  const cotacao = useCotacaoCriarAposta(selecoes, assinaturaPrecos(jogo, pernas));
  const dados = pernas.length >= 2 ? cotacao.data : undefined;
  const odd = dados?.odd ?? null;
  const valorNumero = Number(valor.replace(",", "."));
  const valorValido = Number.isFinite(valorNumero) && valorNumero > 0;
  const podeApostar = clienteId !== null && !bloqueada && odd !== null && !cotacao.isFetching && valorValido && !apostar.isPending;

  function alternar(perna: PernaCriarAposta) {
    setAviso(null);
    setPernas((atual) => alternarPerna(atual, perna));
  }

  async function enviar() {
    if (!clienteId || odd === null) return;
    setAviso(null);
    try {
      const r = await apostar.mutateAsync(
        montarApostaCriarAposta({ clienteId, jogo: jogo.jogo, pernas, oddCombinada: odd, valor: valorNumero, requestId: crypto.randomUUID() }),
      );
      if (r.tipo === "aceita") {
        setPernas([]);
        setAviso({ tipo: "aceita", premio: r.resposta.premioPotencial ?? null });
        await Promise.all([
          queryClient.invalidateQueries({ queryKey: chaveSaldo(clienteId) }),
          queryClient.invalidateQueries({ queryKey: chaveExtrato(clienteId) }),
          queryClient.invalidateQueries({ queryKey: chaveBilhetes }),
        ]);
        return;
      }
      const motivo = r.resposta.motivo ?? "aposta recusada";
      if (motivo === MOTIVO_CONTA_BLOQUEADA) await queryClient.invalidateQueries({ queryKey: chaveConta(clienteId) });
      if (motivo === "odd mudou") await cotacao.refetch(); // mostra a odd nova; o cliente confirma de novo
      setAviso({ tipo: "recusada", motivo: motivo === "odd mudou" ? "A odd combinada mudou. Confira a nova odd e aposte de novo." : motivo });
    } catch (e) {
      setAviso({ tipo: "erro", mensagem: e instanceof Error ? e.message : String(e) });
    }
  }

  const marcada = (selecao: string) => selecoes.includes(selecao);
  const classeBotao = (ativo: boolean) =>
    `flex min-h-11 items-center justify-between gap-2 rounded-lg border px-3 py-2 text-left text-[13px] font-semibold transition-colors ${
      ativo ? "border-amber bg-amber/15 text-foreground" : "border-line-soft bg-surface-2 text-text-dim hover:text-foreground"
    }`;

  return (
    <>
      <p className="mb-3 text-[12.5px] text-text-dim">
        Junte até {MAX_PERNAS} seleções deste jogo. A odd combinada considera que os mercados andam juntos (não é a multiplicação
        das odds). Escanteios, cartões e outros mercados seguem como apostas simples.
      </p>

      {mercadosCobertos(jogo).map((m) => (
        <section key={m.mercado} className="cartao mb-3 px-4 py-[13px]">
          <h3 className="titulo-secao mb-2 text-base">{m.nome}</h3>
          <div className={`grid gap-2 ${m.selecoes.length === 2 ? "grid-cols-2" : "grid-cols-1 sm:grid-cols-3"}`}>
            {m.selecoes.map((s) => (
              <button
                key={s.selecao}
                type="button"
                aria-pressed={marcada(s.selecao)}
                disabled={s.estado !== "Open" || s.odd === null}
                onClick={() => alternar({ selecao: s.selecao, mercado: m.mercado, descricao: `${m.nome} · ${s.rotulo}` })}
                className={`${classeBotao(marcada(s.selecao))} disabled:opacity-50`}
              >
                <span className="min-w-0 break-words">{s.rotulo}</span>
                {s.odd !== null && <span className="tabular-nums text-text-faint">{formatoOdd.format(s.odd)}</span>}
              </button>
            ))}
          </div>
        </section>
      ))}

      <section className="cartao mb-3 px-4 py-[13px]">
        <h3 className="titulo-secao mb-2 text-base">Placar exato</h3>
        <div className="grid grid-cols-5 gap-1.5">
          {Array.from({ length: GOLS_GRADE + 1 }, (_, c) =>
            Array.from({ length: GOLS_GRADE + 1 }, (_, f) => {
              const id = idPlacarExato(jogo.jogo, c, f);
              return (
                <button
                  key={id}
                  type="button"
                  aria-pressed={marcada(id)}
                  aria-label={`Placar exato ${jogo.mandante} ${c} x ${f} ${jogo.visitante}`}
                  onClick={() => alternar({ selecao: id, mercado: mercadoPlacarExato(jogo.jogo), descricao: `Placar exato · ${c} x ${f}` })}
                  className={`${classeBotao(marcada(id))} justify-center tabular-nums`}
                >
                  {c} x {f}
                </button>
              );
            }),
          )}
        </div>
      </section>

      <section aria-label="Sua aposta criada" className="cartao sticky bottom-3 z-10 px-4 py-[13px] shadow-lg">
        <h3 className="titulo-secao mb-2 text-base">
          Sua aposta <span className="font-sans text-sm font-bold not-italic text-text-dim">({pernas.length})</span>
        </h3>
        {pernas.length === 0 ? (
          <p className="text-[13px] text-text-dim">Escolha pelo menos duas seleções acima.</p>
        ) : (
          <ul className="mb-2 space-y-1">
            {pernas.map((p) => (
              <li key={p.selecao} className="flex items-center gap-2 text-[13px]">
                <span className="min-w-0 flex-1 break-words">{p.descricao}</span>
                <button
                  type="button"
                  onClick={() => alternar(p)}
                  aria-label={`Remover ${p.descricao}`}
                  className="grid place-items-center rounded-md p-1 text-text-faint hover:text-foreground"
                >
                  <X aria-hidden size={15} strokeWidth={2} />
                </button>
              </li>
            ))}
          </ul>
        )}

        {pernas.length >= 2 && (
          <div className="mb-2 flex items-baseline justify-between gap-2 border-t border-line-soft pt-2" aria-live="polite">
            <span className="text-[13px] text-text-dim">Odd combinada</span>
            {dados?.motivo ? (
              <span className="text-right text-[13px] font-semibold text-bad-text">{dados.motivo}</span>
            ) : odd !== null ? (
              <span className="text-right">
                {dados?.produtoIngenuo != null && dados.produtoIngenuo !== odd && (
                  <span className="mr-2 text-xs text-text-faint line-through tabular-nums" title="Multiplicação simples das odds">
                    {formatoOdd.format(dados.produtoIngenuo)}
                  </span>
                )}
                <b className={`text-lg tabular-nums ${cotacao.isFetching ? "opacity-60" : ""}`}>{formatoOdd.format(odd)}</b>
              </span>
            ) : cotacao.isError ? (
              <span className="text-[13px] text-bad-text">Não foi possível cotar.</span>
            ) : (
              <span className="text-[13px] text-text-faint">Cotando…</span>
            )}
          </div>
        )}

        {odd !== null && !bloqueada && (
          <div className="flex items-center gap-2">
            <label className="flex items-center gap-2 text-[13px] text-text-dim">
              Valor
              <input
                inputMode="decimal"
                value={valor}
                onChange={(e) => setValor(e.target.value)}
                className="w-24 rounded-md border border-line-soft bg-surface-2 px-2 py-1.5 text-foreground tabular-nums"
              />
            </label>
            {valorValido && <span className="text-xs text-text-faint">Retorno {formatoReais.format(Math.round(valorNumero * odd * 100) / 100)}</span>}
            {clienteId ? (
              <button type="button" disabled={!podeApostar} onClick={enviar} className="ml-auto rounded-[11px] bg-primary px-4 py-2 text-[14px] font-bold text-primary-foreground transition-colors hover:bg-orange-deep disabled:cursor-not-allowed disabled:bg-surface-3 disabled:text-text-faint">
                {apostar.isPending ? "Enviando…" : "Apostar"}
              </button>
            ) : (
              <Link href={loginComRetorno(pathname)} className="ml-auto rounded-[11px] bg-primary px-4 py-2 text-[14px] font-bold text-primary-foreground transition-colors hover:bg-orange-deep">
                Entrar para apostar
              </Link>
            )}
          </div>
        )}

        {aviso && (
          <p
            role="status"
            className={`mt-2 text-[13px] ${aviso.tipo === "aceita" ? "text-ok-text" : "text-bad-text"}`}
          >
            {aviso.tipo === "aceita"
              ? `Aposta criada aceita${aviso.premio != null ? ` · retorno possível ${formatoReais.format(aviso.premio)}` : ""}.`
              : aviso.tipo === "recusada"
                ? aviso.motivo
                : aviso.mensagem}
          </p>
        )}
      </section>
    </>
  );
}
