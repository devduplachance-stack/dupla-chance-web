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
    <div className="mx-auto w-full max-w-6xl px-4 pt-6">
      <h1 className="text-lg font-semibold">Gerência</h1>
      <nav className="mt-3 flex gap-1 border-b border-border">
        {ABAS.map((a) => {
          const ativa = pathname === a.href;
          return (
            <Link
              key={a.href}
              href={a.href}
              aria-current={ativa ? "page" : undefined}
              className={[
                "-mb-px border-b-2 px-3 py-1.5 text-sm",
                ativa ? "border-emerald-500 text-foreground" : "border-transparent text-muted-foreground hover:text-foreground",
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
