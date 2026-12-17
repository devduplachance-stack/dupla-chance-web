"use client";

import { useState } from "react";
import { IconeTenis } from "@/components/icones";
import { urlDaApi } from "@/lib/api/url";
import { type Esporte, monograma, semEscudo, slugDaLigaPorLogo } from "./agrupamento";
import { brasaoGerado, fontesEscudoTime } from "./brasao";
import { TAMANHO_ESCUDO, type ContextoEscudo } from "./tamanho-escudo";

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
  className = "size-[34px] rounded-md text-xs text-amber-ink",
  imgClassName = "size-[78%] object-contain",
}: {
  nome: string | null;
  logoUrl: string | null | undefined;
  /** Tamanho, raio e cor do monograma. */
  className?: string;
  /** Como a imagem ocupa a caixa (padrao: 78%, contida). */
  imgClassName?: string;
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
          className={imgClassName}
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

/**
 * Escudo de TIME, instantaneo e sem buraco: o brasao gerado (iniciais + cor deterministica do nome) sai NA HORA, no
 * primeiro render, sem esperar rede. O logo (do feed, depois o pacote local da liga) entra como <img> assincrona por
 * cima e so aparece quando carrega; se falhar, tenta a proxima fonte e, sem nenhuma, fica o brasao. Decorativo.
 */
export function EscudoTime({
  nome,
  logoUrl,
  competicao,
  contexto,
}: {
  nome: string | null;
  logoUrl: string | null | undefined;
  /** sport_key da competicao: escolhe o pacote local de logos (logos-locais.ts). */
  competicao?: string | null;
  /** Onde aparece: define o tamanho (TAMANHO_ESCUDO: lista 24px, evento 44px, cupom 20px). */
  contexto: ContextoEscudo;
}) {
  const fontes = fontesEscudoTime(nome, logoUrl, competicao);
  // Guarda QUAIS urls falharam e QUAL carregou: com fontes novas (outro time/logo), recomeca sem efeito para resetar.
  const [falharam, setFalharam] = useState<readonly string[]>([]);
  const [carregada, setCarregada] = useState<string | null>(null);
  const src = fontes.find((f) => !falharam.includes(f));
  const falhou = (url: string) => setFalharam((f) => (f.includes(url) ? f : [...f, url]));
  const comLogo = src !== undefined && carregada === src;
  const b = brasaoGerado(nome);

  return (
    <span
      aria-hidden
      data-brasao-gerado={comLogo ? undefined : ""}
      style={comLogo ? undefined : { backgroundColor: b.fundo, borderColor: b.borda }}
      className={`relative grid shrink-0 place-items-center overflow-hidden font-heading leading-none font-extrabold text-white italic ${comLogo ? "bg-transparent" : "border"} ${TAMANHO_ESCUDO[contexto].classe}`}
    >
      <span className={comLogo ? "invisible" : undefined}>{b.iniciais}</span>
      {src && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          key={src}
          src={src}
          alt=""
          loading="lazy"
          decoding="async"
          className={`absolute inset-0 size-full object-contain transition-opacity duration-150 ${comLogo ? "opacity-100" : "opacity-0"}`}
          onLoad={() => setCarregada(src)}
          onError={() => falhou(src)}
          // Carregou/falhou antes da hidratacao: o evento ja passou; confere ao montar.
          ref={(img) => {
            if (!img?.complete) return;
            if (img.naturalWidth === 0) falhou(src);
            else if (carregada !== src) setCarregada(src);
          }}
        />
      )}
    </span>
  );
}

/**
 * Ligas cujo badge oficial e desenhado para FUNDO ESCURO (arte branca): as duas UEFA. Identificadas
 * pelo slug do badge na logoUrl; lista do front, sem campo no contrato.
 */
export const LIGAS_FUNDO_ESCURO: ReadonlySet<string> = new Set(["champions-league", "liga-europa"]);

/**
 * Badge de liga padronizado: circulo de diametro fixo e a arte SEMPRE no mesmo quadro (padding fixo +
 * object-contain), para badges de proporcoes diferentes (redondo, alto, largo) ocuparem o mesmo espaco.
 * Circulo BRANCO por padrao; PRETO para as ligas de LIGAS_FUNDO_ESCURO. Os dois com a borda sutil do
 * Escudo (token border), que separa o circulo do card nos dois temas (branco sobre card branco, no claro).
 * Cores fixas de proposito: o fundo e para a arte do badge, nao para o tema (nao inverte no claro).
 * Usado no cabecalho dos grupos e no carrossel "Ligas populares". Sem logo: monograma laranja.
 */
export function EscudoLiga({
  nome,
  logoUrl,
  esporte,
}: {
  nome: string | null;
  logoUrl: string | null | undefined;
  /** Tenis: icone generico do esporte (sem badge de torneio). */
  esporte?: Esporte;
}) {
  if (esporte && semEscudo(esporte)) return <IconeEsporte className="size-11 rounded-full" tamanho={22} />;
  const slug = slugDaLigaPorLogo(logoUrl);
  const escuro = slug !== null && LIGAS_FUNDO_ESCURO.has(slug);
  return (
    <Escudo
      nome={nome}
      logoUrl={logoUrl}
      className={`size-11 rounded-full text-corpo text-primary ${escuro ? "bg-black!" : "bg-white!"}`}
      imgClassName="size-full object-contain p-2"
    />
  );
}

/**
 * Icone generico do tenis no lugar do escudo (jogadores, nao times: sem escudo nem badge de torneio).
 * Cores do tema (surface-3 + borda + primaria): funciona no claro e no escuro. Decorativo.
 */
export function IconeEsporte({ className, tamanho }: { className: string; tamanho: number }) {
  return (
    <span
      aria-hidden
      className={`grid shrink-0 place-items-center overflow-hidden border border-border bg-surface-3 text-primary ${className}`}
    >
      <IconeTenis size={tamanho} strokeWidth={2} />
    </span>
  );
}
