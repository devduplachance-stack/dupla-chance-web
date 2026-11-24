"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import type { Perfil } from "@/lib/auth/jwt";
import { rotaInicial } from "@/lib/auth/perfis";
import { useAuth } from "@/store/auth";

/**
 * So os perfis dados passam; os outros vao para a rota inicial do proprio perfil (Gerente abrindo
 * /conta vai para /gerencia; Cliente abrindo /gerencia vai para /jogos). Fica dentro de
 * RequerLogin, entao aqui ja ha sessao. So esconde a tela: o backend exige o perfil nos endpoints.
 */
export function RequerPerfil({ perfis, children }: { perfis: readonly Perfil[]; children: React.ReactNode }) {
  const router = useRouter();
  const perfil = useAuth((s) => s.usuario?.perfil);
  const permitido = perfil !== undefined && perfis.includes(perfil);

  useEffect(() => {
    if (!permitido) router.replace(rotaInicial(perfil));
  }, [permitido, perfil, router]);

  if (!permitido) {
    return <p className="mx-auto w-full max-w-6xl px-4 py-6 text-sm text-muted-foreground">Redirecionando…</p>;
  }
  return children;
}
