import type { Metadata } from "next";
import { PaginaFavoritos } from "@/features/favoritos/pagina-favoritos";

export const metadata: Metadata = { title: "Favoritos · Dupla Chance" };

/** Publica: os favoritos ficam no navegador, sem login. */
export default function FavoritosPage() {
  return <PaginaFavoritos />;
}
