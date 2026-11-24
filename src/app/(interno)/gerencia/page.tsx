import type { Metadata } from "next";
import { PainelGerencia } from "@/features/gerencia/painel-gerencia";

export const metadata: Metadata = {
  title: "Gerência · Dupla Chance",
};

export default function GerenciaPage() {
  return <PainelGerencia />;
}
