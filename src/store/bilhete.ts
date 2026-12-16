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
};

/** Preco vigente de uma selecao no book (null = sem preco/indisponivel). */
export type PrecoVigente = { odd: number | null; versao: number | null };

/** Odd que mudou ao atualizar o bilhete com os precos vigentes. */
export type OddAlterada = { selecao: string; rotulo: string; de: number; para: number | null };

export type BilheteState = {
  selecoes: SelecaoBilhete[];
  tipo: TipoBilhete;
  /** Adiciona; se ja ha uma selecao do mesmo mercado, ela e trocada pela nova. */
  adicionar: (selecao: SelecaoBilhete) => void;
  remover: (selecao: string) => void;
  /** Adiciona se nao esta no bilhete; remove se esta. */
  alternarSelecao: (selecao: SelecaoBilhete) => void;
  alternarTipo: () => void;
  definirTipo: (tipo: TipoBilhete) => void;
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
  limpar: () => void;
};

/** Jogo repetido numa multipla padrao (regra da casa: UMA selecao por jogo). */
export type JogoRepetido = { jogo: string; descricaoJogo: string; quantidade: number };

/**
 * Jogos com 2+ selecoes no bilhete. Na Multipla padrao isso e bloqueado (selecoes do mesmo jogo sao
 * correlacionadas; combina-las e o "Criar Aposta"). Na Simples nao se aplica (ela aceita uma selecao so).
 */
export function jogosRepetidos(selecoes: readonly SelecaoBilhete[]): JogoRepetido[] {
  const porJogo = new Map<string, JogoRepetido>();
  for (const s of selecoes) {
    const atual = porJogo.get(s.jogo);
    porJogo.set(s.jogo, { jogo: s.jogo, descricaoJogo: s.descricaoJogo, quantidade: (atual?.quantidade ?? 0) + 1 });
  }
  return [...porJogo.values()].filter((j) => j.quantidade > 1);
}

/** Mensagem do bilhete para a regra "uma selecao por jogo" (mesmo texto do motivo da casa). */
export function mensagemJogoRepetido(r: JogoRepetido): string {
  return `Múltipla aceita uma seleção por jogo: ${r.descricaoJogo} tem ${r.quantidade} seleções no bilhete. Remova uma ou aposte em simples (combinar seleções do mesmo jogo será o Criar Aposta).`;
}

const estadoInicial = { selecoes: [] as SelecaoBilhete[], tipo: "Simples" as TipoBilhete };

// So o estado do bilhete; valor apostado e envio ficam na tela, e as regras de aceitacao no backend.
export const useBilhete = create<BilheteState>()((set, get) => ({
  ...estadoInicial,

  adicionar: (nova) =>
    set((s) => ({
      selecoes: [...s.selecoes.filter((x) => x.mercado !== nova.mercado), nova],
    })),

  remover: (selecao) => set((s) => ({ selecoes: s.selecoes.filter((x) => x.selecao !== selecao) })),

  alternarSelecao: (selecao) =>
    get().selecoes.some((x) => x.selecao === selecao.selecao) ? get().remover(selecao.selecao) : get().adicionar(selecao),

  alternarTipo: () => set((s) => ({ tipo: s.tipo === "Simples" ? "Multipla" : "Simples" })),

  definirTipo: (tipo) => set({ tipo }),

  atualizarOdds: (precos) => {
    const alteradas: OddAlterada[] = [];
    const selecoes: SelecaoBilhete[] = [];

    for (const s of get().selecoes) {
      const vigente = precos.get(s.selecao);
      if (!vigente || vigente.odd === null) {
        alteradas.push({ selecao: s.selecao, rotulo: s.rotulo, de: s.odd, para: null });
        continue;
      }
      if (vigente.odd !== s.odd) {
        alteradas.push({ selecao: s.selecao, rotulo: s.rotulo, de: s.odd, para: vigente.odd });
      }
      selecoes.push({ ...s, odd: vigente.odd, versao: vigente.versao ?? s.versao });
    }

    set({ selecoes });
    return alteradas;
  },

  aplicarPreco: (selecao, odd, versao) => {
    if (odd === null) return;
    const atual = get().selecoes.find((s) => s.selecao === selecao);
    if (!atual || (atual.odd === odd && atual.versao === (versao ?? atual.versao))) return;
    set((st) => ({
      selecoes: st.selecoes.map((s) => (s.selecao === selecao ? { ...s, odd, versao: versao ?? s.versao } : s)),
    }));
  },

  limpar: () => set({ ...estadoInicial }),
}));
