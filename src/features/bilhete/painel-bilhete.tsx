"use client";

import { useQueryClient } from "@tanstack/react-query";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useState } from "react";
import { chaveBilhetes } from "@/features/bilhetes/api";
import { chaveConta, chaveSaldo, useConta } from "@/features/conta/api";
import { AvisoContaBloqueada } from "@/features/conta/componentes";
import { contaBloqueada, MOTIVO_CONTA_BLOQUEADA } from "@/features/conta/estado";
import { loginComRetorno } from "@/features/identidade/proximo";
import { buscarJogos, chaveJogos, precosPorSelecao } from "@/features/jogos/api";
import { formatoOdd, formatoReais } from "@/lib/formatos";
import { useBilhete, type OddAlterada } from "@/store/bilhete";
import { useAuth } from "@/store/auth";
import { montarAposta, useApostar, type ResultadoAposta } from "./api";

type Aviso =
  | { tipo: "aceita"; resultado: Extract<ResultadoAposta, { tipo: "aceita" }> }
  | { tipo: "recusada"; motivo: string; oddsAlteradas?: OddAlterada[] }
  | { tipo: "bloqueada" }
  | { tipo: "erro"; mensagem: string };

/** Bilhete: selecoes, simples/multipla, valor e envio. A odd total aqui e so exibicao. */
export function PainelBilhete() {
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
  const quantidadeOk = tipo === "Simples" ? selecoes.length === 1 : selecoes.length >= 2;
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

  // Bilhete vazio: nao aparece (a vitrine vira uma coluna so). Com aviso aberto continua, para a
  // confirmacao de "aposta aceita" (que acontece logo depois de limpar o bilhete) nao sumir.
  if (selecoes.length === 0 && aviso === null) return null;

  if (bloqueada) {
    return (
      <aside className="rounded-(--radius) border border-border bg-card">
        <h2 className="titulo-secao px-[15px] pt-[15px] pb-[11px]">Bilhete</h2>
        <div className="px-[15px] pb-[15px]">
          <AvisoContaBloqueada desde={conta.data?.bloqueio?.em} />
        </div>
      </aside>
    );
  }

  return (
    <aside className="overflow-hidden rounded-(--radius) border border-border bg-card">
      <div className="flex items-center gap-[9px] px-[15px] pt-[15px] pb-[11px]">
        <h2 className="titulo-secao">Bilhete</h2>
        {selecoes.length > 0 && (
          <span className="grid h-[21px] min-w-[21px] place-items-center rounded-full bg-primary px-1.5 text-xs font-bold text-primary-foreground">
            {selecoes.length}
          </span>
        )}
        {selecoes.length > 0 && (
          <button onClick={limpar} className="ml-auto text-xs font-semibold text-text-faint hover:text-foreground">
            Limpar
          </button>
        )}
      </div>

      <div className="mx-[15px] mb-[11px] flex gap-1 rounded-[10px] bg-surface-2 p-1" role="tablist">
        {(["Simples", "Multipla"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tipo === t}
            onClick={() => definirTipo(t)}
            className={[
              "flex-1 rounded-[7px] p-2 text-[12.5px] font-semibold",
              tipo === t ? "bg-surface-4 text-foreground" : "text-text-dim hover:text-foreground",
            ].join(" ")}
          >
            {t === "Multipla" ? "Múltipla" : t}
          </button>
        ))}
      </div>

      {selecoes.length === 0 ? (
        <p className="px-[18px] py-11 text-center text-text-faint">Clique numa odd para adicionar.</p>
      ) : (
        <ul className="space-y-[7px] px-[15px] pb-[11px]">
          {selecoes.map((s) => (
            <li
              key={s.selecao}
              className="flex items-start justify-between gap-3 rounded-[11px] border border-line-soft bg-surface-2 px-3 py-2.5"
            >
              <div className="min-w-0">
                <p className="truncate text-[11px] text-text-faint">{s.descricaoJogo}</p>
                <p className="truncate text-[13px] font-semibold">{s.rotulo}</p>
                <p className="truncate text-[11px] text-text-dim">{s.nomeMercado}</p>
              </div>
              <div className="flex flex-col items-end gap-[5px]">
                <span className="font-bold tabular-nums">{formatoOdd.format(s.odd)}</span>
                <button
                  onClick={() => remover(s.selecao)}
                  aria-label={`Remover ${s.rotulo}`}
                  className="p-0.5 text-[13px] text-text-faint hover:text-primary"
                >
                  ×
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {selecoes.length > 0 && (
        <div className="space-y-2 border-t border-border px-[15px] py-[13px] text-[13px]">
          {tipo === "Multipla" && selecoes.length > 1 && (
            <div className="flex justify-between">
              <span className="text-text-dim">Odd total</span>
              <span className="font-bold tabular-nums">{formatoOdd.format(oddTotal)}</span>
            </div>
          )}
          <label className="flex items-center gap-2 rounded-[10px] border border-line-soft bg-surface-2 px-3 py-2.5 focus-within:border-primary">
            <span className="text-[13px] font-semibold text-text-faint">Valor (R$)</span>
            <input
              inputMode="decimal"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              className="w-full flex-1 bg-transparent text-right text-base font-bold tabular-nums outline-none"
            />
          </label>
          {valorValido && quantidadeOk && (
            <div className="flex justify-between">
              <span className="text-text-dim">Retorno possível</span>
              <span className="text-[15px] font-bold tabular-nums text-amber">{formatoReais.format(valorNumero * oddTotal)}</span>
            </div>
          )}
          {logado && clienteId === null && (
            <p className="text-[11px] text-text-faint">Só clientes apostam: entre com uma conta de cliente.</p>
          )}
          {!quantidadeOk && (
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
        <div className="px-[15px] pb-[15px]">
          <AvisoContaBloqueada desde={conta.data?.bloqueio?.em} />
        </div>
      ) : (
        aviso && <AvisoAposta aviso={aviso} onFechar={() => setAviso(null)} />
      )}
    </aside>
  );
}

function AvisoAposta({ aviso, onFechar }: { aviso: Exclude<Aviso, { tipo: "bloqueada" }>; onFechar: () => void }) {
  const estilo =
    aviso.tipo === "aceita"
      ? "border-[#1e5a38] text-[#6fdd9e]"
      : aviso.tipo === "recusada"
        ? "border-[#6a5420] text-[#e9cf9a]"
        : "border-[#7a2d1e] text-[#f0b9a6]";

  return (
    <div role="status" className={`mx-[15px] mb-[15px] rounded-[10px] border bg-surface-2 px-3 py-2.5 text-xs ${estilo}`}>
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
        <button onClick={onFechar} aria-label="Fechar aviso" className="text-text-faint hover:text-foreground">
          ×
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
