import type { Metadata } from "next";
import { ListaMinhasApostas } from "@/features/minhas-apostas/lista-minhas-apostas";

export const metadata: Metadata = {
  title: "Minhas apostas · Dupla Chance",
};

export default function MinhasApostasPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 py-6">
      <h1 className="mb-4 text-lg font-semibold">Minhas apostas</h1>
      <ListaMinhasApostas />
    </main>
  );
}
