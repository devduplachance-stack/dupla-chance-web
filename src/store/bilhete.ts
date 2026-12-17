import { create } from "zustand";

export type TipoBilhete = "Simples" | "Multipla";

/** Uma selecao no bilhete, com o que a tela precisa mostrar e o que a aposta vai enviar. */
export type SelecaoBilhete = {
  jogo: string;
  mercado: string;
  selecao: string;
  /** A odd que o cliente viu: a casa recusa com "odd mudou" se o preco vigente for outro. */
  odd: number;
  versao: number;
  /** Para exibir: "Flamengo x Corinthians". */
  descricaoJogo: string;
  /** Para exibir: "Resultado final". */
  nomeMercado: string;
  /** Para exibir: "Flamengo". */
  rotulo: string;
  /**
   * Faz parte do BLOCO same-game do jogo (clicada com "Criar aposta" ligado nele): as selecoes do bloco formam
   * UMA perna, com a odd combinada da casa (correlacao), nao o produto. Ausente/false = perna simples.
   */
  sameGame?: boolean;
  /**
   * Perna de uma Odd Turbinada da vitrine: combo same-game de um jogo, com a odd combinada da oferta (oddBloco) e, riscado,
   * o preco do Criar aposta das mesmas pernas (oddBlocoOriginal). `odd` da perna segue a do book. O aceite
   * so honra a oferta com o bilhete EXATAMENTE igual a ela; qualquer outra mudanca no bilhete (adicionar, remover,
   * Criar aposta, preco novo) desfaz a oferta: o bloco vira um Criar aposta comum, cotado pela casa.
   */
  turbinada?: { id: string; oddBloco: number; oddBlocoOriginal: number };
};

/** Desfaz a oferta: a selecao segue no bloco same-game, que volta a ser cotado pela casa. */
export function semTurbinada(s: SelecaoBilhete): SelecaoBilhete {
  if (!s.turbinada) return s;
  const r = { ...s };
  delete r.turbinada;
  return r;
}

/** Odd Turbinada do bilhete, se TODAS as selecoes sao pernas da mesma oferta (null caso contrario). */
export function turbinadaDoBilhete(selecoes: readonly SelecaoBilhete[]): string | null {
  const id = selecoes[0]?.turbinada?.id;
  return id && selecoes.every((s) => s.turbinada?.id === id) ? id : null;
}

/**
 * Perna do bilhete: uma selecao simples ou o bloco same-game de um jogo (2+ selecoes; bloco de 1 selecao vale
 * como simples). O bilhete e UMA aposta: odd total = produto das odds das pernas.
 */
export type Perna =
  | { tipo: "simples"; jogo: string; descricaoJogo: string; selecao: SelecaoBilhete }
  | { tipo: "sameGame"; jogo: string; descricaoJogo: string; selecoes: SelecaoBilhete[] };

/** Pernas na ordem do bilhete (o bloco entra na posicao da sua primeira selecao). */
export function pernasDoBilhete(selecoes: readonly SelecaoBilhete[]): Perna[] {
  const blocos = new Map<string, SelecaoBilhete[]>();
  for (const s of selecoes) if (s.sameGame) blocos.set(s.jogo, [...(blocos.get(s.jogo) ?? []), s]);

  const pernas: Perna[] = [];
  const vistos = new Set<string>();
  for (const s of selecoes) {
    const bloco = s.sameGame ? blocos.get(s.jogo)! : null;
    if (bloco && bloco.length >= 2) {
      if (vistos.has(s.jogo)) continue;
      vistos.add(s.jogo);
      pernas.push({ tipo: "sameGame", jogo: s.jogo, descricaoJogo: s.descricaoJogo, selecoes: bloco });
    } else {
      pernas.push({ tipo: "simples", jogo: s.jogo, descricaoJogo: s.descricaoJogo, selecao: s });
    }
  }
  return pernas;
}

/** Rotulo automatico: 1 perna = Simples; 2+ = Multipla (sem escolha do cliente). */
export function tipoAutomatico(pernas: readonly Perna[]): TipoBilhete {
  return pernas.length <= 1 ? "Simples" : "Multipla";
}

/** Produto ingenuo das odds de um bloco (so para mostrar riscado ao lado da odd combinada). */
export function produtoIngenuo(selecoes: readonly SelecaoBilhete[]): number {
  return selecoes.reduce((p, s) => p * s.odd, 1);
}

