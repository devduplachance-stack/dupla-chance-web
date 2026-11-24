import type { Metadata } from "next";
import { PainelAuditoria } from "@/features/auditoria/painel-auditoria";

export const metadata: Metadata = {
  title: "Auditoria · Gerência · Dupla Chance",
};

export default function AuditoriaPage() {
  return <PainelAuditoria />;
}
