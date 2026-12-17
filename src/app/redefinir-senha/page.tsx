import type { Metadata } from "next";
import { Suspense } from "react";
import { FormularioRedefinirSenha } from "@/features/identidade/formulario-redefinir-senha";

export const metadata: Metadata = {
  title: "Redefinir senha · Dupla Chance",
  // O token vai na URL: nada de indexar nem de mandar a URL como referrer para outros sites.
  robots: { index: false, follow: false },
  referrer: "no-referrer",
};

export default function RedefinirSenhaPage() {
  return (
    <Suspense>
      <FormularioRedefinirSenha />
    </Suspense>
  );
}