/**
 * Odd total = produto das pernas: a simples com a sua odd, o bloco com a odd COMBINADA da casa (oddsBlocos,
 * por jogo). Null se algum bloco ainda nao tem cotacao (ou foi recusado): sem odd total, sem aposta.
 */
export function oddTotalDasPernas(pernas: readonly Perna[], oddsBlocos: ReadonlyMap<string, number | null | undefined>): number | null {
  let total = 1;
  for (const p of pernas) {
    if (p.tipo === "simples") total *= p.selecao.odd;
    else {
      const odd = oddsBlocos.get(p.jogo);
      if (odd == null) return null;
      total *= odd;
    }
  }
  return total;
}

/** Preco vigente de uma selecao no book (null = sem preco/indisponivel). */
export type PrecoVigente = { odd: number | null; versao: number | null };

/** Odd que mudou ao atualizar o bilhete com os precos vigentes. */
export type OddAlterada = { selecao: string; rotulo: string; de: number; para: number | null };

export type BilheteState = {
  selecoes: SelecaoBilhete[];
  /** "Criar aposta" ligado por jogo: clique numa odd desse jogo entra no bloco same-game dele. */
  criarAposta: Record<string, boolean>;
  /** Liga/desliga o Criar aposta de um jogo. Ligar traz as selecoes simples ja existentes do jogo para o bloco. */
  definirCriarAposta: (jogo: string, ligado: boolean) => void;
  /** Adiciona; se ja ha uma selecao do mesmo mercado, ela e trocada pela nova. */
  adicionar: (selecao: SelecaoBilhete) => void;
  /**
   * Bloco same-game pronto (Odd Turbinada ou aposta sugerida): o bilhete passa a ser EXATAMENTE essas pernas, com o
   * Criar aposta ligado no jogo (substitui o que havia).
   */
  adicionarTurbinada: (pernas: SelecaoBilhete[]) => void;
  remover: (selecao: string) => void;
  /** Adiciona se nao esta no bilhete; remove se esta. */
  alternarSelecao: (selecao: SelecaoBilhete) => void;
  /**
   * Troca as odds das selecoes pelos precos vigentes (depois de um "odd mudou"). Selecao que
   * ficou sem preco sai do bilhete. Devolve o que mudou, para a tela avisar o cliente.
   */
  atualizarOdds: (precos: ReadonlyMap<string, PrecoVigente>) => OddAlterada[];
  /**
   * Preco novo de uma selecao (tempo real): se ela esta no bilhete e tem odd, a odd e a versao passam
   * a ser as vigentes (a tela realca a mudanca). Sem odd (suspensa/removida), nada muda aqui: o aceite
   * recusa e a tela mostra o motivo.
   */
  aplicarPreco: (selecao: string, odd: number | null, versao: number | null) => void;
  /**
   * Idempotencia do envio: a tentativa atual (assinatura do conteudo enviado + o requestId dela). O mesmo envio
   * disparado de novo (duplo clique, retry de rede) reusa o id e o backend devolve o MESMO bilhete; conteudo novo
   * (selecoes, odds, valor) = id novo. `limpar` (bilhete aceito) descarta a tentativa.
   */
  tentativa: { assinatura: string; requestId: string } | null;
  /** O requestId do envio com esta assinatura: o da tentativa atual se o conteudo e o mesmo; senao um novo. */
  requestIdPara: (assinatura: string, gerar?: () => string) => string;
  limpar: () => void;
};

/**
 * Assinatura de um envio: tudo que vai no corpo da aposta, menos o proprio requestId. Mesma assinatura = mesma
 * aposta (mesmo requestId); qualquer mudanca de conteudo = aposta nova.
 */
export function assinaturaEnvio(corpo: object): string {
  const semId = Object.fromEntries(Object.entries(corpo).filter(([k]) => k !== "requestId"));
  return JSON.stringify(semId);
}

/** Jogo em mais de uma perna (regra da casa: UMA perna por jogo; o bloco same-game conta como uma). */
export type JogoRepetido = { jogo: string; descricaoJogo: string; quantidade: number };

/**
 * Jogos com 2+ PERNAS no bilhete (selecoes simples do mesmo jogo, ou simples + bloco). Selecoes do mesmo jogo
 * sao correlacionadas: combina-las e o bloco same-game ("Criar aposta" ligado no jogo), que conta como uma perna.
 */
