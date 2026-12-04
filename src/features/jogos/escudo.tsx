import { monograma } from "./agrupamento";

/**
 * Escudo de liga ou time (.crest / .lg do redesign): o logo do feed quando vier; sem logo (hoje),
 * monograma com as iniciais. Decorativo: o nome aparece ao lado.
 */
export function Escudo({
  nome,
  logoUrl,
  className = "size-[34px] rounded-[9px] text-xs text-amber",
}: {
  nome: string | null;
  logoUrl: string | null | undefined;
  /** Tamanho, raio e cor do monograma. */
  className?: string;
}) {
  const base = `grid shrink-0 place-items-center overflow-hidden border border-border bg-surface-3 ${className}`;
  if (logoUrl) {
    return (
      <span aria-hidden className={base}>
        {/* Logo remoto do feed (dominio ainda indefinido): img simples, sem o otimizador do Next. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img src={logoUrl} alt="" className="size-[78%] object-contain" />
      </span>
    );
  }
  return (
    <span aria-hidden className={`${base} font-heading font-extrabold italic`}>
      {monograma(nome)}
    </span>
  );
}
