"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Star } from "lucide-react";
import { useFavoritos } from "@/features/favoritos/favoritos";
import { linksDoPerfil } from "@/lib/auth/perfis";
import { useAuth } from "@/store/auth";

const LINK = [
  "relative flex items-center gap-[7px] rounded-[9px] px-3 py-2 text-[13.5px] font-medium text-text-dim transition-colors",
  "hover:bg-surface-2 hover:text-foreground",
  // Ativo: fundo surface-2 + filete laranja embaixo.
  "aria-[current=page]:bg-surface-2 aria-[current=page]:text-foreground",
  "aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-3 aria-[current=page]:after:-bottom-[11px]",
  "aria-[current=page]:after:h-[3px] aria-[current=page]:after:rounded-t-[3px] aria-[current=page]:after:bg-primary",
].join(" ");

/**
 * Links do cabecalho conforme o perfil (Cliente: jogos, apostas, conta; Gerente/Admin: gerencia) e,
 * para todos, "Favoritos" (guardados no navegador, sem login).
 */
export function NavPrincipal() {
  const pathname = usePathname();
  const perfil = useAuth((s) => (s.hidratado ? s.usuario?.perfil : undefined));
  const { total } = useFavoritos();

  return (
    <nav className="flex min-w-0 items-center gap-0.5 overflow-x-auto [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
      {linksDoPerfil(perfil).map((l) => (
        <Link key={l.href} href={l.href} aria-current={pathname === l.href ? "page" : undefined} className={LINK}>
          {l.rotulo}
        </Link>
      ))}
      <Link href="/favoritos" aria-current={pathname === "/favoritos" ? "page" : undefined} className={LINK}>
        <Star aria-hidden size={15} strokeWidth={2} />
        <span className="hidden sm:inline">Favoritos</span>
        <span className="sr-only sm:hidden">Favoritos</span>
        {total > 0 && (
          <span className="rounded-full bg-surface-3 px-1.5 text-[10.5px] font-bold text-gold tabular-nums">
            <span className="sr-only">: </span>
            {total}
          </span>
        )}
      </Link>
    </nav>
  );
}
