"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const ABAS = [
  { href: "/gerencia", rotulo: "Clientes" },
  { href: "/gerencia/auditoria", rotulo: "Auditoria" },
] as const;

/** Cabecalho da gerencia com as abas Clientes / Auditoria. */
export function NavGerencia() {
  const pathname = usePathname();

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-[14px]">
      <h1 className="titulo-pagina">Gerência</h1>
      <nav className="mt-3 flex gap-1 border-b border-border">
        {ABAS.map((a) => {
          const ativa = pathname === a.href;
          return (
            <Link
              key={a.href}
              href={a.href}
              aria-current={ativa ? "page" : undefined}
              className={[
                "-mb-px border-b-[3px] px-3 py-2 text-[13.5px] font-medium transition-colors",
                ativa ? "border-primary text-foreground" : "border-transparent text-text-dim hover:text-foreground",
              ].join(" ")}
            >
              {a.rotulo}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
