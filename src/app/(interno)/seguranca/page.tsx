import type { Metadata } from "next";
import { ShieldCheck } from "lucide-react";
import { TituloPagina } from "@/components/titulo-pagina";
import { PainelSeguranca } from "@/features/seguranca/painel-seguranca";

// Fora da validacao de instant navigation: fica abaixo de uma guarda de sessao no cliente (ver
// (interno)/layout.tsx).
export const instant = false;

export const metadata: Metadata = {
  title: "Segurança · Dupla Chance",
};

/** Segurança da conta: qualquer perfil logado (o layout de (interno) ja exige login). */
export default function SegurancaPage() {
  return (
    <main className="mx-auto w-full max-w-xl flex-1 px-4 pt-[14px] pb-16">
      <TituloPagina icone={ShieldCheck}>Segurança</TituloPagina>
      <PainelSeguranca />
    </main>
  );
}