export function jogosRepetidos(selecoes: readonly SelecaoBilhete[]): JogoRepetido[] {
  const porJogo = new Map<string, JogoRepetido>();
  for (const p of pernasDoBilhete(selecoes)) {
    const atual = porJogo.get(p.jogo);
    porJogo.set(p.jogo, { jogo: p.jogo, descricaoJogo: p.descricaoJogo, quantidade: (atual?.quantidade ?? 0) + 1 });
  }
  return [...porJogo.values()].filter((j) => j.quantidade > 1);
}

/** Mensagem do bilhete para a regra "uma perna por jogo". */
export function mensagemJogoRepetido(r: JogoRepetido): string {
  return `Uma perna por jogo: ${r.descricaoJogo} aparece ${r.quantidade} vezes no bilhete. Remova uma ou ligue o Criar aposta nesse jogo para combinar as seleções.`;
}

// Sem "tipo" no estado: Simples/Multipla deriva das pernas (tipoAutomatico).
const estadoInicial = {
  selecoes: [] as SelecaoBilhete[],
  criarAposta: {} as Record<string, boolean>,
  tentativa: null as BilheteState["tentativa"],
};

// So o estado do bilhete; valor apostado e envio ficam na tela, e as regras de aceitacao no backend.
export const useBilhete = create<BilheteState>()((set, get) => ({
  ...estadoInicial,

  adicionar: (nova) =>
    set((s) => ({
      selecoes: [...s.selecoes.filter((x) => x.mercado !== nova.mercado).map(semTurbinada), semTurbinada(nova)],
    })),

  // Pernas simples (uma por jogo, sem bloco same-game): o Criar aposta e desligado.
  // Bloco same-game do jogo da oferta, com o Criar aposta ligado nele (clique novo no jogo entra no bloco e desfaz a oferta).
  adicionarTurbinada: (pernas) =>
    set({
      criarAposta: pernas[0] ? { [pernas[0].jogo]: true } : {},
      selecoes: pernas.map((p) => ({ ...p, sameGame: true })),
    }),

  remover: (selecao) => set((s) => ({ selecoes: s.selecoes.filter((x) => x.selecao !== selecao).map(semTurbinada) })),

  // Criar aposta ligado no jogo: a selecao entra no bloco same-game dele (uma por mercado); senao, perna simples.
  alternarSelecao: (selecao) =>
    get().selecoes.some((x) => x.selecao === selecao.selecao)
      ? get().remover(selecao.selecao)
      : get().adicionar({ ...selecao, sameGame: get().criarAposta[selecao.jogo] === true }),

  definirCriarAposta: (jogo, ligado) =>
    set((s) => ({
      criarAposta: { ...s.criarAposta, [jogo]: ligado },
      selecoes: ligado ? s.selecoes.map((x) => semTurbinada(x.jogo === jogo ? { ...x, sameGame: true } : x)) : s.selecoes,
    })),

  atualizarOdds: (precos) => {
    const alteradas: OddAlterada[] = [];
    const selecoes: SelecaoBilhete[] = [];

    // Depois de um "odd mudou" a oferta (se havia) ja nao vale: o bloco volta a ser cotado pela casa.
    for (const s of get().selecoes) {
      const vigente = precos.get(s.selecao);
      if (!vigente || vigente.odd === null) {
        alteradas.push({ selecao: s.selecao, rotulo: s.rotulo, de: s.odd, para: null });
        continue;
      }
      if (vigente.odd !== s.odd) {
        alteradas.push({ selecao: s.selecao, rotulo: s.rotulo, de: s.odd, para: vigente.odd });
      }
      selecoes.push({ ...semTurbinada(s), odd: vigente.odd, versao: vigente.versao ?? s.versao });
    }

    set({ selecoes });
    return alteradas;
  },

  aplicarPreco: (selecao, odd, versao) => {
    if (odd === null) return;
    const atual = get().selecoes.find((s) => s.selecao === selecao);
    if (!atual || (atual.odd === odd && atual.versao === (versao ?? atual.versao))) return;
    // Preco mudou: a oferta (se havia) caiu, porque a casa recusaria; o bloco volta a ser cotado pela casa.
    set((st) => ({
      selecoes: st.selecoes.map((s) => (s.selecao === selecao ? { ...semTurbinada(s), odd, versao: versao ?? s.versao } : semTurbinada(s))),
    }));
  },

  requestIdPara: (assinatura, gerar = () => crypto.randomUUID()) => {
    const atual = get().tentativa;
    if (atual?.assinatura === assinatura) return atual.requestId;
    const requestId = gerar();
    set({ tentativa: { assinatura, requestId } });
    return requestId;
  },

  limpar: () => set({ ...estadoInicial }),
}));
