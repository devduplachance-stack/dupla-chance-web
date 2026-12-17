import type { Metadata } from "next";
import { RequerPerfil } from "@/components/requer-perfil";
import { PainelGerentes } from "@/features/gerentes/painel-gerentes";

// Fora da validacao de instant navigation: fica abaixo de uma guarda de sessao no cliente (ver
// (interno)/layout.tsx).
export const instant = false;

export const metadata: Metadata = {
  title: "Gerentes · Gerência · Dupla Chance",
};

/** So Admin (o Gerente que abrir a URL volta para /gerencia; o backend tambem exige Admin). */
export default function GerentesPage() {
  return (
    <RequerPerfil perfis={["Admin"]}>
      <PainelGerentes />
    </RequerPerfil>
  );
}
