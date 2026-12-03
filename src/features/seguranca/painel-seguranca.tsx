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
    <p role="alert" className="aviso aviso-wait mb-3">
      <span className="font-semibold">Ative o 2FA para continuar.</span> Como Admin, você precisa ativar a verificação
      em duas etapas antes de usar o sistema.
    </p>
  );

  if (card === "carregando") {
    return (
      <section aria-busy="true" className="cartao px-[15px] py-6 text-sm text-text-dim">
        Carregando…
      </section>
    );
  }

  if (card === "erro") {
    return (
      <section className="aviso aviso-bad">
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
    <div className="space-y-3">
      <p role="status" className="aviso aviso-ok">
        {recemAtivado
          ? "2FA ativado. A partir do próximo login, além da senha, será pedido o código do app autenticador."
          : "O 2FA está ativo nesta conta."}
      </p>
      <RegenerarCodigos />
      <DesativarDoisFatores />
    </div>
  );
}
