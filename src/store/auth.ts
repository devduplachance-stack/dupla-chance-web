import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";
import { decodificarJwt, expirado, type UsuarioDoToken } from "@/lib/auth/jwt";

export type AuthState = {
  token: string | null;
  /** Lido das claims do token (so para a UI; o backend e quem valida o token). */
  usuario: UsuarioDoToken | null;
  /** true depois de ler o localStorage. Antes disso, nao da para saber se ha sessao. */
  hidratado: boolean;
  /** Guarda o token e o usuario lido dele. Token malformado ou ja expirado: lanca erro. */
  entrar: (token: string) => void;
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

      entrar: (token) => {
        const usuario = decodificarJwt(token);
        if (!usuario) throw new Error("Token inválido.");
        if (expirado(usuario)) throw new Error("Token expirado.");
        set({ token, usuario });
      },

      sair: () => set({ token: null, usuario: null }),
    }),
    {
      name: CHAVE_AUTH,
      storage: createJSONStorage(() => localStorage),
      partialize: (s) => ({ token: s.token }),
      // Reidratado no cliente depois de montar (Providers), para o HTML do servidor e o
      // primeiro render do navegador baterem.
      skipHydration: true,
      // Ao reidratar, decodifica o token salvo; malformado ou expirado vira "sem sessao". Outros
      // campos de versoes antigas (ex.: o extinto deveAtivar2fa) sao ignorados e somem na regravacao.
      merge: (salvo, atual) => {
        const { token } = (salvo ?? {}) as { token?: unknown };
        const usuario = typeof token === "string" ? decodificarJwt(token) : null;
        return usuario && !expirado(usuario) && typeof token === "string"
          ? { ...atual, token, usuario }
          : { ...atual, token: null, usuario: null };
      },
      // Marca como hidratado (isto tambem regrava o storage, apagando um token descartado acima).
      onRehydrateStorage: () => () => useAuth.setState({ hidratado: true }),
    },
  ),
);
