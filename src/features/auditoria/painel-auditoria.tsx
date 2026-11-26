"use client";

import { useState } from "react";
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
    <main className="mx-auto w-full max-w-6xl flex-1 space-y-4 px-4 py-6">
      <form
        className="flex flex-wrap items-end gap-3 rounded-lg border border-border bg-card px-4 py-3 text-sm"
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
            className="rounded-md bg-emerald-600 px-3 py-1.5 font-medium text-white hover:bg-emerald-500 disabled:opacity-40"
          >
            Aplicar
          </button>
          <button
            type="button"
            onClick={() => {
              setRascunho(FILTRO_INICIAL);
              setAplicado(FILTRO_INICIAL);
            }}
            className="rounded-md px-3 py-1.5 text-muted-foreground hover:text-foreground"
          >
            Limpar
          </button>
        </div>
        {periodoInvalido && <p className="w-full text-xs text-destructive">&quot;De&quot; deve ser anterior ou igual a &quot;Até&quot;.</p>}
        <p className="w-full text-xs text-muted-foreground">Datas e horários no horário de Brasília.</p>
      </form>

      <section className="rounded-lg border border-border bg-card">
        <h2 className="flex items-baseline gap-2 border-b border-border px-4 py-2.5 font-medium">
          Trilha
          {trilha.data && <span className="text-xs text-muted-foreground">{trilha.data.length} evento(s)</span>}
          {trilha.isFetching && !trilha.isPending && <span className="text-xs text-muted-foreground">atualizando…</span>}
        </h2>

        {trilha.isPending && <p className="px-4 py-6 text-sm text-muted-foreground">Carregando…</p>}
        {trilha.isError && <p className="px-4 py-6 text-sm text-destructive">{trilha.error.message}</p>}
        {trilha.data?.length === 0 && (
          <p className="px-4 py-10 text-center text-sm text-muted-foreground">Nenhum evento de auditoria para esses filtros.</p>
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
      <span className="italic text-muted-foreground" title={evento.atorEmail ?? undefined}>
        {ator.texto}
      </span>
    );
  return <span className={ator.tipo === "id" ? "font-mono break-all" : "break-all"}>{ator.texto}</span>;
}

const estiloCampo = "rounded-md border border-border bg-muted/40 px-2 py-1.5 text-foreground";

function Filtro({ rotulo, children }: { rotulo: string; children: React.ReactNode }) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-xs text-muted-foreground">{rotulo}</span>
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
      <table className="w-full text-sm">
        <thead className="text-left text-xs text-muted-foreground">
          <tr className="border-b border-border">
            <th className="px-4 py-2 font-normal">Quando</th>
            <th className="px-4 py-2 font-normal">Ação</th>
            <th className="px-4 py-2 font-normal">Ator</th>
            <th className="px-4 py-2 font-normal">Cliente</th>
            <th className="px-4 py-2 font-normal">Detalhes</th>
          </tr>
        </thead>
        <tbody>
          {eventos.map((e) => (
            <tr key={e.id} className="border-b border-border align-top last:border-0">
              <td className="whitespace-nowrap px-4 py-2 tabular-nums text-muted-foreground">{formatarDataHora(e.em)}</td>
              <td className="whitespace-nowrap px-4 py-2">
                <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${corDaAcao(e.acao)}`}>{rotuloDaAcao(e.acao)}</span>
              </td>
              <td className="px-4 py-2 text-xs">
                <Ator evento={e} eu={eu} />
              </td>
              <td className="px-4 py-2">{nomeDoCliente(e.clienteId, clientes)}</td>
              <td className="px-4 py-2">
                <span className="whitespace-pre-wrap">{detalhesLegiveis(e)}</span>
                {e.bilheteId && <span className="block font-mono text-xs text-muted-foreground">bilhete {e.bilheteId}</span>}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
