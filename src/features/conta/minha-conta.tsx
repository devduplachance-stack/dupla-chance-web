"use client";

import { buttonVariants } from "@/components/ui/button";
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
    <div className="space-y-3">
      <section className="cartao">
        <h2 className="titulo-secao px-[15px] pt-[14px] pb-2">Dados do cadastro</h2>
        {perfil.isPending && <p className="px-[15px] pb-[14px] text-sm text-text-dim">Carregando…</p>}
        {perfil.isError && <p className="px-[15px] pb-[14px] text-sm text-destructive">{perfil.error.message}</p>}
        {perfil.data && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 px-[15px] pb-[14px] text-[13px] [&_dt]:text-text-dim [&_dd]:font-medium">
            <dt>Nome</dt>
            <dd>{perfil.data.nome}</dd>
            <dt>E-mail</dt>
            <dd className="break-all">{perfil.data.email}</dd>
            <dt>CPF</dt>
            <dd className="font-mono tabular-nums">{mascararCpf(perfil.data.cpf)}</dd>
            <dt>Chave Pix</dt>
            <dd className="break-all">{perfil.data.chavePix}</dd>
            <dt>Nascimento</dt>
            <dd className="tabular-nums">{formatarData(perfil.data.dataNascimento)}</dd>
            <dt>Cliente desde</dt>
            <dd className="tabular-nums">{formatarDataHora(perfil.data.cadastradoEm)}</dd>
          </dl>
        )}
      </section>

      {perfil.data && <Saldo clienteId={perfil.data.clientId} />}

      <button onClick={sair} className={buttonVariants({ variant: "outline" })}>
        Sair
      </button>
    </div>
  );
}

function Saldo({ clienteId }: { clienteId: string }) {
  const saldo = useSaldo(clienteId);
  const conta = useConta(clienteId);
  return (
    <section className="cartao space-y-3 px-[15px] py-[14px]">
      {conta.data && (
        <p className="flex items-center gap-2 text-xs text-text-dim">
          Situação da conta <SeloEstadoConta estado={conta.data.estado} />
        </p>
      )}
      {contaBloqueada(conta.data) && <AvisoContaBloqueada desde={conta.data?.bloqueio?.em} />}
      <div>
        <p className="text-xs text-text-dim">Saldo disponível</p>
        <p className="mt-1.5 font-heading text-[25px] leading-none font-extrabold tabular-nums">
          {saldo.isPending ? "…" : saldo.isError ? "–" : formatoReais.format(saldo.data.saldo)}
        </p>
        {saldo.isError && <p className="mt-1 text-xs text-destructive">{saldo.error.message}</p>}
      </div>
    </section>
  );
}
