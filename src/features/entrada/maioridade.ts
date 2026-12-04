// Confirmacao de maioridade do portao de entrada, guardada no navegador para nao perguntar a cada
// visita. localStorage pode faltar ou lancar (modo privado, cota, bloqueio de cookies): na falha,
// trata como "nao confirmado" e o portao volta a aparecer, sem quebrar a pagina.

/** Chave no localStorage. O script inline do layout le a mesma chave antes da pintura. */
export const CHAVE_MAIORIDADE = "dc:maioridade-confirmada";
const VALOR = "1";

/** Atributo no <html> que esconde o portao (CSS em globals.css). */
export const ATRIBUTO_MAIORIDADE = "data-maior";

type Armazenamento = Pick<Storage, "getItem" | "setItem">;

function padrao(): Armazenamento | null {
  try {
    return typeof window === "undefined" ? null : window.localStorage;
  } catch {
    return null;
  }
}

export function maioridadeConfirmada(armazenamento: Armazenamento | null = padrao()): boolean {
  try {
    return armazenamento?.getItem(CHAVE_MAIORIDADE) === VALOR;
  } catch {
    return false;
  }
}

/** Grava a confirmacao. Devolve false se nao deu para guardar (o acesso vale so nesta visita). */
export function guardarMaioridade(armazenamento: Armazenamento | null = padrao()): boolean {
  try {
    if (!armazenamento) return false;
    armazenamento.setItem(CHAVE_MAIORIDADE, VALOR);
    return true;
  } catch {
    return false;
  }
}

/**
 * Script inline do <head>: marca o <html> antes da primeira pintura, para quem ja confirmou nao ver
 * o portao piscar. Mesma chave e valor das funcoes acima.
 */
export const SCRIPT_MAIORIDADE = `try{if(localStorage.getItem(${JSON.stringify(CHAVE_MAIORIDADE)})===${JSON.stringify(VALOR)})document.documentElement.setAttribute(${JSON.stringify(ATRIBUTO_MAIORIDADE)},"")}catch(e){}`;
