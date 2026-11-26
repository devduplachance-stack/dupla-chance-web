"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useAuth } from "@/store/auth";
import { chaveStatusDoisFatores, useStatusDoisFatores } from "./api";
import { AtivarDoisFatores } from "./ativar-dois-fatores";
import { cardSeguranca } from "./codigos";
import { DesativarDoisFatores } from "./desativar-dois-fatores";
import { RegenerarCodigos } from "./regenerar-codigos";

/**
 * /seguranca: so o card que faz sentido pelo GET /2fa/status — "Ativar 2FA" sem 2FA, "Códigos de
 * recuperação" com 2FA ativo. Enquanto carrega, um estado neutro.
 */
export function PainelSeguranca() {
  const status = useStatusDoisFatores();
  const queryClient = useQueryClient();
  const [recemAtivado, setRecemAtivado] = useState(false);
  const deveAtivar2fa = useAuth((s) => s.deveAtivar2fa);
  const concluirAtivacao2fa = useAuth((s) => s.concluirAtivacao2fa);
  const card = cardSeguranca(status);

  // 2FA ja ativo (por exemplo, ativado em outra aba): libera o admin do redirect forcado.
  useEffect(() => {
    if (status.data?.ativo && deveAtivar2fa) concluirAtivacao2fa();
  }, [status.data?.ativo, deveAtivar2fa, concluirAtivacao2fa]);

  const avisoObrigatorio = deveAtivar2fa && (
    <p role="alert" className="mb-4 rounded-md border border-amber-500/50 bg-amber-500/10 px-3 py-2 text-sm text-amber-100">
      <span className="font-semibold">Ative o 2FA para continuar.</span> Como Admin, você precisa ativar a verificação
      em duas etapas antes de usar o sistema.
    </p>
  );

  if (card === "carregando") {
    return (
      <section aria-busy="true" className="rounded-lg border border-border bg-card px-4 py-6 text-sm text-muted-foreground">
        Carregando…
      </section>
    );
  }

  if (card === "erro") {
    return (
      <section className="rounded-lg border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm">
        Não foi possível ver o status do 2FA. {status.error?.message}
      </section>
    );
  }

  if (card === "ativar") {
    return (
      <>
        {avisoObrigatorio}
        <AtivarDoisFatores
          onConcluido={() => {
            // So depois de o usuario guardar os codigos: a pagina troca para o card de regenerar e o
            // admin fica liberado do redirect forcado.
            setRecemAtivado(true);
            concluirAtivacao2fa();
            void queryClient.invalidateQueries({ queryKey: chaveStatusDoisFatores });
          }}
        />
      </>
    );
  }

  return (
    <div className="space-y-4">
      <p role="status" className="rounded-md border border-emerald-500/40 bg-emerald-500/10 px-3 py-2 text-sm text-emerald-100">
        {recemAtivado
          ? "2FA ativado. A partir do próximo login, além da senha, será pedido o código do app autenticador."
          : "O 2FA está ativo nesta conta."}
      </p>
      <RegenerarCodigos />
      <DesativarDoisFatores />
    </div>
  );
}
