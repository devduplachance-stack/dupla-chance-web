"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { ATRIBUTO_TEMA, aplicarTema, guardarTema, type Tema } from "./tema";

// O tema vive no <html> (o script do <head> ja o aplicou antes da pintura): o botao so le e troca.
function assinar(aoMudar: () => void) {
  const observador = new MutationObserver(aoMudar);
  observador.observe(document.documentElement, { attributes: true, attributeFilter: [ATRIBUTO_TEMA] });
  return () => observador.disconnect();
}

function temaAtual(): Tema {
  return document.documentElement.getAttribute(ATRIBUTO_TEMA) === "light" ? "light" : "dark";
}

// No servidor nao se sabe o tema: placeholder do mesmo tamanho, sem mismatch na hidratacao.
const noServidor = () => null;

/** Botao sol/lua do cabecalho: alterna claro/escuro e guarda a escolha. */
export function AlternarTema() {
  const tema = useSyncExternalStore(assinar, temaAtual, noServidor);
  const classe =
    "grid size-10 shrink-0 place-items-center sm:size-9 rounded-[10px] border border-border bg-surface-2 text-text-dim transition-colors hover:border-text-faint hover:text-foreground";

  if (tema === null) return <span aria-hidden className={classe} />;

  const proximo: Tema = tema === "dark" ? "light" : "dark";
  const rotulo = proximo === "light" ? "Usar tema claro" : "Usar tema escuro";

  return (
    <button
      type="button"
      aria-label={rotulo}
      title={rotulo}
      onClick={() => {
        aplicarTema(proximo);
        guardarTema(proximo);
      }}
      className={classe}
    >
      {tema === "dark" ? <Sun aria-hidden size={17} strokeWidth={2} /> : <Moon aria-hidden size={17} strokeWidth={2} />}
    </button>
  );
}
