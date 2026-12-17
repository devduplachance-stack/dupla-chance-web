import type { Metadata } from "next";
import { PaginaAoVivo } from "@/features/jogos/pagina-ao-vivo";

export const metadata: Metadata = { title: "Ao vivo · Dupla Chance" };

/** Publica: os jogos em andamento, com placar, relogio e odds ao vivo. */
export default function Page() {
  return <PaginaAoVivo />;
}
