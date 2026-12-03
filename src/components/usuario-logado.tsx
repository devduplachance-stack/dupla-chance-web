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
      <div className="ml-auto flex items-center gap-2">
        <Link
          href="/cadastro"
          className="hidden rounded-[10px] border border-border bg-surface-2 px-[15px] py-[9px] text-[13px] font-semibold hover:border-text-faint sm:inline-block"
        >
          Criar conta
        </Link>
        <Link
          href="/login"
          className="rounded-[10px] bg-primary px-[15px] py-[9px] text-[13px] font-semibold text-primary-foreground hover:bg-orange-deep"
        >
          Entrar
        </Link>
      </div>
    );
  }

  return (
    <div className="ml-auto flex items-center gap-[9px] text-xs text-text-dim">
      <span className="hidden flex-col items-end leading-tight md:flex">
        <span className="text-[13px] font-semibold text-foreground">{usuario.email ?? usuario.usuarioId}</span>
        <span className="text-[11px] text-text-faint">logado como {usuario.perfil}</span>
      </span>
      <span
        aria-hidden
        className="grid size-[33px] place-items-center rounded-full bg-linear-135 from-primary to-amber text-[13px] font-bold text-white"
      >
        {(usuario.email ?? usuario.perfil).charAt(0).toUpperCase()}
      </span>
      <button
        onClick={sair}
        className="rounded-[10px] border border-border bg-surface-2 px-[11px] py-1.5 text-xs font-semibold text-foreground hover:border-text-faint"
      >
        Sair
      </button>
    </div>
  );
}
