import type { ReactNode } from "react";
import type { LucideIcon } from "lucide-react";
import { TRACO_ICONE } from "@/components/icones";

/**
 * Titulo de pagina (h1) da linguagem nova: Saira (titulo-pagina) com icone de linha a esquerda, como
 * os titulos de secao da home. Cor do icone: laranja por padrao.
 */
export function TituloPagina({
  icone: Icone,
  corIcone = "text-primary",
  className = "mb-[14px]",
  children,
}: {
  icone: LucideIcon;
  corIcone?: string;
  /** Margens/extra do h1. */
  className?: string;
  children: ReactNode;
}) {
  return (
    <h1 className={`titulo-pagina flex items-center gap-2.5 ${className}`}>
      <Icone aria-hidden size={22} strokeWidth={TRACO_ICONE} className={`shrink-0 ${corIcone}`} />
      {children}
    </h1>
  );
}
