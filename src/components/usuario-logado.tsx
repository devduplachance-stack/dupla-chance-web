"use client";

import Link from "next/link";
import { Wallet } from "lucide-react";
import { useConta, useSaldo } from "@/features/conta/api";
import { SeloEstadoConta } from "@/features/conta/componentes";
import { ESTADO_ATIVA } from "@/features/conta/estado";
import { useSair } from "@/features/identidade/use-sair";
import { formatoReais } from "@/lib/formatos";
import { useAuth } from "@/store/auth";

/**
 * Cabecalho: saldo (so cliente), "logado como <e-mail> (<perfil>)" + Sair, ou o link para entrar.
 * O saldo mora aqui desde que o bilhete virou flutuante e a coluna da direita saiu.
 */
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
          className="flex min-h-10 items-center rounded-[10px] bg-primary px-[15px] text-[13px] font-semibold text-primary-foreground hover:bg-orange-deep sm:min-h-0 sm:py-[9px]"
        >
          Entrar
        </Link>
      </div>
    );
  }

  return (
    <div className="ml-auto flex shrink-0 items-center gap-[9px] text-xs text-text-dim">
      {usuario.clientId && <SaldoNoTopo clienteId={usuario.clientId} />}
      <span className="hidden flex-col items-end leading-tight md:flex">
        <span className="text-[13px] font-semibold text-foreground">{usuario.email ?? usuario.usuarioId}</span>
        <span className="text-[11px] text-text-faint">logado como {usuario.perfil}</span>
      </span>
      <span
        aria-hidden
        className="hidden size-[33px] place-items-center rounded-full bg-linear-135 sm:grid from-primary to-amber text-[13px] font-bold text-white"
      >
        {(usuario.email ?? usuario.perfil).charAt(0).toUpperCase()}
      </span>
      <button
        onClick={sair}
        className="min-h-10 rounded-[10px] border border-border bg-surface-2 px-3 text-xs font-semibold text-foreground hover:border-text-faint sm:min-h-0 sm:px-[11px] sm:py-1.5"
      >
        Sair
      </button>
    </div>
  );
}

/** Saldo do cliente na barra (leva a Minha conta). Conta fora do normal mostra o selo do estado. */
function SaldoNoTopo({ clienteId }: { clienteId: string }) {
  const saldo = useSaldo(clienteId);
  const conta = useConta(clienteId);
  const valor = saldo.isPending ? "…" : saldo.isError ? "–" : formatoReais.format(saldo.data.saldo);
  const semCredito = !saldo.isPending && !saldo.isError && saldo.data.saldo <= 0;

  return (
    <Link
      href="/conta"
      title={semCredito ? "Sem crédito: peça ao seu gerente para liberar" : "Minha conta"}
      className="flex min-h-10 items-center gap-2 rounded-[10px] border border-line-soft bg-surface-2 px-2.5 hover:border-text-faint sm:min-h-0 sm:py-1.5"
    >
      <Wallet aria-hidden size={15} strokeWidth={2} className="shrink-0 text-text-faint" />
      <span className="sr-only">Saldo disponível: </span>
      <span className="text-[13px] font-bold text-foreground tabular-nums">{valor}</span>
      {conta.data && conta.data.estado !== ESTADO_ATIVA && <SeloEstadoConta estado={conta.data.estado} />}
    </Link>
  );
}
