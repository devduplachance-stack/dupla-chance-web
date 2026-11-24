import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/**
 * Identidade de DEV, sem autenticacao: dois clientes de teste com ids fixos (a API usa Guid).
 * Quando houver login, isto sai e o cliente vem da sessao.
 */
export const CLIENTES_DE_TESTE = [
  { id: "aaaaaaaa-0000-4000-8000-00000000000a", nome: "cliente-a" },
  { id: "bbbbbbbb-0000-4000-8000-00000000000b", nome: "cliente-b" },
] as const;

export type ClienteDeTeste = (typeof CLIENTES_DE_TESTE)[number];

type ClienteState = {
  clienteId: ClienteDeTeste["id"];
  selecionar: (clienteId: ClienteDeTeste["id"]) => void;
};

export const useCliente = create<ClienteState>()(
  persist(
    (set) => ({
      clienteId: CLIENTES_DE_TESTE[0].id,
      selecionar: (clienteId) => set({ clienteId }),
    }),
    {
      name: "dupla-chance:cliente-dev",
      storage: createJSONStorage(() => localStorage),
      // Reidratado no cliente depois de montar (Providers), para o HTML do servidor e o
      // primeiro render do navegador baterem.
      skipHydration: true,
    },
  ),
);

export function nomeDoCliente(id: string): string {
  return CLIENTES_DE_TESTE.find((c) => c.id === id)?.nome ?? id;
}
