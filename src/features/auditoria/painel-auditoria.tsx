"use client";

import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import { useClientes } from "@/features/gerencia/api";
import type { ClienteResposta, EventoAuditoriaResposta } from "@/lib/api/tipos";
import { formatarDataHora } from "@/lib/formatos";
import { useAuth } from "@/store/auth";
import { useAuditoria } from "./api";
import {
  ACOES,
  corDaAcao,
  detalhesLegiveis,
  FILTRO_INICIAL,
  nomeDoCliente,
  rotuloDaAcao,
  rotuloDoAtor,
  type FiltroAuditoria,
} from "./apresentacao";

const LIMITES = [50, 200, 500, 1000] as const;

/** Trilha de auditoria da gerencia: filtros (aplicados no botao) e tabela. */
export function PainelAuditoria() {
  const [rascunho, setRascunho] = useState<FiltroAuditoria>(FILTRO_INICIAL);
  const [aplicado, setAplicado] = useState<FiltroAuditoria>(FILTRO_INICIAL);
  const trilha = useAuditoria(aplicado);
  const clientes = useClientes();
  const eu = useAuth((s) => s.usuario?.usuarioId);

  const campo = <K extends keyof FiltroAuditoria>(k: K, v: FiltroAuditoria[K]) => setRascunho((f) => ({ ...f, [k]: v }));
  const periodoInvalido = rascunho.de !== "" && rascunho.ate !== "" && rascunho.de > rascunho.ate;

  return (
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-3 px-4 pt-[14px] pb-16">
      <form
        className="cartao flex flex-wrap items-end gap-3 px-[15px] py-[14px] text-sm"
        onSubmit={(e) => {
          e.preventDefault();
          if (!periodoInvalido) setAplicado(rascunho);
        }}
      >
        <Filtro rotulo="Ação">
          <select value={rascunho.acao} onChange={(e) => campo("acao", e.target.value as FiltroAuditoria["acao"])} className={estiloCampo}>
            <option value="">Todas</option>
            {ACOES.map((a) => (
              <option key={a.valor} value={a.valor}>
                {a.rotulo}
              </option>
            ))}
          </select>
        </Filtro>
        <Filtro rotulo="Cliente">
          <select value={rascunho.clienteId} onChange={(e) => campo("clienteId", e.target.value)} className={estiloCampo}>
            <option value="">Todos</option>
            {clientes.data?.map((c) => (
              <option key={c.clientId} value={c.clientId}>
                {c.nome} ({c.email})
              </option>
            ))}
          </select>
        </Filtro>
        <Filtro rotulo="De">
          <input type="date" value={rascunho.de} onChange={(e) => campo("de", e.target.value)} className={estiloCampo} />
        </Filtro>
        <Filtro rotulo="Até">
          <input type="date" value={rascunho.ate} onChange={(e) => campo("ate", e.target.value)} className={estiloCampo} />
        </Filtro>
        <Filtro rotulo="Limite">
          <select value={rascunho.limite} onChange={(e) => campo("limite", Number(e.target.value))} className={estiloCampo}>
            {LIMITES.map((l) => (
              <option key={l} value={l}>
                {l}
              </option>
            ))}
          </select>
        </Filtro>
        <div className="flex gap-2">
          <button
            type="submit"
            disabled={periodoInvalido}
            className={buttonVariants({ className: "h-10" })}
          >
            Aplicar
          </button>
          <button
            type="button"
            onClick={() => {
              setRascunho(FILTRO_INICIAL);
              setAplicado(FILTRO_INICIAL);
            }}
            className={buttonVariants({ variant: "ghost", className: "h-10" })}
          >
            Limpar
          </button>
        </div>
        {periodoInvalido && <p className="w-full text-xs text-destructive">&quot;De&quot; deve ser anterior ou igual a &quot;Até&quot;.</p>}
        <p className="w-full text-[11px] text-text-faint">Datas e horários no horário de Brasília.</p>
      </form>

      <section className="cartao overflow-hidden">
        <h2 className="titulo-secao flex items-baseline gap-2 px-[15px] pt-[14px] pb-2.5">
          Trilha
          {trilha.data && (
            <span className="font-sans text-xs font-semibold normal-case not-italic text-text-faint">{trilha.data.length} evento(s)</span>
          )}
          {trilha.isFetching && !trilha.isPending && (
            <span className="font-sans text-xs font-semibold normal-case not-italic text-amber-ink">atualizando…</span>
          )}
        </h2>

        {trilha.isPending && <p className="px-[15px] pb-[14px] text-sm text-text-dim">Carregando…</p>}
        {trilha.isError && <p className="px-[15px] pb-[14px] text-sm text-destructive">{trilha.error.message}</p>}
        {trilha.data?.length === 0 && (
          <p className="px-4 py-11 text-center text-sm text-text-faint">Nenhum evento de auditoria para esses filtros.</p>
        )}
        {trilha.data && trilha.data.length > 0 && <TabelaAuditoria eventos={trilha.data} clientes={clientes.data} eu={eu} />}
      </section>
    </main>
  );
}

function Ator({ evento, eu }: { evento: EventoAuditoriaResposta; eu: string | undefined }) {
  const ator = rotuloDoAtor(evento, eu);
  if (ator.tipo === "sistema")
    return (
      <span className="italic text-text-dim" title={evento.atorEmail ?? undefined}>
        {ator.texto}
      </span>
    );
  return <span className={ator.tipo === "id" ? "font-mono break-all" : "break-all"}>{ator.texto}</span>;
}

const estiloCampo = "campo w-full min-w-0 text-[13px]";

function Filtro({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    // Celular: cada filtro na largura toda. Desktop: lado a lado, com teto (o select de cliente cresceria
    // ate a opcao mais longa, "nome (e-mail)", e esticaria a pagina).
    <label className="flex w-full min-w-0 flex-col sm:w-auto sm:max-w-[320px]">
      <span className="rotulo-campo">{rotulo}</span>
      {children}
    </label>
  );
}

function TabelaAuditoria({
  eventos,
  clientes,
  eu,
}: {
  eventos: EventoAuditoriaResposta[];
  clientes: ClienteResposta[] | undefined;
  eu: string | undefined;
}) {
  return (
    <div className="overflow-x-auto">
      <table className="tabela">
        <thead>
          <tr>
            <th>Quando</th>
            <th>Ação</th>
            <th>Ator</th>
            <th>Cliente</th>
            <th>Detalhes</th>
          </tr>
        </thead>
        <tbody>
          {eventos.map((e) => (
            <tr key={e.id} className="align-top">
              <td className="whitespace-nowrap tabular-nums text-text-dim">{formatarDataHora(e.em)}</td>
              <td className="whitespace-nowrap">
                <span className={`pill ${corDaAcao(e.acao)}`}>{rotuloDaAcao(e.acao)}</span>
              </td>
              <td className="text-xs">
                <Ator evento={e} eu={eu} />
              </td>
              <td className="font-medium">{nomeDoCliente(e.clienteId, clientes)}</td>
              <td className="tabular-nums">
                <span className="whitespace-pre-wrap">{detalhesLegiveis(e)}</span>
                {e.bilheteId && <span className="block font-mono text-[11px] text-text-faint">bilhete {e.bilheteId}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
