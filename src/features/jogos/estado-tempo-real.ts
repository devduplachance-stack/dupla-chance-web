import { create } from "zustand";

/** Estado do canal SSE de precos. Desconectado: useJogos volta a buscar periodicamente (fallback). */
export const useTempoReal = create<{ conectado: boolean }>(() => ({ conectado: false }));
