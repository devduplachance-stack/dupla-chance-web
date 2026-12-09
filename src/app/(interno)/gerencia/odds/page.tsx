import type { Metadata } from "next";
import { RequerPerfil } from "@/components/requer-perfil";
import { PainelFatorOdds } from "@/features/fator-odds/painel-fator-odds";

// Fora da validacao de instant navigation: fica abaixo de uma guarda de sessao no cliente (ver
// (interno)/layout.tsx).
export const instant = false;

export const metadata: Metadata = {
  title: "Odds · Gerência · Dupla Chance",
};

/** So Admin (o Gerente que abrir a URL volta para /gerencia; o backend tambem exige Admin). */
export default function FatorOddsPage() {
  return (
    <RequerPerfil perfis={["Admin"]}>
      <PainelFatorOdds />
    </RequerPerfil>
  );
}
