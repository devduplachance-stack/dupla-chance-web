import type { Metadata } from "next";
import { Wallet } from "lucide-react";
import { TituloPagina } from "@/components/titulo-pagina";
import { MinhaConta } from "@/features/conta/minha-conta";

// Fora da validacao de instant navigation: fica abaixo de uma guarda de sessao no cliente (ver
// (interno)/layout.tsx).
export const instant = false;

export const metadata: Metadata = {
  title: "Minha conta · Dupla Chance",
};

export default function ContaPage() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 pt-[14px] pb-16">
      <TituloPagina icone={Wallet}>Minha conta</TituloPagina>
      <MinhaConta />
    </main>
  );
}
