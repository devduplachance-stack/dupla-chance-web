"use client";

import Link from "next/link";
import { useSair } from "@/features/identidade/use-sair";
import { useAuth } from "@/store/auth";

/** Cabecalho: "logado como <e-mail> (<perfil>)" + Sair, ou o link para entrar. */
export function UsuarioLogado() {
  const hidratado = useAuth((s) => s.hidratado);
  const usuario = useAuth((s) => s.usuario);
  const sair = useSair();

  if (!hidratado) return <div className="ml-auto" />;

  if (!usuario) {
    return (
      <Link href="/login" className="ml-auto text-sm text-muted-foreground hover:text-foreground">
        Entrar
      </Link>
    );
  }

  return (
    <div className="ml-auto flex items-center gap-3 text-xs text-muted-foreground">
      <span>
        logado como <span className="text-foreground">{usuario.email ?? usuario.usuarioId}</span> ({usuario.perfil})
      </span>
      <button onClick={sair} className="rounded-md border border-border px-2 py-1 text-foreground hover:bg-muted">
        Sair
      </button>
    </div>
  );
}
