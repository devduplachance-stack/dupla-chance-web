import type { EstadoAoVivo, Jogo } from "./api";

// Deltas do SSE de precos (GET /api/ingestao/precos/stream) aplicados a lista de jogos do cache.
// Funcoes puras: devolvem uma lista nova so com o jogo/mercado/selecao que mudou trocado (o resto
// mantem a referencia, para o React so redesenhar o que mudou). Delta de algo que o cache nao tem e
// ignorado: entrada de jogo/mercado novo chega como "catalogo" e o cliente recarrega a lista.

/** event: selecao. Odd OFERTADA (fator global aplicado), a mesma que o aceite confere. */
export type DeltaSelecao = {
  selecao: string;
  mercado: string;
  jogo: string;
  odd: number | null;
  estado: string | null;
  versao: number | null;
};

/** event: mercado. Aberto = da para apostar (feed aberto e jogo ainda nao comecou). */
export type DeltaMercado = { mercado: string; jogo: string; aberto: boolean };

function eDeltaSelecao(v: unknown): v is DeltaSelecao {
  const d = v as DeltaSelecao;
  return (
    !!d &&
    typeof d.selecao === "string" &&
    typeof d.mercado === "string" &&
    typeof d.jogo === "string" &&
    (d.odd === null || typeof d.odd === "number") &&
    (d.estado === null || typeof d.estado === "string") &&
    (d.versao === null || typeof d.versao === "number")
  );
}

function eDeltaMercado(v: unknown): v is DeltaMercado {
  const d = v as DeltaMercado;
  return !!d && typeof d.mercado === "string" && typeof d.jogo === "string" && typeof d.aberto === "boolean";
}

/** JSON do "data:" -> delta, ou null se nao tiver o formato (evento ignorado, sem quebrar a tela). */
export function lerDelta(tipo: "selecao", data: string): DeltaSelecao | null;
export function lerDelta(tipo: "mercado", data: string): DeltaMercado | null;
export function lerDelta(tipo: "selecao" | "mercado", data: string): DeltaSelecao | DeltaMercado | null {
  try {
    const v: unknown = JSON.parse(data);
    return (tipo === "selecao" ? eDeltaSelecao(v) : eDeltaMercado(v)) ? (v as DeltaSelecao | DeltaMercado) : null;
  } catch {
    return null;
  }
}

/** Troca odd, estado e versao da selecao. Sem a selecao no cache: a mesma lista. */
export function aplicarSelecao(jogos: Jogo[], d: DeltaSelecao): Jogo[] {
  let mudou = false;
  const r = jogos.map((j) => {
    if (j.jogo !== d.jogo) return j;
    const mercados = j.mercados.map((m) => {
      if (m.mercado !== d.mercado) return m;
      const selecoes = m.selecoes.map((s) => {
        if (s.selecao !== d.selecao) return s;
        if (s.odd === d.odd && s.estado === d.estado && s.versao === d.versao) return s;
        mudou = true;
        return { ...s, odd: d.odd, estado: d.estado, versao: d.versao };
      });
      return selecoes.some((s, i) => s !== m.selecoes[i]) ? { ...m, selecoes } : m;
    });
    return mercados.some((m, i) => m !== j.mercados[i]) ? { ...j, mercados } : j;
  });
  return mudou ? r : jogos;
}

/** Abre ou fecha o mercado (fechado: os botoes desabilitam). Sem o mercado no cache: a mesma lista. */
export function aplicarMercado(jogos: Jogo[], d: DeltaMercado): Jogo[] {
  let mudou = false;
  const r = jogos.map((j) => {
    if (j.jogo !== d.jogo) return j;
    const mercados = j.mercados.map((m) => {
      if (m.mercado !== d.mercado || m.aberto === d.aberto) return m;
      mudou = true;
      return { ...m, aberto: d.aberto };
    });
    return mercados.some((m, i) => m !== j.mercados[i]) ? { ...j, mercados } : j;
  });
  return mudou ? r : jogos;
}

/**
 * event: aovivo. Placar/relogio/status de um jogo ao vivo. segundosJogados e o relogio no momento do evento (com
 * relogioRodando, a tela conta para frente). status: live | settled | cancelled (fim: o jogo sai do ao vivo).
 */
export type DeltaAoVivo = EstadoAoVivo & { jogo: string; status: string };

function eDeltaAoVivo(v: unknown): v is DeltaAoVivo {
  const d = v as DeltaAoVivo;
  const numOuNulo = (x: unknown) => x === null || x === undefined || typeof x === "number";
  return (
    !!d &&
    typeof d.jogo === "string" &&
    typeof d.status === "string" &&
    typeof d.suspenso === "boolean" &&
    numOuNulo(d.placarCasa) &&
    numOuNulo(d.placarFora) &&
    numOuNulo(d.minuto) &&
    numOuNulo(d.segundosJogados) &&
    (d.relogioRodando === null || d.relogioRodando === undefined || typeof d.relogioRodando === "boolean")
  );
}

/** JSON do "data:" de um evento aovivo, ou null se nao tiver o formato. */
export function lerDeltaAoVivo(data: string): DeltaAoVivo | null {
  try {
    const v: unknown = JSON.parse(data);
    return eDeltaAoVivo(v) ? v : null;
  } catch {
    return null;
  }
}

/** O jogo acabou (settled/cancelled): a lista e recarregada (ele sai do book). */
export function fimDeJogo(d: Pick<DeltaAoVivo, "status">): boolean {
  return d.status !== "live";
}

/** Troca placar/relogio do jogo (e marca Live). Sem o jogo no cache ou sem mudanca: a mesma lista. */
export function aplicarAoVivo(jogos: Jogo[], d: DeltaAoVivo): Jogo[] {
  if (fimDeJogo(d)) return jogos;
  const aoVivo: EstadoAoVivo = {
    placarCasa: d.placarCasa ?? null,
    placarFora: d.placarFora ?? null,
    minuto: d.minuto ?? null,
    segundosJogados: d.segundosJogados ?? null,
    relogioRodando: d.relogioRodando ?? null,
    suspenso: d.suspenso,
  };
  let mudou = false;
  const r = jogos.map((j) => {
    if (j.jogo !== d.jogo) return j;
    const a = j.aoVivo;
    if (
      j.status === "Live" &&
      a &&
      a.placarCasa === aoVivo.placarCasa &&
      a.placarFora === aoVivo.placarFora &&
      a.minuto === aoVivo.minuto &&
      a.segundosJogados === aoVivo.segundosJogados &&
      a.relogioRodando === aoVivo.relogioRodando &&
      a.suspenso === aoVivo.suspenso
    )
      return j;
    mudou = true;
    return { ...j, status: "Live", aoVivo };
  });
  return mudou ? r : jogos;
}

/** Espera antes da tentativa `n` (0, 1, 2...) de reconectar: 1s, 2s, 4s... ate 30s. */
export function esperaReconexao(n: number): number {
  return Math.min(30_000, 1_000 * 2 ** Math.max(0, n));
}

/** URL do stream; com o ultimo id visto, a API repete o que perdeu (ou manda "recarregar"). */
export function urlStream(base: string, ultimoId: string | null): string {
  const url = `${base}/api/ingestao/precos/stream`;
  return ultimoId ? `${url}?ultimoId=${encodeURIComponent(ultimoId)}` : url;
}
