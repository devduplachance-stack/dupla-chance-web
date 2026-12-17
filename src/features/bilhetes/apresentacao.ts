import type { BilheteResposta, BilheteSelecaoResposta } from "@/lib/api/tipos";

// Como um bilhete aparece na tela (Minhas apostas e Gerencia). Regras, nao componentes, para testar.

/** Status do bilhete na API (StatusBilhete do Orquestrador). */
export const STATUS_ABERTO = "Aberto";
export const STATUS_GANHO = "Ganho";
export const STATUS_PERDIDO = "Perdido";
/** Todas as selecoes anuladas (jogo cancelado/abandonado, push): o valor apostado volta. */
export const STATUS_DEVOLVIDO = "Devolvido";
/** Encerrada pelo cliente antes do fim (cashout): a casa pagou o valor oferecido. */
export const STATUS_CASHOUT = "Cashout";

const CORES_STATUS: Record<string, string> = {
  [STATUS_ABERTO]: "pill-wait",
  [STATUS_GANHO]: "pill-ok",
  [STATUS_PERDIDO]: "pill-bad",
  [STATUS_DEVOLVIDO]: "pill-info",
  [STATUS_CASHOUT]: "pill-gold",
};

/** Cor do selo (utilitario pill-* do globals.css): ambar Aberto, verde Ganho, vermelho Perdido, azul Devolvido, dourado Cashout; desconhecido, neutro. */
export function corDoStatus(status: string): string {
  return CORES_STATUS[status] ?? "pill-neutral";
}

/** "Multipla" da API vira "Múltipla" e "CriarAposta" vira "Criar aposta" na tela. */
export function rotuloDoTipo(tipo: string): string {
  if (tipo === "Multipla") return "Múltipla";
  if (tipo === "CriarAposta") return "Criar aposta";
  return tipo;
}

/**
 * Valor a mostrar: potencial se Aberto; depois de liquidado, o valor pago (retorno creditado), que vem
 * da API. Ganho paga o premio travado no aceite (na multipla com perna devolvida, menos que o
 * potencial); Devolvido devolve o valor apostado; Perdido paga 0. Bilhete liquidado antes de a API
 * mandar o valor pago: Ganho = premio potencial, Devolvido = valor apostado.
 */
export function premioDoBilhete(b: Pick<BilheteResposta, "status" | "premioPotencial" | "valor" | "valorPago">): {
  rotulo: string;
  valor: number | null;
} {
  switch (b.status) {
    case STATUS_GANHO:
      return { rotulo: "Valor pago", valor: b.valorPago ?? b.premioPotencial };
    case STATUS_DEVOLVIDO:
      return { rotulo: "Valor devolvido", valor: b.valorPago ?? b.valor };
    case STATUS_PERDIDO:
      return { rotulo: "Valor pago", valor: b.valorPago ?? 0 };
    case STATUS_CASHOUT:
      return { rotulo: "Valor do cashout", valor: b.valorPago ?? null };
    default:
      return { rotulo: "Prêmio potencial", valor: b.premioPotencial };
  }
}

/**
 * Resultado da selecao na API (SettlementResult) -> texto e cor do selo. Linha de quarto (ex.: handicap
 * -0.75) liquida em duas metades: "Meio ganho" (metade ganha + metade devolvida) e "Meio perdido"
 * (metade devolvida + metade perdida).
 */
const RESULTADOS: Record<string, { rotulo: string; cor: string }> = {
  Won: { rotulo: "Ganhou", cor: "pill-ok" },
  HalfWon: { rotulo: "Meio ganho", cor: "pill-ok" },
  Lost: { rotulo: "Perdeu", cor: "pill-bad" },
  HalfLost: { rotulo: "Meio perdido", cor: "pill-bad" },
  Void: { rotulo: "Devolvida", cor: "pill-info" },
};

/** Selo da selecao que o sistema nao sabe liquidar (mercado desconhecido): espera o gerente. */
export const AGUARDANDO_MANUAL = { rotulo: "Aguardando liquidação manual", cor: "pill-alerta" } as const;

/** Selo do resultado. Sem resultado: o de liquidacao manual, se for o caso; senao null (em aberto). */
export function resultadoDaSelecao(
  resultado: string | null | undefined,
  aguardandoManual = false,
): { rotulo: string; cor: string } | null {
  if (!resultado) return aguardandoManual ? AGUARDANDO_MANUAL : null;
  return RESULTADOS[resultado] ?? { rotulo: resultado, cor: "pill-neutral" };
}

/**
 * Nome legivel da selecao, com o que o bilhete congelou no aceite (o jogo pode ja ter saido do book):
 * rotulo ("Flamengo -0.75"), mercado ("Handicap asiático"), jogo ("Flamengo x Corinthians") e
 * competicao. Bilhete antigo sem descricao: o proprio id da selecao, sem mercado/jogo.
 */
