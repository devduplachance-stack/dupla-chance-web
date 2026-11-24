"use client";

import { useSair } from "@/features/identidade/use-sair";
import { formatarData, formatarDataHora, formatoReais, mascararCpf } from "@/lib/formatos";
import { useConta, useMeuPerfil, useSaldo } from "./api";
import { AvisoContaBloqueada, SeloEstadoConta } from "./componentes";
import { contaBloqueada } from "./estado";

/** Minha conta: dados do cadastro (GET /api/identidade/eu), saldo e Sair. So para Cliente. */
export function MinhaConta() {
  const perfil = useMeuPerfil();
  const sair = useSair();

  return (
    <div className="space-y-4">
      <section className="rounded-lg border border-border bg-card">
        <h2 className="border-b border-border px-4 py-2.5 font-medium">Dados do cadastro</h2>
        {perfil.isPending && <p className="px-4 py-4 text-sm text-muted-foreground">Carregando…</p>}
        {perfil.isError && <p className="px-4 py-4 text-sm text-destructive">{perfil.error.message}</p>}
        {perfil.data && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 px-4 py-3 text-sm">
            <dt className="text-muted-foreground">Nome</dt>
            <dd>{perfil.data.nome}</dd>
            <dt className="text-muted-foreground">E-mail</dt>
            <dd className="break-all">{perfil.data.email}</dd>
            <dt className="text-muted-foreground">CPF</dt>
            <dd className="font-mono tabular-nums">{mascararCpf(perfil.data.cpf)}</dd>
            <dt className="text-muted-foreground">Chave Pix</dt>
            <dd className="break-all">{perfil.data.chavePix}</dd>
            <dt className="text-muted-foreground">Nascimento</dt>
            <dd className="tabular-nums">{formatarData(perfil.data.dataNascimento)}</dd>
            <dt className="text-muted-foreground">Cliente desde</dt>
            <dd className="tabular-nums">{formatarDataHora(perfil.data.cadastradoEm)}</dd>
          </dl>
        )}
      </section>

      {perfil.data && <Saldo clienteId={perfil.data.clientId} />}

      <button onClick={sair} className="rounded-md border border-border px-3 py-1.5 text-sm hover:bg-muted">
        Sair
      </button>
    </div>
  );
}

function Saldo({ clienteId }: { clienteId: string }) {
  const saldo = useSaldo(clienteId);
  const conta = useConta(clienteId);
  return (
    <section className="space-y-3 rounded-lg border border-border bg-card px-4 py-3">
      {conta.data && (
        <p className="flex items-center gap-2 text-xs text-muted-foreground">
          Situação da conta <SeloEstadoConta estado={conta.data.estado} />
        </p>
      )}
      {contaBloqueada(conta.data) && <AvisoContaBloqueada desde={conta.data?.bloqueio?.em} />}
      <div>
        <p className="text-xs text-muted-foreground">Saldo disponível</p>
        <p className="font-mono text-2xl font-semibold tabular-nums">
          {saldo.isPending ? "…" : saldo.isError ? "–" : formatoReais.format(saldo.data.saldo)}
        </p>
        {saldo.isError && <p className="mt-1 text-xs text-destructive">{saldo.error.message}</p>}
      </div>
    </section>
  );
}
