import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { decodificarJwt, expirado, type UsuarioDoToken } from "@/lib/auth/jwt";

export type AuthState = {
  token: string | null;
  /** Lido das claims do token (so para a UI; o backend e quem valida o token). */
  usuario: UsuarioDoToken | null;
  /** true depois de ler o localStorage. Antes disso, nao da para saber se ha sessao. */
  hidratado: boolean;
  /**
   * Admin sem 2FA (o login respondeu deveAtivar2fa): as telas internas levam para /seguranca ate o
   * 2FA ficar ativo. Persistido com o token, para valer tambem depois de recarregar a pagina.
   */
  deveAtivar2fa: boolean;
  /** Guarda o token e o usuario lido dele. Token malformado ou ja expirado: lanca erro. */
  entrar: (token: string, opcoes?: { deveAtivar2fa?: boolean }) => void;
  /** O 2FA ficou ativo: libera o resto do sistema. */
  concluirAtivacao2fa: () => void;
  sair: () => void;
};

export const CHAVE_AUTH = "dupla-chance:auth";

/** Sessao do usuario logado. So o token vai para o localStorage; o usuario e sempre derivado dele. */
export const useAuth = create<AuthState>()(
  persist(
    (set) => ({
      token: null,
      usuario: null,
      hidratado: false,
      deveAtivar2fa: false,

      entrar: (token, opcoes) => {
        const usuario = decodificarJwt(token);
        if (!usuario) throw new Error("Token inválido.");
        if (expirado(usuario)) throw new Error("Token expirado.");
        set({ token, usuario, deveAtivar2fa: opcoes?.deveAtivar2fa ?? false });
      },

      concluirAtivacao2fa: () => set({ deveAtivar2fa: false }),

      sair: () => set({ token: null, usuario: null, deveAtivar2fa: false }),
    }),
    {
      name: CHAVE_AUTH,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ token: s.token, deveAtivar2fa: s.deveAtivar2fa }),
      // Reidratado no cliente depois de montar (Providers), para o HTML do servidor e o
      // primeiro render do navegador baterem.
      skipHydration: true,
      // Ao reidratar, decodifica o token salvo; malformado ou expirado vira "sem sessao".
      merge: (salvo, atual) => {
        const { token, deveAtivar2fa } = (salvo ?? {}) as { token?: unknown; deveAtivar2fa?: unknown };
        const usuario = typeof token === "string" ? decodificarJwt(token) : null;
        return usuario && !expirado(usuario) && typeof token === "string"
          ? { ...atual, token, usuario, deveAtivar2fa: deveAtivar2fa === true }
          : { ...atual, token: null, usuario: null, deveAtivar2fa: false };
      },
      // Marca como hidratado (isto tambem regrava o storage, apagando um token descartado acima).
      onRehydrateStorage: () => () => useAuth.setState({ hidratado: true }),
    },
  ),
);
