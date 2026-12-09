"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Star } from "lucide-react";
import { useFavoritos } from "@/features/favoritos/favoritos";
import { linksDoPerfil } from "@/lib/auth/perfis";
import { useAuth } from "@/store/auth";

const LINK = [
  "relative flex min-h-10 shrink-0 items-center gap-[7px] rounded-[9px] px-3 py-2 text-[13.5px] font-medium whitespace-nowrap text-text-dim transition-colors sm:min-h-0",
  "hover:bg-surface-2 hover:text-foreground",
  // Ativo: fundo surface-2 + filete laranja embaixo.
  "aria-[current=page]:bg-surface-2 aria-[current=page]:text-foreground",
  // O filete encosta na borda do header: 8px abaixo (pb-2 da faixa) no celular, 11px na linha unica.
  "aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-3 aria-[current=page]:after:-bottom-2 sm:aria-[current=page]:after:-bottom-[11px]",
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
    // Celular: faixa propria embaixo do logo (order-last + basis-full), rolavel no toque. sm+: no meio da linha.
    <nav className="order-last -mx-4 flex min-w-0 basis-full items-center gap-0.5 overflow-x-auto px-3 pb-2 [scrollbar-width:none] sm:order-none sm:mx-0 sm:basis-auto sm:px-0 sm:pb-0 [&::-webkit-scrollbar]:hidden">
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
          <span className="rounded-full bg-surface-3 px-1.5 text-[10.5px] font-bold text-gold-ink tabular-nums">
            <span className="sr-only">: </span>
            {total}
          </span>
        )}
      </Link>
    </nav>
  );
}
