"use client";

import { useState } from "react";
import Link from "next/link";
import { useBilhetes } from "@/features/bilhetes/api";
import { maisRecentesPrimeiro } from "@/features/bilhetes/apresentacao";
import { ListaSelecoes, ResumoBilhete } from "@/features/bilhetes/componentes";
import { BotaoCashout } from "@/features/cashout/botao-cashout";
import { FILTROS_STATUS, filtroDaTela, PERIODOS, temFiltro, type Periodo } from "./filtros";

/**
 * Bilhetes do cliente logado (o backend so devolve os dele), do mais recente ao mais antigo, com filtros de status e
 * periodo aplicados no backend (GET /api/bilhetes?status=&de=&ate=). Blocos same-game (e o bilhete Criar aposta)
 * aparecem agrupados, com a odd combinada. Aposta aberta com cashout disponivel: "Encerrar por R$ X".
 */
export function ListaMinhasApostas() {
  const [status, setStatus] = useState<string | null>(null);
  const [periodo, setPeriodo] = useState<Periodo>("tudo");
  const [deDia, setDeDia] = useState("");
  const [ateDia, setAteDia] = useState("");
  // "Agora" fixo enquanto o periodo nao muda: a chave da consulta nao muda a cada render.
  const [agora, setAgora] = useState(() => new Date());
  const filtro = filtroDaTela({ status, periodo, agora, deDia, ateDia });
  const bilhetes = useBilhetes(filtro);
  const filtrando = temFiltro(filtro);

  const campo =
    "h-9 rounded-md border border-input bg-background px-2.5 text-corpo outline-none focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <div className="space-y-3">
      <div className="cartao space-y-3 px-4 py-3" role="group" aria-label="Filtros do histórico">
        <div role="radiogroup" aria-label="Status" className="flex flex-wrap gap-1.5">
          {FILTROS_STATUS.map((f) => (
            <button
              key={f.rotulo}
              type="button"
              role="radio"
              aria-checked={status === f.valor}
              onClick={() => setStatus(f.valor)}
              className={`pill min-h-8 px-3 ${status === f.valor ? "bg-foreground text-background" : "pill-neutral hover:text-foreground"}`}
            >
              {f.rotulo}
            </button>
          ))}
        </div>
        <div className="flex flex-wrap items-end gap-2">
          <label className="space-y-1 text-xs text-text-dim">
            <span className="block">Período</span>
            <select
              className={campo}
              value={periodo}
              onChange={(e) => {
                setPeriodo(e.target.value as Periodo);
                setAgora(new Date());
              }}
            >
              {PERIODOS.map((p) => (
                <option key={p.valor} value={p.valor}>
                  {p.rotulo}
                </option>
              ))}
            </select>
          </label>
          {periodo === "personalizado" && (
            <>
              <label className="space-y-1 text-xs text-text-dim">
                <span className="block">De</span>
                <input type="date" className={campo} value={deDia} onChange={(e) => setDeDia(e.target.value)} />
              </label>
              <label className="space-y-1 text-xs text-text-dim">
                <span className="block">Até</span>
                <input type="date" className={campo} value={ateDia} onChange={(e) => setAteDia(e.target.value)} />
              </label>
            </>
          )}
          {filtrando && (
            <button
              type="button"
              onClick={() => {
                setStatus(null);
                setPeriodo("tudo");
                setDeDia("");
                setAteDia("");
              }}
              className="min-h-9 px-1 text-corpo font-semibold text-amber-ink underline-offset-4 hover:underline"
            >
              Limpar filtros
            </button>
          )}
        </div>
      </div>

      {bilhetes.isPending && <p className="text-sm text-text-dim">Carregando…</p>}
      {bilhetes.isError && <p className="text-sm text-destructive">{bilhetes.error.message}</p>}
      {bilhetes.data && bilhetes.data.length === 0 && (
        <div className="rounded-lg border border-dashed border-border px-4 py-11 text-center text-sm text-text-faint">
          {filtrando ? (
            <p>Nenhuma aposta com esses filtros.</p>
          ) : (
            <>
              <p>Você ainda não fez apostas.</p>
              <Link
                href="/jogos"
                className="mt-1 inline-flex min-h-10 items-center font-semibold text-amber-ink underline-offset-4 hover:underline"
              >
                Ver jogos
              </Link>
            </>
          )}
        </div>
      )}
      {bilhetes.data && bilhetes.data.length > 0 && (
        <ul
          className={`space-y-2 transition-opacity ${bilhetes.isPlaceholderData ? "opacity-60" : ""}`}
          aria-busy={bilhetes.isFetching}
        >
          {maisRecentesPrimeiro(bilhetes.data).map((b) => (
            <li key={b.id} className="cartao space-y-2.5 px-4 py-3 transition-colors hover:border-border">
              <ResumoBilhete bilhete={b} />
              <ListaSelecoes bilhete={b} />
              <BotaoCashout bilhete={b} />
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
