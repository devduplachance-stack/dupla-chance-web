"use client";

import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { useBilhetes } from "@/features/bilhetes/api";
import { descricaoDaSelecao, resultadoDaSelecao, STATUS_ABERTO } from "@/features/bilhetes/apresentacao";
import { ListaSelecoes, ResumoBilhete, SelecaoLegivel } from "@/features/bilhetes/componentes";
import { useSaldo } from "@/features/conta/api";
import type { BilheteResposta, ClienteResposta } from "@/lib/api/tipos";
import { formatarDataHora, formatoReais, mascararCpf } from "@/lib/formatos";
import { useLiberarCredito, useLiquidarBilhete } from "./api";
import { bilhetesDoCliente, montarLiquidacao, OPCOES_RESULTADO, resultadosJaApurados, type ResultadoSelecao } from "./bilhetes";
import { AcoesDoisFatoresAdmin } from "./acoes-dois-fatores-admin";
import { EstadoContaGerencia } from "./estado-conta";

/** Detalhe do cliente selecionado: saldo, liberar credito e bilhetes (com liquidacao). */
export function DetalheCliente({ cliente }: { cliente: ClienteResposta }) {
  return (
    <div className="space-y-3">
      <section className="cartao px-[15px] py-[14px]">
        <h2 className="titulo-secao">{cliente.nome}</h2>
        <p className="mt-1 text-xs text-text-dim">
          {cliente.email} · CPF {mascararCpf(cliente.cpf)} · cadastro em {formatarDataHora(cliente.cadastradoEm)}
        </p>
      </section>
      <EstadoContaGerencia clienteId={cliente.clientId} />
      <SaldoECredito clienteId={cliente.clientId} />
      <AcoesDoisFatoresAdmin usuarioId={cliente.usuarioId} />
      <BilhetesDoCliente clienteId={cliente.clientId} />
    </div>
  );
}

function SaldoECredito({ clienteId }: { clienteId: string }) {
  const saldo = useSaldo(clienteId);
  const liberar = useLiberarCredito();
  const [valor, setValor] = useState("500");

  const valorNumero = Number(valor.replace(",", "."));
  const valorValido = Number.isFinite(valorNumero) && valorNumero > 0;

  return (
    <section className="cartao">
      <div className="px-[15px] py-[14px]">
        <p className="text-xs text-text-dim">Saldo disponível</p>
        <p className="mt-1.5 font-heading text-[25px] leading-none font-extrabold tabular-nums">
          {saldo.isPending ? "…" : saldo.isError ? "–" : formatoReais.format(saldo.data.saldo)}
        </p>
        {saldo.isError && <p className="mt-1 text-xs text-destructive">{saldo.error.message}</p>}
      </div>
      <form
        className="flex flex-wrap items-center gap-2 border-t border-line-soft px-[15px] py-3"
        onSubmit={(e) => {
          e.preventDefault();
          // Uma chave por envio: a API ignora a mesma liberacao repetida.
          if (valorValido) liberar.mutate({ clienteId, valor: valorNumero, idLiberacao: crypto.randomUUID() });
        }}
      >
        <label className="flex items-center gap-2 text-sm">
          <span className="font-semibold text-text-faint">R$</span>
          <input
            inputMode="decimal"
            value={valor}
            onChange={(e) => setValor(e.target.value)}
            aria-label="Valor do crédito"
            className="campo w-28 py-[7px] text-right font-bold tabular-nums"
          />
        </label>
        <button
          type="submit"
          disabled={!valorValido || liberar.isPending}
          className={buttonVariants()}
        >
          {liberar.isPending ? "Liberando…" : "Liberar crédito"}
        </button>
        {liberar.isSuccess && <span className="pill pill-ok">Crédito liberado</span>}
      </form>
      {liberar.isError && <p className="px-[15px] pb-3 text-xs text-destructive">{liberar.error.message}</p>}
    </section>
  );
}

function BilhetesDoCliente({ clienteId }: { clienteId: string }) {
  const bilhetes = useBilhetes();
  const doCliente = bilhetes.data ? bilhetesDoCliente(bilhetes.data, clienteId) : [];

  return (
    <section className="cartao">
      <h2 className="titulo-secao px-[15px] pt-[14px] pb-2.5">Bilhetes</h2>
      {bilhetes.isPending && <p className="px-[15px] pb-[14px] text-sm text-text-dim">Carregando…</p>}
      {bilhetes.isError && <p className="px-[15px] pb-[14px] text-sm text-destructive">{bilhetes.error.message}</p>}
      {bilhetes.data && doCliente.length === 0 && (
        <p className="px-[15px] pb-[14px] text-sm text-text-faint">Este cliente ainda não apostou.</p>
      )}
      <ul className="divide-y divide-line-soft border-t border-line-soft">
        {doCliente.map((b) => (
          <ItemBilhete key={b.id} bilhete={b} />
        ))}
      </ul>
    </section>
  );
}

