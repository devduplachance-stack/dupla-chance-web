"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { linksDoPerfil } from "@/lib/auth/perfis";
import { useAuth } from "@/store/auth";

/** Links do cabecalho conforme o perfil (Cliente: jogos, apostas, conta; Gerente/Admin: gerencia). */
export function NavPrincipal() {
  const pathname = usePathname();
  const perfil = useAuth((s) => (s.hidratado ? s.usuario?.perfil : undefined));

  return (
    <nav className="flex items-center gap-0.5">
      {linksDoPerfil(perfil).map((l) => (
        <Link
          key={l.href}
          href={l.href}
          aria-current={pathname === l.href ? "page" : undefined}
          className={[
            "relative rounded-[9px] px-3 py-2 text-[13.5px] font-medium text-text-dim transition-colors",
            "hover:bg-surface-2 hover:text-foreground",
            // Ativo: fundo surface-2 + filete laranja embaixo.
            "aria-[current=page]:bg-surface-2 aria-[current=page]:text-foreground",
            "aria-[current=page]:after:absolute aria-[current=page]:after:inset-x-3 aria-[current=page]:after:-bottom-[11px]",
            "aria-[current=page]:after:h-[3px] aria-[current=page]:after:rounded-t-[3px] aria-[current=page]:after:bg-primary",
          ].join(" ")}
        >
          {l.rotulo}
        </Link>
      ))}
    </nav>
  );
}
