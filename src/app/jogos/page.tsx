import type { Metadata } from "next";
import { Vitrine } from "@/features/vitrine/vitrine";

export const metadata: Metadata = {
  title: "Jogos · Dupla Chance",
};

/** Publica: a mesma landing do futebol da home. Apostar exige login (o bilhete leva ao /login). */
export default function JogosPage() {
  return <Vitrine esporte="futebol" />;
}
