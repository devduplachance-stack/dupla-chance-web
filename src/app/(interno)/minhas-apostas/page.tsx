import type { Metadata } from "next";
import { Ticket } from "lucide-react";
import { TituloPagina } from "@/components/titulo-pagina";
import { ListaMinhasApostas } from "@/features/minhas-apostas/lista-minhas-apostas";

// Fora da validacao de instant navigation: fica abaixo de uma guarda de sessao no cliente (ver
// (interno)/layout.tsx).
export const instant = false;

export const metadata: Metadata = {
  title: "Minhas apostas · Dupla Chance",
};

export default function MinhasApostasPage() {
  return (
    <main className="mx-auto w-full max-w-3xl flex-1 px-4 pt-[14px] pb-16">
      <TituloPagina icone={Ticket}>Minhas apostas</TituloPagina>
      <ListaMinhasApostas />
    </main>
  );
}
