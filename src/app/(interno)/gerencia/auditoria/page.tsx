import type { Metadata } from "next";
import { PainelAuditoria } from "@/features/auditoria/painel-auditoria";

// Fora da validacao de instant navigation: fica abaixo de uma guarda de sessao no cliente (ver
// (interno)/layout.tsx).
export const instant = false;

export const metadata: Metadata = {
  title: "Auditoria · Gerência · Dupla Chance",
};

export default function AuditoriaPage() {
  return <PainelAuditoria />;
}
