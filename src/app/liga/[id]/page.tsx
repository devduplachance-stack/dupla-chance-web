import { Suspense } from "react";
import type { Metadata } from "next";
import { PaginaLiga } from "@/features/vitrine/pagina-liga";

export const metadata: Metadata = { title: "Liga · Dupla Chance" };

/** Publica: os jogos de uma liga (de "Ligas populares", "Todas as ligas" ou da busca), paginados. */
export default function LigaPage({ params }: PageProps<"/liga/[id]">) {
  return (
    <Suspense fallback={<p className="px-4 pt-[14px] text-sm text-text-dim">Carregando liga…</p>}>
      <Conteudo params={params} />
    </Suspense>
  );
}

async function Conteudo({ params }: { params: PageProps<"/liga/[id]">["params"] }) {
  const { id } = await params;
  return <PaginaLiga id={decodeURIComponent(id)} />;
}
