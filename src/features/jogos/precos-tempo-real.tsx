"use client";

import { useQueryClient } from "@tanstack/react-query";
import { useEffect } from "react";
import { useBilhete } from "@/store/bilhete";
import { chaveJogos, type Jogo } from "./api";
import { useTempoReal } from "./estado-tempo-real";
import {
  aplicarAoVivo,
  aplicarMercado,
  aplicarSelecao,
  esperaReconexao,
  fimDeJogo,
  lerDelta,
  lerDeltaAoVivo,
  urlStream,
} from "./tempo-real";

/**
 * Assina GET /api/ingestao/precos/stream e aplica os deltas em TODAS as consultas de jogos (book inteiro, destaque,
 * liga, jogo: mesmo prefixo de chave) e no bilhete. O fetch de /api/ingestao/precos continua sendo a carga inicial; "catalogo"/"recarregar"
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

    // Prefixo: invalida todas as consultas de jogos (e o catalogo da vitrine, que muda junto com o book).
    const recarregar = () => {
      void queryClient.invalidateQueries({ queryKey: chaveJogos });
      void queryClient.invalidateQueries({ queryKey: ["vitrine"] });
    };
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
        if (!ultimoId && queryClient.getQueriesData({ queryKey: chaveJogos }).some(([, d]) => d !== undefined)) recarregar();
      };

      fonte.addEventListener("selecao", (e) => {
        lembrar(e);
        const d = lerDelta("selecao", e.data);
        if (!d) return;
        queryClient.setQueriesData<Jogo[]>({ queryKey: chaveJogos }, (jogos) => (jogos ? aplicarSelecao(jogos, d) : jogos));
        useBilhete.getState().aplicarPreco(d.selecao, d.estado === "Open" ? d.odd : null, d.versao);
      });

      fonte.addEventListener("mercado", (e) => {
        lembrar(e);
        const d = lerDelta("mercado", e.data);
        if (d) queryClient.setQueriesData<Jogo[]>({ queryKey: chaveJogos }, (jogos) => (jogos ? aplicarMercado(jogos, d) : jogos));
      });

      // Placar/relogio do ao vivo. Fim de jogo: recarrega (o jogo sai da lista e do menu "Ao vivo").
      fonte.addEventListener("aovivo", (e) => {
        lembrar(e);
        const d = lerDeltaAoVivo(e.data);
        if (!d) return;
        if (fimDeJogo(d)) {
          recarregar();
          return;
        }
        queryClient.setQueriesData<Jogo[]>({ queryKey: chaveJogos }, (jogos) =>
          jogos ? aplicarAoVivo(jogos, d) : jogos,
        );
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
