"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { chaveStatusDoisFatores, useStatusDoisFatores } from "./api";
import { AtivarDoisFatores } from "./ativar-dois-fatores";
import { cardSeguranca } from "./codigos";
import { DesativarDoisFatores } from "./desativar-dois-fatores";
import { RegenerarCodigos } from "./regenerar-codigos";

/**
 * /seguranca: so o card que faz sentido pelo GET /2fa/status — "Ativar 2FA" sem 2FA, "Códigos de
 * recuperação" e "Desativar" com 2FA ativo. Enquanto carrega, um estado neutro. O 2FA e opcional
 * para todos os perfis: nada aqui e obrigatorio.
 */
export function PainelSeguranca() {
  const status = useStatusDoisFatores();
  const queryClient = useQueryClient();
  const [recemAtivado, setRecemAtivado] = useState(false);
  const card = cardSeguranca(status);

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
      <AtivarDoisFatores
        onConcluido={() => {
          // So depois de o usuario guardar os codigos: a pagina troca para o card de regenerar.
          setRecemAtivado(true);
          void queryClient.invalidateQueries({ queryKey: chaveStatusDoisFatores });
        }}
      />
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
