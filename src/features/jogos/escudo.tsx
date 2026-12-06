"use client";

import { useState } from "react";
import { urlDaApi } from "@/lib/api/url";
import { monograma } from "./agrupamento";

/**
 * Escudo de liga ou time (.crest / .lg do redesign): a imagem servida pela API (/api/escudos/{slug},
 * resolvida contra NEXT_PUBLIC_API_URL) e, sem logo OU se a imagem falhar (404 da API, rede), o
 * monograma com as iniciais. Decorativo: o nome aparece ao lado.
 *
 * O estado guarda QUAL url falhou, nao um booleano: quando o logoUrl muda, a nova url e tentada de
 * novo sem precisar de efeito para resetar.
 */
export function Escudo({
  nome,
  logoUrl,
  className = "size-[34px] rounded-[9px] text-xs text-amber",
}: {
  nome: string | null;
  logoUrl: string | null | undefined;
  /** Tamanho, raio e cor do monograma. */
  className?: string;
}) {
  const src = urlDaApi(logoUrl);
  const [urlQueFalhou, setUrlQueFalhou] = useState<string | null>(null);
  const base = `grid shrink-0 place-items-center overflow-hidden border border-border bg-surface-3 ${className}`;

  if (src && urlQueFalhou !== src) {
    return (
      <span aria-hidden className={base}>
        {/* Imagem da propria API (com Cache-Control/ETag): img simples, sem o otimizador do Next. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={src}
          alt=""
          className="size-[78%] object-contain"
          onError={() => setUrlQueFalhou(src)}
          // Se a imagem falhou antes da hidratacao, o onError ja passou: confere ao montar.
          ref={(img) => {
            if (img?.complete && img.naturalWidth === 0) setUrlQueFalhou(src);
          }}
        />
      </span>
    );
  }
  return (
    <span aria-hidden className={`${base} font-heading font-extrabold italic`}>
      {monograma(nome)}
    </span>
  );
}
