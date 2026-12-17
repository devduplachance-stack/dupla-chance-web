"use client";

import { buttonVariants } from "@/components/ui/button";
import { useSair } from "@/features/identidade/use-sair";
import { formatarData, formatarDataHora, formatoReais, mascararCpf } from "@/lib/formatos";
import { useConta, useExtrato, useMeuPerfil, useSaldo } from "./api";
import { AvisoContaBloqueada, SeloEstadoConta } from "./componentes";
import { ControlesJogo } from "./controles-jogo";
import { contaBloqueada } from "./estado";
import { rotuloLancamento, sentidoLancamento } from "./extrato";

/** Minha conta: dados do cadastro (GET /api/identidade/eu), saldo, extrato, jogo responsavel e Sair. So para Cliente. */
export function MinhaConta() {
  const perfil = useMeuPerfil();
  const sair = useSair();

  return (
    <div className="space-y-3">
      <section className="cartao">
        <h2 className="titulo-secao px-4 pt-4 pb-2">Dados do cadastro</h2>
        {perfil.isPending && <p className="px-4 pb-4 text-sm text-text-dim">Carregando…</p>}
        {perfil.isError && <p className="px-4 pb-4 text-sm text-destructive">{perfil.error.message}</p>}
        {perfil.data && (
          <dl className="grid grid-cols-[auto_1fr] gap-x-6 gap-y-2 px-4 pb-4 text-corpo [&_dt]:text-text-dim [&_dd]:font-medium">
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
      {perfil.data && <Extrato clienteId={perfil.data.clientId} />}
      {perfil.data && <ControlesJogo />}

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
    <section className="cartao space-y-3 px-4 py-4">
      {conta.data && (
        <p className="flex items-center gap-2 text-xs text-text-dim">
          Situação da conta <SeloEstadoConta estado={conta.data.estado} />
        </p>
      )}
      {contaBloqueada(conta.data) && <AvisoContaBloqueada desde={conta.data?.bloqueio?.em} />}
      <div>
        <p className="text-xs text-text-dim">Saldo disponível</p>
        <p className="mt-1.5 font-heading text-2xl leading-none font-extrabold tabular-nums">
          {saldo.isPending ? "…" : saldo.isError ? "–" : formatoReais.format(saldo.data.saldo)}
        </p>
        {saldo.isError && <p className="mt-1 text-xs text-destructive">{saldo.error.message}</p>}
      </div>
    </section>
  );
}

/** Ultimos lancamentos da carteira: credito, apostas, premios, apostas devolvidas, fechamento. */
function Extrato({ clienteId }: { clienteId: string }) {
  const extrato = useExtrato(clienteId);
  return (
    <section className="cartao">
      <h2 className="titulo-secao px-4 pt-4 pb-2">Extrato</h2>
      {extrato.isPending && <p className="px-4 pb-4 text-sm text-text-dim">Carregando…</p>}
      {extrato.isError && <p className="px-4 pb-4 text-sm text-destructive">{extrato.error.message}</p>}
      {extrato.data && extrato.data.length === 0 && (
        <p className="px-4 pb-4 text-sm text-text-faint">Nenhuma movimentação ainda.</p>
      )}
      {extrato.data && extrato.data.length > 0 && (
        <ul className="divide-y divide-line-soft border-t border-line-soft text-corpo">
          {extrato.data.map((l) => (
            <li
              key={l.id}
              className="flex items-baseline justify-between gap-3 px-4 py-2"
              data-lancamento={l.tipo}
            >
              <span>
                <span className="font-medium">{rotuloLancamento(l.tipo)}</span>
                <span className="ml-2 text-xs tabular-nums text-text-faint">{formatarDataHora(l.criadoEm)}</span>
              </span>
              <span
                className={`font-semibold tabular-nums ${sentidoLancamento(l) === "saida" ? "text-text-dim" : "text-ok-fg"}`}
              >
                {sentidoLancamento(l) === "entrada" ? "+" : ""}
                {formatoReais.format(l.valor)}
              </span>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