export function descricaoDaSelecao(
  s: Pick<
    BilheteSelecaoResposta,
    "selecao" | "mandante" | "visitante" | "competicao" | "nomeMercado" | "rotuloSelecao"
  >,
): { rotulo: string; nomeMercado: string | null; descricaoJogo: string | null; competicao: string | null } {
  return {
    rotulo: s.rotuloSelecao || s.selecao,
    nomeMercado: s.nomeMercado || null,
    descricaoJogo: s.mandante && s.visitante ? `${s.mandante} x ${s.visitante}` : null,
    competicao: s.competicao || null,
  };
}

/**
 * Nota do desfecho quando o jogo NAO terminou normalmente (encerramentoJogo da API), ao lado do selo:
 * desistencia no tenis (Vencedor liquidado para quem avanca; games, ou o Vencedor sem set completo,
 * devolvidos porque a partida ficou incompleta), jogo cancelado ou abandonado. Null no fim normal.
 */
export function desfechoDaSelecao(s: Pick<BilheteSelecaoResposta, "resultado" | "encerramentoJogo">): string | null {
  if (!s.resultado) return null;
  switch (s.encerramentoJogo) {
    case "Desistencia":
      return s.resultado === "Void" ? "Desistência: partida incompleta" : "Liquidada pela desistência";
    case "Cancelado":
      return "Jogo cancelado";
    case "Abandonado":
      return "Jogo abandonado";
    default:
      return null;
  }
}

/** Rotulo do placar: "final" no fim normal; na desistencia, o placar e o de quando ela aconteceu. */
export function rotuloDoPlacar(s: Pick<BilheteSelecaoResposta, "encerramentoJogo">): string {
  return s.encerramentoJogo === "Desistencia" ? "na desistência" : "final";
}

/** Placar final ("2 x 1"), ou null se o jogo da selecao ainda nao terminou (ou foi liquidado a mao). */
export function placarFinal(s: Pick<BilheteSelecaoResposta, "placarCasa" | "placarFora">): string | null {
  return s.placarCasa == null || s.placarFora == null ? null : `${s.placarCasa} x ${s.placarFora}`;
}

/** Do mais recente ao mais antigo (sem alterar a lista recebida). */
export function maisRecentesPrimeiro<T extends Pick<BilheteResposta, "criadoEm">>(bilhetes: readonly T[]): T[] {
  return [...bilhetes].sort((a, b) => Date.parse(b.criadoEm) - Date.parse(a.criadoEm));
}

/** Perna do bilhete na tela: selecao simples, ou bloco same-game (Criar aposta dentro da multipla) com a odd do bloco. */
export type PernaExibida =
  | { tipo: "simples"; selecao: BilheteSelecaoResposta }
  | {
      tipo: "bloco";
      indice: number;
      odd: number | null;
      descricaoJogo: string | null;
      selecoes: BilheteSelecaoResposta[];
    };

/**
 * Agrupa as selecoes do mesmo bloco same-game (pernaSameGame igual) numa perna so, na posicao da primeira delas,
 * com a odd combinada do bloco (oddPerna). Selecao sem pernaSameGame segue simples.
 */
export function pernasExibidas(selecoes: readonly BilheteSelecaoResposta[]): PernaExibida[] {
  const pernas: PernaExibida[] = [];
  const blocos = new Map<number, Extract<PernaExibida, { tipo: "bloco" }>>();
  for (const s of selecoes) {
    if (s.pernaSameGame === null || s.pernaSameGame === undefined) {
      pernas.push({ tipo: "simples", selecao: s });
      continue;
    }
    let bloco = blocos.get(s.pernaSameGame);
    if (!bloco) {
      const jogo = s.mandante && s.visitante ? `${s.mandante} x ${s.visitante}` : null;
      bloco = { tipo: "bloco", indice: s.pernaSameGame, odd: s.oddPerna ?? null, descricaoJogo: jogo, selecoes: [] };
      blocos.set(s.pernaSameGame, bloco);
      pernas.push(bloco);
    }
    bloco.selecoes.push(s);
  }
  return pernas;
}

/**
 * Pernas do bilhete na tela. Alem dos blocos marcados (pernaSameGame), o bilhete do tipo Criar aposta e UM combo
 * same-game inteiro (a API nao marca o bloco nele): agrupa tudo num bloco so, com a odd do bilhete. Assim a tela
 * nunca mostra as odds soltas das pernas como se fossem multiplicadas.
 */
export function pernasDoBilhete(b: Pick<BilheteResposta, "tipo" | "oddTotal" | "selecoes">): PernaExibida[] {
  const semBloco = b.selecoes.every((s) => s.pernaSameGame === null || s.pernaSameGame === undefined);
  if (b.tipo === "CriarAposta" && semBloco && b.selecoes.length > 0) {
    const s = b.selecoes[0];
    const jogo = s.mandante && s.visitante ? `${s.mandante} x ${s.visitante}` : null;
    return [{ tipo: "bloco", indice: 0, odd: b.oddTotal, descricaoJogo: jogo, selecoes: [...b.selecoes] }];
  }
  return pernasExibidas(b.selecoes);
}
