import type { Metadata } from "next";
import { PainelBilhete } from "@/features/bilhete/painel-bilhete";
import { PainelConta } from "@/features/conta/painel-conta";
import { ListaJogos } from "@/features/jogos/lista-jogos";

export const metadata: Metadata = {
  title: "Jogos · Dupla Chance",
};

export default function JogosPage() {
  return (
    <main className="mx-auto grid w-full max-w-6xl flex-1 gap-6 px-4 py-6 lg:grid-cols-[1fr_20rem]">
      <section>
        <h1 className="mb-4 text-lg font-semibold">Futebol · Brasileirão</h1>
        <ListaJogos />
      </section>
      <div className="space-y-4 lg:sticky lg:top-6 lg:self-start">
        <PainelConta />
        <PainelBilhete />
      </div>
    </main>
  );
}
