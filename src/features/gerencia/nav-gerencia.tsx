"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { BriefcaseBusiness, ChartNoAxesColumn, Percent, ScrollText, UserCog, Users } from "lucide-react";
import { TituloPagina } from "@/components/titulo-pagina";
import { useAuth } from "@/store/auth";

const ABAS = [
  { href: "/gerencia", rotulo: "Clientes", icone: Users, soAdmin: false },
  { href: "/gerencia/auditoria", rotulo: "Auditoria", icone: ScrollText, soAdmin: false },
  { href: "/gerencia/precificacao", rotulo: "Precificação", icone: ChartNoAxesColumn, soAdmin: false },
  { href: "/gerencia/odds", rotulo: "Odds", icone: Percent, soAdmin: true },
  { href: "/gerencia/gerentes", rotulo: "Gerentes", icone: UserCog, soAdmin: true },
] as const;

/** Cabecalho da gerencia com as abas Clientes / Auditoria (Odds e Gerentes, so para o Admin). */
export function NavGerencia() {
  const pathname = usePathname();
  const admin = useAuth((s) => s.usuario?.perfil) === "Admin";

  return (
    <div className="mx-auto w-full max-w-6xl px-4 pt-4">
      <TituloPagina icone={BriefcaseBusiness} className="">
        Gerência
      </TituloPagina>
      <nav className="mt-3 flex gap-1 overflow-x-auto border-b border-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden">
        {ABAS.filter((a) => admin || !a.soAdmin).map((a) => {
          const ativa = pathname === a.href;
          return (
            <Link
              key={a.href}
              href={a.href}
              aria-current={ativa ? "page" : undefined}
              className={[
                "-mb-px flex min-h-10 shrink-0 items-center gap-2 border-b-[3px] px-3 py-2 text-sm font-medium whitespace-nowrap transition-colors",
                ativa ? "border-primary text-foreground" : "border-transparent text-text-dim hover:text-foreground",
              ].join(" ")}
            >
              <a.icone aria-hidden size={15} strokeWidth={2} />
              {a.rotulo}
            </Link>
          );
        })}
      </nav>
    </div>
  );
}
