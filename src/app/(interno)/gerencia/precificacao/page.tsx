import type { Metadata } from "next";
import { PainelPrecificacao } from "@/features/precificacao/painel-precificacao";

// Fora da validacao de instant navigation: fica abaixo de uma guarda de sessao no cliente (ver
// (interno)/layout.tsx).
export const instant = false;

export const metadata: Metadata = {
  title: "Precificação · Gerência · Dupla Chance",
};

/** Gerente e Admin (a guarda e o layout da gerencia; o backend exige perfil de gestao). */
export default function PrecificacaoPage() {
  return <PainelPrecificacao />;
}
