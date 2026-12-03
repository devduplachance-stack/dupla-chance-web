"use client";

import { useAuth } from "@/store/auth";
import { formatoReais } from "@/lib/formatos";
import { useConta, useSaldo } from "./api";
import { AvisoContaBloqueada, SeloEstadoConta } from "./componentes";
import { contaBloqueada, ESTADO_ATIVA } from "./estado";

/** Saldo do cliente logado. Credito e liberado pelo gerente (/gerencia), nao aqui. */
export function PainelConta() {
  const usuario = useAuth((s) => s.usuario);

  // Admin e Gerente nao tem carteira (o token so traz clientId para Cliente).
  if (!usuario?.clientId) {
    return (
      <section className="rounded-(--radius) border border-line-soft bg-card p-[14px] text-[13px] text-text-dim">
        O perfil {usuario?.perfil ?? "atual"} não tem carteira: só clientes apostam.
      </section>
    );
  }
  return <ContaDoCliente clienteId={usuario.clientId} email={usuario.email} />;
}

function ContaDoCliente({ clienteId, email }: { clienteId: string; email: string | null }) {
  const saldo = useSaldo(clienteId);
  const conta = useConta(clienteId);

  return (
    <section className="rounded-(--radius) border border-line-soft bg-card">
      <div className="flex items-baseline justify-between gap-3 px-[15px] pt-[14px]">
        <h2 className="titulo-secao">Conta</h2>
        <span className="flex min-w-0 items-center gap-2 truncate text-[11px] text-text-faint">
          {/* Selo so fora do normal (Pendente/Bloqueada); Ativa nao precisa chamar atencao. */}
          {conta.data && conta.data.estado !== ESTADO_ATIVA && <SeloEstadoConta estado={conta.data.estado} />}
          {email ?? clienteId}
        </span>
      </div>

      {contaBloqueada(conta.data) && (
        <div className="px-[15px] pt-3">
          <AvisoContaBloqueada desde={conta.data?.bloqueio?.em} />
        </div>
      )}

      <div className="px-[15px] pt-2 pb-[14px]">
        <p className="text-xs text-text-dim">Saldo disponível</p>
        <p className="mt-1.5 font-heading text-[25px] leading-none font-extrabold tabular-nums">
          {saldo.isPending ? "…" : saldo.isError ? "–" : formatoReais.format(saldo.data.saldo)}
        </p>
        {saldo.isError && <p className="mt-1 text-xs text-destructive">{saldo.error.message}</p>}
        {!saldo.isPending && !saldo.isError && saldo.data.saldo <= 0 && (
          <p className="mt-1.5 text-[11px] text-text-faint">Sem crédito: peça ao seu gerente para liberar.</p>
        )}
      </div>
    </section>
  );
}
