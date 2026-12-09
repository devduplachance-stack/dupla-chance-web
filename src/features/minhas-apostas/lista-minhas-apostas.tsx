"use client";

import Link from "next/link";
import { useBilhetes } from "@/features/bilhetes/api";
import { maisRecentesPrimeiro } from "@/features/bilhetes/apresentacao";
import { ListaSelecoes, ResumoBilhete, useDescricoesSelecoes } from "@/features/bilhetes/componentes";

/** Bilhetes do cliente logado (o backend so devolve os dele), do mais recente ao mais antigo. */
export function ListaMinhasApostas() {
  const bilhetes = useBilhetes();
  const descricoes = useDescricoesSelecoes();

  if (bilhetes.isPending) return <p className="text-sm text-text-dim">Carregando…</p>;
  if (bilhetes.isError) return <p className="text-sm text-destructive">{bilhetes.error.message}</p>;

  if (bilhetes.data.length === 0) {
    return (
      <div className="rounded-(--radius) border border-dashed border-border px-4 py-11 text-center text-sm text-text-faint">
        <p>Você ainda não fez apostas.</p>
        <Link href="/jogos" className="mt-1 inline-flex min-h-10 items-center font-semibold text-amber-ink hover:underline underline-offset-4">
          Ver jogos
        </Link>
      </div>
    );
  }

  return (
    <ul className="space-y-[9px]">
      {maisRecentesPrimeiro(bilhetes.data).map((b) => (
        <li key={b.id} className="cartao space-y-2.5 px-[14px] py-3 transition-colors hover:border-border">
          <ResumoBilhete bilhete={b} />
          <ListaSelecoes bilhete={b} descricoes={descricoes} />
        </li>
      ))}
    </ul>
  );
}
