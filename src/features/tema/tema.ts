// Tema claro/escuro. O escuro e o padrao; a escolha do usuario fica no localStorage. Sem escolha salva,
// segue o prefers-color-scheme do sistema (so "light" troca; o resto fica escuro). localStorage pode
// faltar ou lancar (modo privado, bloqueio): na falha, segue como se nao houvesse escolha.

export type Tema = "dark" | "light";

/** Chave no localStorage. O script inline do layout le a mesma chave antes da pintura. */
export const CHAVE_TEMA = "dc:tema";

/** Atributo no <html> que liga os tokens claros (globals.css: :root[data-theme="light"]). */
export const ATRIBUTO_TEMA = "data-theme";

type Armazenamento = Pick<Storage, "getItem" | "setItem">;

function padrao(): Armazenamento | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

function valido(t: unknown): t is Tema {
  return t === "dark" || t === "light";
}

/** Escolha salva, ou null se nao ha (ou nao deu para ler). */
export function temaSalvo(armazenamento: Armazenamento | null = padrao()): Tema | null {
  try {
    const t = armazenamento?.getItem(CHAVE_TEMA);
    return valido(t) ? t : null;
  } catch {
    return null;
  }
}

/** Tema efetivo: a escolha salva; sem ela, claro so se o sistema preferir claro; senao escuro. */
export function resolverTema(salvo: Tema | null, sistemaPrefereClaro: boolean): Tema {
  return salvo ?? (sistemaPrefereClaro ? "light" : "dark");
}

/** Grava a escolha. Devolve false se nao deu para guardar (vale so nesta visita). */
export function guardarTema(tema: Tema, armazenamento: Armazenamento | null = padrao()): boolean {
  try {
    if (!armazenamento) return false;
    armazenamento.setItem(CHAVE_TEMA, tema);
    return true;
  } catch {
    return false;
  }
}

/**
 * Aplica no <html>: data-theme (tokens), a classe .dark (variante dark: do Tailwind/shadcn) e o
 * color-scheme (barras de rolagem, campos nativos).
 */
export function aplicarTema(tema: Tema, html: HTMLElement = document.documentElement) {
  html.setAttribute(ATRIBUTO_TEMA, tema);
  html.classList.toggle("dark", tema === "dark");
  html.style.colorScheme = tema;
}

/**
 * Script inline do <head>: mesma regra de resolverTema + aplicarTema, antes da primeira pintura (sem
 * flash do tema errado). Sem dependencias: roda antes do bundle.
 */
export const SCRIPT_TEMA = `(function(){var t=null;try{t=localStorage.getItem(${JSON.stringify(CHAVE_TEMA)})}catch(e){}if(t!=="dark"&&t!=="light"){t=window.matchMedia&&window.matchMedia("(prefers-color-scheme: light)").matches?"light":"dark"}var h=document.documentElement;h.setAttribute(${JSON.stringify(ATRIBUTO_TEMA)},t);h.classList.toggle("dark",t==="dark");h.style.colorScheme=t})()`;
