import type { Metadata } from "next";
import { PainelGerencia } from "@/features/gerencia/painel-gerencia";

// Fora da validacao de instant navigation: fica abaixo de uma guarda de sessao no cliente (ver
// (interno)/layout.tsx).
export const instant = false;

export const metadata: Metadata = {
  title: "Gerência · Dupla Chance",
};

export default function GerenciaPage() {
  return <PainelGerencia />;
}
