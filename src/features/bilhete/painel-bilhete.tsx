"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { chaveBilhetes } from "@/features/bilhetes/api";
import { chaveConta, chaveSaldo, useConta } from "@/features/conta/api";
import { AvisoContaBloqueada } from "@/features/conta/componentes";
import { contaBloqueada, MOTIVO_CONTA_BLOQUEADA } from "@/features/conta/estado";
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

  if (bloqueada) {
    return (
      <aside className="rounded-lg border border-border bg-card">
        <h2 className="border-b border-border px-4 py-2.5 font-medium">Bilhete</h2>
        <div className="p-2">
          <AvisoContaBloqueada desde={conta.data?.bloqueio?.em} />
        </div>
      </aside>
    );
  }

  return (
    <aside className="rounded-lg border border-border bg-card">
      <div className="flex items-center justify-between border-b border-border px-4 py-2.5">
        <h2 className="font-medium">Bilhete</h2>
        {selecoes.length > 0 && (
          <button onClick={limpar} className="text-xs text-muted-foreground hover:text-foreground">
            Limpar
          </button>
        )}
      </div>

      <div className="flex gap-1 border-b border-border p-2" role="tablist">
        {(["Simples", "Multipla"] as const).map((t) => (
          <button
            key={t}
            role="tab"
            aria-selected={tipo === t}
            onClick={() => definirTipo(t)}
            className={[
              "flex-1 rounded-md px-3 py-1.5 text-sm",
              tipo === t ? "bg-muted font-medium" : "text-muted-foreground hover:text-foreground",
            ].join(" ")}
          >
            {t === "Multipla" ? "Múltipla" : t}
          </button>
        ))}
      </div>

      {selecoes.length === 0 ? (
        <p className="px-4 py-6 text-center text-sm text-muted-foreground">Clique numa odd para adicionar.</p>
      ) : (
        <ul className="divide-y divide-border">
          {selecoes.map((s) => (
            <li key={s.selecao} className="flex items-start justify-between gap-3 px-4 py-2.5 text-sm">
              <div className="min-w-0">
                <p className="truncate font-medium">{s.rotulo}</p>
                <p className="truncate text-xs text-muted-foreground">
                  {s.nomeMercado} · {s.descricaoJogo}
                </p>
              </div>
              <div className="flex items-center gap-2">
                <span className="font-mono font-semibold tabular-nums text-amber-300">{formatoOdd.format(s.odd)}</span>
                <button
                  onClick={() => remover(s.selecao)}
                  aria-label={`Remover ${s.rotulo}`}
                  className="text-muted-foreground hover:text-foreground"
                >
                  ×
                </button>
              </div>
            </li>
          ))}
        </ul>
      )}

      {selecoes.length > 0 && (
        <div className="space-y-2 border-t border-border px-4 py-3 text-sm">
          {tipo === "Multipla" && selecoes.length > 1 && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Odd total</span>
              <span className="font-mono font-semibold tabular-nums text-amber-300">{formatoOdd.format(oddTotal)}</span>
            </div>
          )}
          <label className="flex items-center justify-between gap-3">
            <span className="text-muted-foreground">Valor (R$)</span>
            <input
              inputMode="decimal"
              value={valor}
              onChange={(e) => setValor(e.target.value)}
              className="w-28 rounded-md border border-border bg-muted/40 px-2 py-1 text-right tabular-nums"
            />
          </label>
          {valorValido && quantidadeOk && (
            <div className="flex justify-between">
              <span className="text-muted-foreground">Retorno possível</span>
              <span className="font-mono tabular-nums">{formatoReais.format(valorNumero * oddTotal)}</span>
            </div>
          )}
          {clienteId === null && (
            <p className="text-xs text-muted-foreground">Só clientes apostam: entre com uma conta de cliente.</p>
          )}
          {!quantidadeOk && (
            <p className="text-xs text-muted-foreground">
              {tipo === "Simples"
                ? "Simples aceita uma seleção só: remova as outras ou troque para Múltipla."
                : "Múltipla precisa de pelo menos duas seleções."}
            </p>
          )}
          <button
            onClick={enviar}
            disabled={!podeApostar}
            className="w-full rounded-md bg-emerald-600 px-3 py-2 font-medium text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
          >
            {apostar.isPending ? "Enviando…" : "Apostar"}
          </button>
        </div>
      )}

      {aviso?.tipo === "bloqueada" ? (
        <div className="p-2">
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
      ? "border-emerald-500/40 bg-emerald-500/10"
      : aviso.tipo === "recusada"
        ? "border-amber-500/40 bg-amber-500/10"
        : "border-destructive/40 bg-destructive/10";

  return (
    <div role="status" className={`m-2 rounded-md border p-3 text-sm ${estilo}`}>
      <div className="flex items-start justify-between gap-2">
        <div className="min-w-0 space-y-1">
          {aviso.tipo === "aceita" && <ApostaAceita resultado={aviso.resultado} />}
          {aviso.tipo === "recusada" && (
            <>
              <p className="font-medium">Aposta recusada: {aviso.motivo}</p>
              {aviso.oddsAlteradas && aviso.oddsAlteradas.length > 0 && (
                <ul className="text-xs text-muted-foreground">
                  {aviso.oddsAlteradas.map((o) => (
                    <li key={o.selecao}>
                      {o.rotulo}: {formatoOdd.format(o.de)} →{" "}
                      {o.para === null ? "indisponível (removida)" : formatoOdd.format(o.para)}
                    </li>
                  ))}
                </ul>
              )}
              {aviso.oddsAlteradas && <p className="text-xs">Confira o bilhete atualizado e aposte de novo.</p>}
            </>
          )}
          {aviso.tipo === "erro" && <p className="font-medium">Erro ao apostar: {aviso.mensagem}</p>}
        </div>
        <button onClick={onFechar} aria-label="Fechar aviso" className="text-muted-foreground hover:text-foreground">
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
      <p className="font-medium">
        Aposta aceita{r.mesaDeRisco ? " (em análise pela mesa de risco)" : ""}
      </p>
      <dl className="grid grid-cols-[auto_1fr] gap-x-3 text-xs">
        <dt className="text-muted-foreground">Bilhete</dt>
        <dd className="truncate font-mono">{r.bilheteId}</dd>
        <dt className="text-muted-foreground">Valor</dt>
        <dd className="font-mono tabular-nums">{formatoReais.format(resultado.valor)}</dd>
        <dt className="text-muted-foreground">Odd total</dt>
        <dd className="font-mono tabular-nums">{r.oddTotal != null ? formatoOdd.format(r.oddTotal) : "–"}</dd>
        <dt className="text-muted-foreground">Prêmio potencial</dt>
        <dd className="font-mono tabular-nums">
          {r.premioPotencial != null ? formatoReais.format(r.premioPotencial) : "–"}
        </dd>
      </dl>
    </>
  );
}
