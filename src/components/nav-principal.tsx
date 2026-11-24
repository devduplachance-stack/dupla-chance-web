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
    <nav className="flex gap-4 text-sm text-muted-foreground">
      {linksDoPerfil(perfil).map((l) => (
        <Link
          key={l.href}
          href={l.href}
          aria-current={pathname === l.href ? "page" : undefined}
          className="hover:text-foreground aria-[current=page]:text-foreground"
        >
          {l.rotulo}
        </Link>
      ))}
    </nav>
  );
}
