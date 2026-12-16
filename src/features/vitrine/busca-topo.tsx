"use client";

import { useEffect, useId, useRef, useState, type KeyboardEvent } from "react";
import { useRouter } from "next/navigation";
import { CalendarDays, Search, Trophy, X } from "lucide-react";
import { formatoData } from "@/features/jogos/lista-jogos";
import { MINIMO_BUSCA, useBusca, type ResultadoBusca } from "./api";
import { ESPERA_BUSCA_MS, hrefResultado, moverAtivo } from "./busca";

/**
 * Busca do topo (lupa): jogo, time ou liga, servida pelo catalogo da vitrine no backend (o mesmo retrato do feed).
 * Abre um painel com o campo; digita (espera ESPERA_BUSCA_MS), setas escolhem, Enter abre. Jogo -> pagina do jogo;
 * liga -> pagina da liga. Atalho "/" abre; Esc fecha.
 */
export function BuscaTopo() {
  const [aberta, setAberta] = useState(false);
  const [termo, setTermo] = useState("");
  const [buscado, setBuscado] = useState("");
  const [ativo, setAtivo] = useState(-1);
  const router = useRouter();
  const caixa = useRef<HTMLDivElement>(null);
  const campo = useRef<HTMLInputElement>(null);
  const idLista = useId();
  const busca = useBusca(buscado);
  const resultados = buscado.trim().length >= MINIMO_BUSCA ? (busca.data ?? []) : [];

  // Debounce: so busca depois que a digitacao para.
  useEffect(() => {
    const t = setTimeout(() => {
      setBuscado(termo);
      setAtivo(-1);
    }, ESPERA_BUSCA_MS);
    return () => clearTimeout(t);
  }, [termo]);

  // Atalho "/" (fora de campos de texto) abre; clique fora fecha.
  useEffect(() => {
    function tecla(e: globalThis.KeyboardEvent) {
      const alvo = e.target as HTMLElement | null;
      const digitando = alvo?.closest("input, textarea, select, [contenteditable=true]");
      if (e.key === "/" && !digitando && !e.metaKey && !e.ctrlKey) {
        e.preventDefault();
        setAberta(true);
      }
    }
    function clique(e: MouseEvent) {
      if (caixa.current && !caixa.current.contains(e.target as Node)) setAberta(false);
    }
    document.addEventListener("keydown", tecla);
    document.addEventListener("mousedown", clique);
    return () => {
      document.removeEventListener("keydown", tecla);
      document.removeEventListener("mousedown", clique);
    };
  }, []);

  useEffect(() => {
    if (aberta) campo.current?.focus();
  }, [aberta]);

  function abrir(r: ResultadoBusca) {
    setAberta(false);
    setTermo("");
    setBuscado("");
    router.push(hrefResultado(r));
  }

  function teclas(e: KeyboardEvent<HTMLInputElement>) {
    if (e.key === "Escape") {
      setAberta(false);
      return;
    }
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      setAtivo((a) => moverAtivo(a, resultados.length, e.key === "ArrowDown" ? 1 : -1));
      return;
    }
    if (e.key === "Enter") {
      const r = resultados[ativo >= 0 ? ativo : 0];
      if (r) {
        e.preventDefault();
        abrir(r);
      }
    }
  }

  const curto = termo.trim().length < MINIMO_BUSCA;

  return (
    <div ref={caixa} className="relative shrink-0">
      <button
        type="button"
        onClick={() => setAberta((a) => !a)}
        aria-expanded={aberta}
        aria-label="Buscar jogo, time ou liga"
        title="Buscar (/)"
        className="grid size-10 place-items-center rounded-[10px] border border-border bg-surface-2 text-text-dim transition-colors hover:border-text-faint hover:text-foreground sm:size-9"
      >
        <Search aria-hidden size={17} strokeWidth={2} />
      </button>

      {aberta && (
        <div className="fixed inset-x-2 top-[62px] z-50 rounded-2xl border border-border bg-card p-2 shadow-(--sombra-painel) sm:absolute sm:inset-x-auto sm:top-[calc(100%+10px)] sm:right-0 sm:w-[420px]">
          <div className="flex items-center gap-2 rounded-[10px] border border-border bg-surface-2 px-3 focus-within:border-primary">
            <Search aria-hidden size={16} strokeWidth={2} className="shrink-0 text-text-faint" />
            <input
              ref={campo}
              type="search"
              role="combobox"
              aria-expanded={resultados.length > 0}
              aria-controls={idLista}
              aria-activedescendant={ativo >= 0 ? `${idLista}-${ativo}` : undefined}
              aria-autocomplete="list"
              aria-label="Buscar jogo, time ou liga"
              placeholder="Buscar jogo, time ou liga"
              value={termo}
              onChange={(e) => setTermo(e.target.value)}
              onKeyDown={teclas}
              className="min-h-10 w-full min-w-0 bg-transparent text-[14px] outline-none placeholder:text-text-faint [&::-webkit-search-cancel-button]:hidden"
            />
            {termo && (
              <button type="button" aria-label="Limpar" onClick={() => setTermo("")} className="shrink-0 text-text-faint hover:text-foreground">
                <X aria-hidden size={16} />
              </button>
            )}
          </div>

          <ul id={idLista} role="listbox" aria-label="Resultados da busca" className="mt-1 max-h-[60vh] overflow-y-auto">
            {resultados.map((r, i) => (
              <li
                key={`${r.tipo}:${r.id}`}
                id={`${idLista}-${i}`}
                role="option"
                aria-selected={i === ativo}
                onMouseEnter={() => setAtivo(i)}
                onMouseDown={(e) => e.preventDefault()}
                onClick={() => abrir(r)}
                className="flex cursor-pointer items-center gap-3 rounded-[9px] px-2.5 py-2 aria-selected:bg-surface-2"
              >
                <span aria-hidden className="grid size-8 shrink-0 place-items-center rounded-[8px] bg-surface-3 text-primary">
                  {r.tipo === "liga" ? <Trophy size={15} strokeWidth={2} /> : <CalendarDays size={15} strokeWidth={2} />}
                </span>
                <span className="min-w-0">
                  <span className="block truncate text-[13.5px] font-semibold">{r.titulo}</span>
                  <span className="block truncate text-[11.5px] text-text-faint">
                    {r.tipo === "liga"
                      ? `Liga${r.subtitulo ? ` · ${r.subtitulo}` : ""}`
                      : [r.subtitulo, r.inicio ? formatoData.format(new Date(r.inicio)) : null].filter(Boolean).join(" · ")}
                  </span>
                </span>
              </li>
            ))}
          </ul>

          {!curto && buscado === termo && !busca.isFetching && resultados.length === 0 && (
            <p className="px-2.5 py-4 text-center text-[13px] text-text-faint">Nada encontrado para “{termo.trim()}”.</p>
          )}
          {curto && <p className="px-2.5 py-3 text-[12.5px] text-text-faint">Digite pelo menos {MINIMO_BUSCA} letras.</p>}
        </div>
      )}
    </div>
  );
}
