import type { ReactNode } from "react";
import Link from "next/link";
import { ArrowLeft, FileText } from "lucide-react";
import { TRACO_ICONE } from "@/components/icones";
import { TituloPagina } from "@/components/titulo-pagina";

/**
 * Molde das paginas legais (Termos, Privacidade). data-sem-portao: abrem mesmo antes da confirmacao
 * de idade, porque o portao linka para elas (ver globals.css).
 *
 * O conteudo e RASCUNHO: o texto juridico real (apostas, LGPD) precisa ser escrito e revisado por
 * advogado. O aviso no topo deixa isso explicito para quem le.
 */
export function PaginaLegal({
  titulo,
  atualizado,
  children,
}: {
  titulo: string;
  atualizado: string;
  children: ReactNode;
}) {
  return (
    <main data-sem-portao className="mx-auto w-full max-w-[760px] px-4 pt-6 pb-20">
      <Link href="/" className="mb-3 inline-flex min-h-10 items-center gap-1.5 text-[13px] font-semibold text-text-dim hover:text-foreground">
        <ArrowLeft aria-hidden size={16} strokeWidth={TRACO_ICONE} />
        Voltar ao início
      </Link>
      <TituloPagina icone={FileText} className="">
        {titulo}
      </TituloPagina>
      <p className="mt-1 text-xs text-text-faint">Versão preliminar · {atualizado}</p>

      <p role="note" className="aviso aviso-wait mt-4">
        <strong>Texto preliminar, sujeito a revisão jurídica.</strong> Este documento é um rascunho de estrutura e
        não tem valor legal. A versão definitiva será redigida e revisada por assessoria jurídica antes da
        operação real.
      </p>

      <div className="mt-6 space-y-6 text-[14px] leading-relaxed text-text-dim [&_h2]:titulo-secao [&_h2]:mb-2 [&_h2]:text-foreground [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1">
        {children}
      </div>
    </main>
  );
}
