import type { Metadata } from "next";
import { Vitrine } from "@/features/vitrine/vitrine";

export const metadata: Metadata = { title: "Tênis · Dupla Chance" };

/** Landing publica do esporte: ligas populares, destaque e (no futebol) Odds Turbinadas. */
export default function Page() {
  return <Vitrine esporte="tenis" />;
}
