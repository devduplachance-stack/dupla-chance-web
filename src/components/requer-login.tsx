"use client";

import { useRouter } from "next/navigation";
import { useEffect } from "react";
import { useAuth } from "@/store/auth";

// setTimeout aceita no maximo ~24,8 dias.
const ATRASO_MAXIMO = 2 ** 31 - 1;

/**
 * Protecao de rota no cliente: sem sessao, vai para /login. O token vive no localStorage, que so
 * existe no navegador; por isso a checagem e aqui e nao no servidor. Isto so esconde telas: quem
 * protege os dados e o backend, que valida o token a cada requisicao.
 */
export function RequerLogin({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const hidratado = useAuth((s) => s.hidratado);
  const usuario = useAuth((s) => s.usuario);
  const sair = useAuth((s) => s.sair);

  useEffect(() => {
    if (hidratado && !usuario) router.replace("/login");
  }, [hidratado, usuario, router]);

  // O token expira com a tela aberta: encerra a sessao na hora do exp.
  useEffect(() => {
    if (!usuario) return;
    const restante = Math.min(Math.max(0, usuario.expiraEm - Date.now()), ATRASO_MAXIMO);
    const timer = setTimeout(sair, restante);
    return () => clearTimeout(timer);
  }, [usuario, sair]);

  if (!hidratado || !usuario) {
    return <p className="mx-auto w-full max-w-6xl px-4 py-6 text-sm text-muted-foreground">Carregando…</p>;
  }
  return children;
}
