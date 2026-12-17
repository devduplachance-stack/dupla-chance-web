import Link from "next/link";

/** Links institucionais do rodape (e do teste). */
export const LINKS_RODAPE = [
  { href: "/termos", rotulo: "Termos de Uso" },
  { href: "/privacidade", rotulo: "Privacidade" },
  { href: "/jogo-responsavel", rotulo: "Jogo responsável" },
] as const;

/**
 * Rodape institucional de TODAS as paginas (layout raiz): selo +18, "Aposte com responsabilidade" e os links
 * legais. Server component, sem estado. Fica dentro do .site-conteudo: o portao de idade o esconde junto com o
 * resto, e as paginas data-sem-portao (Termos, Privacidade, Jogo responsavel) o mostram.
 */
export function RodapeInstitucional() {
  return (
    <footer data-rodape-institucional className="mt-auto border-t border-border bg-card pb-24 sm:pb-0">
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-3 px-4 py-5 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span
            aria-label="Proibido para menores de 18 anos"
            className="grid size-9 shrink-0 place-items-center rounded-full border-2 border-primary font-heading text-sm font-extrabold text-primary"
          >
            18+
          </span>
          <p className="text-corpo leading-snug text-text-dim">
            <strong className="text-foreground">Aposte com responsabilidade.</strong> Aposta é entretenimento para
            maiores de 18 anos, não fonte de renda.
          </p>
        </div>
        <nav aria-label="Institucional" className="flex flex-wrap gap-x-4 gap-y-1">
          {LINKS_RODAPE.map((l) => (
            <Link key={l.href} href={l.href} className="text-corpo font-semibold text-text-dim underline-offset-2 hover:text-foreground hover:underline">
              {l.rotulo}
            </Link>
          ))}
        </nav>
      </div>
    </footer>
  );
}
