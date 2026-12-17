"use client";

import { useState } from "react";
import { buttonVariants } from "@/components/ui/button";
import type { BilheteResposta, CashoutResposta } from "@/lib/api/tipos";
import { formatoReais } from "@/lib/formatos";
import { useCotacaoCashout, useEncerrarCashout } from "./api";
import { consultaCashout, reacaoARecusa, rotuloBotaoCashout, valorOfertado } from "./apresentacao";

/**
 * "Encerrar por R$ X" no bilhete aberto: a casa recompra a aposta pelo valor atual. Some quando o cashout esta
 * indisponivel. Ao clicar, congela o valor visto e pede confirmacao; se o valor mudou ate o envio, mostra o novo e
 * pede de novo. Com perna ao vivo o envio espera o atraso de aceite (pode levar alguns segundos).
 */
export function BotaoCashout({ bilhete }: { bilhete: Pick<BilheteResposta, "id" | "status"> }) {
  const ativo = consultaCashout(bilhete.status);
  const cotacao = useCotacaoCashout(bilhete.id, ativo);
  const encerrar = useEncerrarCashout(bilhete.id);
  // Cotacao congelada ao abrir a confirmacao: o refetch nao troca o valor debaixo do dedo do cliente.
  const [vista, setVista] = useState<CashoutResposta | null>(null);
  const [aviso, setAviso] = useState<{ texto: string; ruim: boolean } | null>(null);

  if (!ativo) return null;

  const valorVisto = valorOfertado(vista);
  if (vista && valorVisto !== null) {
    return (
      <div className="aviso aviso-wait space-y-2.5 text-sm" role="group" aria-label="Confirmar cashout">
        {aviso && <p className="font-semibold">{aviso.texto}</p>}
        <p>
          Encerrar esta aposta por <strong>{formatoReais.format(valorVisto)}</strong>? O valor entra no seu saldo agora
          e a aposta sai do jogo.
        </p>
        {encerrar.isError && <p className="text-destructive">{encerrar.error.message}</p>}
        <div className="flex gap-2">
          <button
            type="button"
            disabled={encerrar.isPending}
            onClick={() =>
              encerrar.mutate(
                { valor: valorVisto, versao: vista.versao ?? null },
                {
                  onSuccess: (r) => {
                    if (r.tipo === "executado") {
                      setVista(null);
                      setAviso({
                        texto: `Aposta encerrada: ${formatoReais.format(r.resposta.valorPago)} no saldo.`,
                        ruim: false,
                      });
                      return;
                    }
                    const reacao = reacaoARecusa(r.resposta);
                    if (reacao.tipo === "reconfirmar") {
                      setVista(reacao.cotacao);
                      setAviso({ texto: reacao.mensagem, ruim: false });
                    } else {
                      setVista(null);
                      setAviso({ texto: reacao.mensagem, ruim: true });
                    }
                  },
                },
              )
            }
            className={buttonVariants({ variant: "destaque", size: "sm" })}
          >
            {encerrar.isPending ? "Encerrando…" : "Confirmar"}
          </button>
          <button
            type="button"
            disabled={encerrar.isPending}
            onClick={() => {
              setVista(null);
              setAviso(null);
              encerrar.reset();
            }}
            className={buttonVariants({ variant: "ghost", size: "sm" })}
          >
            Cancelar
          </button>
        </div>
      </div>
    );
  }

  const valor = valorOfertado(cotacao.data);
  return (
    <>
      {aviso && <p className={`text-sm ${aviso.ruim ? "text-text-dim" : "text-ok-fg"}`}>{aviso.texto}</p>}
      {valor !== null && cotacao.data && (
        <div className="flex justify-end">
          <button
            type="button"
            onClick={() => {
              setAviso(null);
              encerrar.reset();
              setVista(cotacao.data);
            }}
            className={buttonVariants({ variant: "outline", size: "sm" })}
          >
            {rotuloBotaoCashout(valor)}
          </button>
        </div>
      )}
    </>
  );
}