function ItemBilhete({ bilhete }: { bilhete: BilheteResposta }) {
  const [liquidando, setLiquidando] = useState(false);

  return (
    <li className="space-y-2.5 px-[15px] py-3 text-sm">
      <ResumoBilhete bilhete={bilhete} />

      {liquidando ? (
        <FormularioLiquidacao bilhete={bilhete} onFechar={() => setLiquidando(false)} />
      ) : (
        <div className="flex items-end justify-between gap-3">
          <ListaSelecoes bilhete={bilhete} />
          {bilhete.status === STATUS_ABERTO && (
            <button
              onClick={() => setLiquidando(true)}
              className={buttonVariants({ variant: "outline", size: "sm", className: "shrink-0" })}
            >
              Liquidar
            </button>
          )}
        </div>
      )}
    </li>
  );
}

/** Cor da opcao marcada: ganho verde, perda vermelha, devolvida azul. */
function corDaOpcao(valor: ResultadoSelecao): string {
  if (valor === "Won" || valor === "HalfWon") return "pill-ok border-ok-line";
  if (valor === "Lost" || valor === "HalfLost") return "pill-bad border-bad-line";
  return "pill-info border-transparent";
}

/**
 * Resultado de cada selecao e envio da liquidacao. Perna ja apurada (ex.: multipla com uma perna
 * aguardando liquidacao manual) vem com o resultado dela e nao muda: o backend ignora a re-apuracao.
 */
function FormularioLiquidacao({ bilhete, onFechar }: { bilhete: BilheteResposta; onFechar: () => void }) {
  const liquidar = useLiquidarBilhete();
  const [resultados, setResultados] = useState<Record<string, ResultadoSelecao | undefined>>(() =>
    resultadosJaApurados(bilhete),
  );
  const corpo = montarLiquidacao(bilhete, resultados);

  return (
    <form
      className="space-y-2.5 rounded-[11px] border border-line-soft bg-surface-2 p-3"
      onSubmit={(e) => {
        e.preventDefault();
        if (corpo) liquidar.mutate({ bilheteId: bilhete.id, clienteId: bilhete.clienteId, corpo }, { onSuccess: onFechar });
      }}
    >
      {bilhete.selecoes.map((s) => (
        <fieldset key={s.selecao} className="flex flex-wrap items-center justify-between gap-2 text-xs">
          <legend className="sr-only">Resultado de {descricaoDaSelecao(s).rotulo}</legend>
          <span className="text-text-dim">
            <SelecaoLegivel selecao={s} />
            {s.aguardandoManual && (
              <span className={`pill ${resultadoDaSelecao(null, true)?.cor} ml-1.5 px-[7px] py-px text-[10.5px]`}>
                {resultadoDaSelecao(null, true)?.rotulo}
              </span>
            )}
          </span>
          <span className="flex flex-wrap gap-1">
            {OPCOES_RESULTADO.filter(([valor]) => !s.resultado || s.resultado === valor).map(([valor, rotulo]) => {
              const marcado = resultados[s.selecao] === valor;
              return (
                <label
                  key={valor}
                  className={[
                    "cursor-pointer rounded-lg border px-2.5 py-1 font-semibold transition-colors has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring/50",
                    !marcado ? "border-border bg-card text-text-dim hover:text-foreground" : corDaOpcao(valor),
                  ].join(" ")}
                >
                  <input
                    type="radio"
                    name={`${bilhete.id}:${s.selecao}`}
                    value={valor}
                    checked={marcado}
                    disabled={!!s.resultado}
                    onChange={() => setResultados((r) => ({ ...r, [s.selecao]: valor }))}
                    className="sr-only"
                  />
                  {rotulo}
                </label>
              );
            })}
          </span>
        </fieldset>
      ))}
      {liquidar.isError && <p className="text-xs text-destructive">{liquidar.error.message}</p>}
      <div className="flex justify-end gap-2">
        <button type="button" onClick={onFechar} className={buttonVariants({ variant: "ghost", size: "sm" })}>
          Cancelar
        </button>
        <button
          type="submit"
          disabled={!corpo || liquidar.isPending}
          className={buttonVariants({ size: "sm" })}
        >
          {liquidar.isPending ? "Liquidando…" : "Confirmar liquidação"}
        </button>
      </div>
    </form>
  );
}
