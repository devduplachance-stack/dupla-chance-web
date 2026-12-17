import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export const CHAVE_MERCADOS_ABERTOS = "dupla-chance:mercados-abertos";

export type MercadosAbertosState = {
  /** Tipo do bloco ("placar_exato", "escanteios_total_") -> aberto. Sem entrada = o padrao da pagina. */
  preferencias: Record<string, boolean>;
  /** Clique no cabecalho: grava o oposto do que esta na tela. */
  alternar: (tipo: string, abertoAgora: boolean) => void;
};

/**
 * Mercados que o usuario abriu/fechou na pagina do jogo, lembrados no navegador (localStorage), por tipo de mercado e
 * nao por jogo: a lista fica limitada e a escolha vale para os outros jogos. Reidratado no cliente (Providers).
 */
export const useMercadosAbertos = create<MercadosAbertosState>()(
  persist(
    (set) => ({
      preferencias: {},
      alternar: (tipo, abertoAgora) => set((s) => ({ preferencias: { ...s.preferencias, [tipo]: !abertoAgora } })),
    }),
    {
      name: CHAVE_MERCADOS_ABERTOS,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ preferencias: s.preferencias }),
      skipHydration: true,
    },
  ),
);
