import { Suspense } from "react";
import type { Metadata } from "next";
import { DetalheJogo } from "@/features/jogos/detalhe-jogo";

export const metadata: Metadata = { title: "Jogo · Dupla Chance" };

/** Publica, como a vitrine: ver mercados nao exige login; apostar sim (o bilhete leva ao /login). */
export default function JogoPage({ params }: PageProps<"/jogo/[id]">) {
  return (
    <Suspense fallback={<p className="px-4 pt-[14px] text-sm text-text-dim">Carregando jogo…</p>}>
      <Conteudo params={params} />
    </Suspense>
  );
}

async function Conteudo({ params }: { params: PageProps<"/jogo/[id]">["params"] }) {
  const { id } = await params;
  return <DetalheJogo id={decodeURIComponent(id)} />;
}
