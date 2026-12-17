import type { CoberturaModeloGols, LinhaRelatorioPrecificacao } from "@/lib/api/tipos";

/** 0.0412 -> "4,12%"; null -> "—". */
export function pct(v: number | null | undefined): string {
  if (v === null || v === undefined) return "—";
  return `${(v * 100).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}%`;
}

/** Creditos: 1234.5 -> "1.234,50". */
export function creditos(v: number): string {
  return v.toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

/**
 * Leitura rapida de uma linha: "alerta" quando o hold real ficou muito abaixo do teorico (com volume) ou o CLV medio
 * e positivo (o apostador bate o fechamento: preco atrasado ou mercado mal ancorado); senao "ok"; sem dados, "sem-dados".
 */
export function sinal(l: LinhaRelatorioPrecificacao, minimoApostas = 30): "alerta" | "ok" | "sem-dados" {
  const clvRuim = l.clvMedio !== null && l.clvMedio !== undefined && l.comClv >= minimoApostas && l.clvMedio > 0;
  const holdRuim =
    l.holdReal !== null && l.holdReal !== undefined && l.holdTeorico !== null && l.holdTeorico !== undefined &&
    l.simplesLiquidadas >= minimoApostas && l.holdReal < l.holdTeorico - 0.05;
  if (clvRuim || holdRuim) return "alerta";
  if (l.comClv === 0 && l.simplesLiquidadas === 0) return "sem-dados";
  return "ok";
}

/** Nomes legiveis dos grupos de mercado (tipo sem linha). */
const NOMES: Record<string, string> = {
  "1x2": "Resultado final",
  dupla_chance: "Dupla chance",
  empate_anula: "Empate anula",
  ambas_marcam: "Ambas marcam",
  total_gols: "Total de gols",
  handicap: "Handicap asiático",
  hcp_europeu: "Handicap europeu",
  placar_exato: "Placar exato",
  total_casa: "Total do mandante",
  total_fora: "Total do visitante",
  gols_exatos: "Gols exatos",
  faixa_gols: "Faixa de gols",
  par_impar: "Par/ímpar",
  margem_vitoria: "Margem de vitória",
  times_marcam: "Quais times marcam",
  sem_sofrer_casa: "Mandante sem sofrer gol",
  sem_sofrer_fora: "Visitante sem sofrer gol",
  primeiro_marcar: "Primeiro a marcar",
  ultimo_marcar: "Último a marcar",
  intervalo_final: "Intervalo/final",
  primeiro_tempo_1x2: "Resultado 1º tempo",
  segundo_tempo_1x2: "Resultado 2º tempo",
  primeiro_tempo_total: "Total 1º tempo",
  segundo_tempo_total: "Total 2º tempo",
  primeiro_tempo_dupla_chance: "Dupla chance 1º tempo",
  primeiro_tempo_ambas_marcam: "Ambas marcam 1º tempo",
  primeiro_tempo_total_casa: "Total do mandante 1º tempo",
  primeiro_tempo_total_fora: "Total do visitante 1º tempo",
  primeiro_tempo_par_impar: "Par/ímpar 1º tempo",
  primeiro_tempo_primeiro_marcar: "Primeiro a marcar 1º tempo",
  segundo_tempo_par_impar: "Par/ímpar 2º tempo",
  tempos_gol_em_ambos: "Gol nos dois tempos",
  tempos_casa_marca_ambos: "Mandante marca nos dois tempos",
  tempos_fora_marca_ambos: "Visitante marca nos dois tempos",
  tempos_mais_gols: "Tempo com mais gols",
  resultado_total: "Resultado + total",
  escanteios_total: "Total de escanteios",
  escanteios_handicap: "Handicap de escanteios",
  cartoes_total: "Total de cartões",
  cartoes_handicap: "Handicap de cartões",
};

export function nomeGrupoMercado(grupo: string): string {
  const menosAmbos = /^tempos_menos_(\d+(?:\.\d+)?)_ambos$/.exec(grupo);
  if (menosAmbos) return `Menos de ${menosAmbos[1].replace(".", ",")} em cada tempo`;
  return NOMES[grupo] ?? grupo;
}

/**
 * Cobertura do modelo de gols no ultimo ciclo do feed: "Modelo de gols em 41 de 52 jogos (79%) · 8 sem 1x2 justo ·
 * 3 sem linha .5". Sem ciclo do feed real (null) ou sem jogos: null (a tela nao mostra a faixa).
 */
export function textoCoberturaModelo(c: CoberturaModeloGols | null | undefined): string | null {
  if (!c || c.jogosFutebolPreJogo === 0) return null;
  const partes = [`Modelo de gols em ${c.comModelo} de ${c.jogosFutebolPreJogo} jogos (${Math.round((c.comModelo / c.jogosFutebolPreJogo) * 100)}%)`];
  if (c.semUmXDois > 0) partes.push(`${c.semUmXDois} sem 1x2 justo`);
  if (c.semLinhaMeia > 0) partes.push(`${c.semLinhaMeia} sem linha .5`);
  return partes.join(" · ");
}
