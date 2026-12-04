"use client";

import { useSyncExternalStore } from "react";

// Favoritos do visitante (jogos e ligas), so no navegador (localStorage). Nao vao para a API.
// localStorage pode faltar ou lancar (modo privado, cota): na falha, os favoritos valem so enquanto
// a pagina estiver aberta, sem quebrar nada.

export const CHAVE_FAVORITOS = "dc:favoritos";

export type Favoritos = { readonly jogos: readonly string[]; readonly ligas: readonly string[] };
export type TipoFavorito = keyof Favoritos;

export const SEM_FAVORITOS: Favoritos = Object.freeze({ jogos: [], ligas: [] });

type Armazenamento = Pick<Storage, "getItem" | "setItem">;

function textos(v: unknown): string[] {
  return Array.isArray(v) ? [...new Set(v.filter((x): x is string => typeof x === "string"))] : [];
}

/** Le e valida o que esta guardado; qualquer coisa estranha vira lista vazia. */
export function lerFavoritos(armazenamento: Armazenamento | null): Favoritos {
  try {
    const bruto = armazenamento?.getItem(CHAVE_FAVORITOS);
    if (!bruto) return SEM_FAVORITOS;
    const v = JSON.parse(bruto) as Record<string, unknown> | null;
    return { jogos: textos(v?.jogos), ligas: textos(v?.ligas) };
  } catch {
    return SEM_FAVORITOS;
  }
}

/** Grava; devolve false se o navegador nao deixou. */
export function gravarFavoritos(armazenamento: Armazenamento | null, favoritos: Favoritos): boolean {
  try {
    if (!armazenamento) return false;
    armazenamento.setItem(CHAVE_FAVORITOS, JSON.stringify(favoritos));
    return true;
  } catch {
    return false;
  }
}

/** Liga ou desliga um favorito (sem mutar o original). */
export function alternarFavorito(favoritos: Favoritos, tipo: TipoFavorito, id: string): Favoritos {
  const lista = favoritos[tipo];
  return { ...favoritos, [tipo]: lista.includes(id) ? lista.filter((x) => x !== id) : [...lista, id] };
}

// --- estado compartilhado na pagina (estrelas, contagem na navegacao) ---

function armazenamento(): Armazenamento | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

let atual: Favoritos | null = null;
const ouvintes = new Set<() => void>();

function avisar() {
  for (const o of ouvintes) o();
}

function snapshot(): Favoritos {
  atual ??= lerFavoritos(armazenamento());
  return atual;
}

function assinar(ouvinte: () => void) {
  ouvintes.add(ouvinte);
  // Outra aba mudou os favoritos: rele.
  const aoMudarStorage = (e: StorageEvent) => {
    if (e.key !== null && e.key !== CHAVE_FAVORITOS) return;
    atual = lerFavoritos(armazenamento());
    avisar();
  };
  window.addEventListener("storage", aoMudarStorage);
  return () => {
    ouvintes.delete(ouvinte);
    window.removeEventListener("storage", aoMudarStorage);
  };
}

function alternar(tipo: TipoFavorito, id: string) {
  atual = alternarFavorito(snapshot(), tipo, id);
  gravarFavoritos(armazenamento(), atual);
  avisar();
}

const nadaAssinar = () => () => {};

/**
 * Favoritos da pagina. No servidor (e na hidratacao) comeca vazio; depois le o localStorage.
 * `carregado`: false ate ler o navegador (para a tela nao mostrar "nenhum favorito" antes da hora).
 */
export function useFavoritos() {
  const favoritos = useSyncExternalStore(assinar, snapshot, () => SEM_FAVORITOS);
  const carregado = useSyncExternalStore(nadaAssinar, () => true, () => false);
  return {
    favoritos,
    carregado,
    total: favoritos.jogos.length + favoritos.ligas.length,
    ehJogo: (id: string) => favoritos.jogos.includes(id),
    ehLiga: (chave: string) => favoritos.ligas.includes(chave),
    alternarJogo: (id: string) => alternar("jogos", id),
    alternarLiga: (chave: string) => alternar("ligas", chave),
  };
}
