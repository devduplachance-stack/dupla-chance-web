import { create } from "zustand";

export type TipoBilhete = "Simples" | "Multipla";

/** Uma selecao no bilhete, com o que a tela precisa mostrar e o que a aposta vai enviar. */
export type SelecaoBilhete = {
  jogo: string;
  mercado: string;
  selecao: string;
  odd: number;
  /** Para exibir: "Flamengo x Corinthians". */
  descricaoJogo: string;
  /** Para exibir: "Resultado final". */
  nomeMercado: string;
  /** Para exibir: "Flamengo". */
  rotulo: string;
};

type BilheteState = {
  selecoes: SelecaoBilhete[];
  tipo: TipoBilhete;
  /** Adiciona; se ja ha uma selecao do mesmo mercado, ela e trocada pela nova. */
  adicionar: (selecao: SelecaoBilhete) => void;
  remover: (selecao: string) => void;
  /** Adiciona se nao esta no bilhete; remove se esta. */
  alternarSelecao: (selecao: SelecaoBilhete) => void;
  alternarTipo: () => void;
  definirTipo: (tipo: TipoBilhete) => void;
  limpar: () => void;
};

// Esqueleto: sem envio, sem valor apostado e sem as regras de aceitacao (essas vivem no backend).
export const useBilhete = create<BilheteState>()((set, get) => ({
  selecoes: [],
  tipo: "Simples",

  adicionar: (nova) =>
    set((s) => ({
      selecoes: [...s.selecoes.filter((x) => x.mercado !== nova.mercado), nova],
    })),

  remover: (selecao) =>
    set((s) => ({ selecoes: s.selecoes.filter((x) => x.selecao !== selecao) })),

  alternarSelecao: (selecao) =>
    get().selecoes.some((x) => x.selecao === selecao.selecao)
      ? get().remover(selecao.selecao)
      : get().adicionar(selecao),

  alternarTipo: () => set((s) => ({ tipo: s.tipo === "Simples" ? "Multipla" : "Simples" })),

  definirTipo: (tipo) => set({ tipo }),

  limpar: () => set({ selecoes: [], tipo: "Simples" }),
}));
