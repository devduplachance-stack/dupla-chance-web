"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { chaveExtrato, chaveSaldo } from "@/features/conta/api";
import { esperaReconexao } from "@/features/jogos/tempo-real";
import type { SaldoResposta } from "@/lib/api/tipos";
import { useAuth } from "@/store/auth";
import { chaveBilhetes } from "./api";
import { criarLeitorSse, lerBilheteLiquidado } from "./tempo-real";

/**
 * Cliente logado: assina GET /api/bilhetes/stream e, a cada bilhete liquidado, poe o saldo novo no
 * cache (cabecalho e Minha conta mudam na hora) e recarrega os bilhetes (status, valor pago, placar).
 * Caiu: reconecta com backoff e recarrega bilhetes e saldo (o stream nao repete o que perdeu). Sem render.
 */
export function BilhetesTempoReal() {
  const queryClient = useQueryClient();
  const token = useAuth((s) => s.token);
  const clienteId = useAuth((s) => (s.usuario?.perfil === "Cliente" ? s.usuario.clientId : null));

  useEffect(() => {
    const base = process.env.NEXT_PUBLIC_API_URL;
    if (!base || !token || !clienteId) return;

    const controle = new AbortController();
    let timer: ReturnType<typeof setTimeout> | undefined;
    let tentativas = 0;

    const recarregar = () => {
      void queryClient.invalidateQueries({ queryKey: chaveBilhetes });
      void queryClient.invalidateQueries({ queryKey: chaveSaldo(clienteId) });
      void queryClient.invalidateQueries({ queryKey: chaveExtrato(clienteId) });
    };

    async function conectar() {
      try {
        const resposta = await fetch(`${base}/api/bilhetes/stream`, {
          headers: { Accept: "text/event-stream", Authorization: `Bearer ${token}` },
          signal: controle.signal,
        });
        // Token recusado ou sem perfil de cliente: nao insiste (a sessao expira pelo cliente HTTP).
        if (resposta.status === 401 || resposta.status === 403) return;
        if (!resposta.ok || !resposta.body) throw new Error(`stream de bilhetes: ${resposta.status}`);
        // Reconectou: o que foi liquidado enquanto estava fora nao vem no stream.
        if (tentativas > 0) recarregar();
        tentativas = 0;

        const ler = criarLeitorSse();
        const leitor = resposta.body.pipeThrough(new TextDecoderStream()).getReader();
        for (;;) {
          const { value, done } = await leitor.read();
          if (done) break;
          for (const e of ler(value)) {
            if (e.evento !== "bilhete") continue;
            const b = lerBilheteLiquidado(e.dados);
            if (!b) continue;
            queryClient.setQueryData<SaldoResposta>(chaveSaldo(clienteId!), { clienteId: clienteId!, saldo: b.saldo });
            void queryClient.invalidateQueries({ queryKey: chaveBilhetes });
            void queryClient.invalidateQueries({ queryKey: chaveExtrato(clienteId!) });
          }
        }
      } catch {
        if (controle.signal.aborted) return;
      }
      if (controle.signal.aborted) return;
      timer = setTimeout(() => void conectar(), esperaReconexao(tentativas++));
    }

    void conectar();
    return () => {
      controle.abort();
      clearTimeout(timer);
    };
  }, [queryClient, token, clienteId]);

  return null;
}
