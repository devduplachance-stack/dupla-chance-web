"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useBilhete } from "@/store/bilhete";
import { chaveJogos, type Jogo } from "./api";
import { useTempoReal } from "./estado-tempo-real";
import { aplicarMercado, aplicarSelecao, esperaReconexao, lerDelta, urlStream } from "./tempo-real";

/**
 * Assina GET /api/ingestao/precos/stream e aplica os deltas no cache de jogos (card, detalhe) e no
 * bilhete. O fetch de /api/ingestao/precos continua sendo a carga inicial; "catalogo"/"recarregar"
 * refazem esse fetch. Caiu: o EventSource reconecta sozinho (retry do servidor, com Last-Event-ID);
 * se ele desistir (erro HTTP, rede), recria com backoff passando o ultimo id visto. Sem render.
 */
export function PrecosTempoReal() {
  const queryClient = useQueryClient();

  useEffect(() => {
    const base = process.env.NEXT_PUBLIC_API_URL;
    if (!base || typeof EventSource === "undefined") return;

    let fonte: EventSource | null = null;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let tentativas = 0;
    let ultimoId: string | null = null;
    let encerrado = false;

    const recarregar = () => void queryClient.invalidateQueries({ queryKey: chaveJogos });
    const lembrar = (e: MessageEvent) => {
      if (e.lastEventId) ultimoId = e.lastEventId;
    };

    function conectar() {
      fonte = new EventSource(urlStream(base!, ultimoId));

      fonte.onopen = () => {
        tentativas = 0;
        useTempoReal.setState({ conectado: true });
        // Sem id (1a conexao): o que mudou entre o fetch inicial e agora nao vem no stream; se a lista
        // ja estava carregada, busca de novo. Com id, a API repete o que perdemos (ou manda recarregar).
        if (!ultimoId && queryClient.getQueryState(chaveJogos)?.status === "success") recarregar();
      };

      fonte.addEventListener("selecao", (e) => {
        lembrar(e);
        const d = lerDelta("selecao", e.data);
        if (!d) return;
        queryClient.setQueryData<Jogo[]>(chaveJogos, (jogos) => (jogos ? aplicarSelecao(jogos, d) : jogos));
        useBilhete.getState().aplicarPreco(d.selecao, d.estado === "Open" ? d.odd : null, d.versao);
      });

      fonte.addEventListener("mercado", (e) => {
        lembrar(e);
        const d = lerDelta("mercado", e.data);
        if (d) queryClient.setQueryData<Jogo[]>(chaveJogos, (jogos) => (jogos ? aplicarMercado(jogos, d) : jogos));
      });

      for (const tipo of ["catalogo", "recarregar"]) {
        fonte.addEventListener(tipo, (e) => {
          lembrar(e);
          recarregar();
        });
      }

      fonte.onerror = () => {
        useTempoReal.setState({ conectado: false });
        // CONNECTING: o navegador ja esta reconectando (com Last-Event-ID). CLOSED: desistiu; recria.
        if (fonte?.readyState !== EventSource.CLOSED || encerrado) return;
        fonte = null;
        timer = setTimeout(conectar, esperaReconexao(tentativas++));
      };
    }

    conectar();
    return () => {
      encerrado = true;
      clearTimeout(timer);
      fonte?.close();
      useTempoReal.setState({ conectado: false });
    };
  }, [queryClient]);

  return null;
}
