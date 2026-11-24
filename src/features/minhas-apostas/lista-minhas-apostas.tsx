"use client";

import Link from "next/link";
import { useBilhetes } from "@/features/bilhetes/api";
import { maisRecentesPrimeiro } from "@/features/bilhetes/apresentacao";
import { ListaSelecoes, ResumoBilhete, useDescricoesSelecoes } from "@/features/bilhetes/componentes";

/** Bilhetes do cliente logado (o backend so devolve os dele), do mais recente ao mais antigo. */
export function ListaMinhasApostas() {
  const bilhetes = useBilhetes();
  const descricoes = useDescricoesSelecoes();

  if (bilhetes.isPending) return <p className="text-sm text-muted-foreground">Carregando…</p>;
  if (bilhetes.isError) return <p className="text-sm text-destructive">{bilhetes.error.message}</p>;

  if (bilhetes.data.length === 0) {
    return (
      <div className="rounded-lg border border-dashed border-border px-4 py-10 text-center text-sm text-muted-foreground">
        <p>Você ainda não fez apostas.</p>
        <Link href="/jogos" className="mt-2 inline-block text-foreground underline underline-offset-4">
          Ver jogos
        </Link>
      </div>
    );
  }

  return (
    <ul className="divide-y divide-border rounded-lg border border-border bg-card">
      {maisRecentesPrimeiro(bilhetes.data).map((b) => (
        <li key={b.id} className="space-y-2 px-4 py-3">
          <ResumoBilhete bilhete={b} />
          <ListaSelecoes bilhete={b} descricoes={descricoes} />
        </li>
      ))}
    </ul>
  );
}
