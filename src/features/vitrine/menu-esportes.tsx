import type { ReactNode } from "react";
import Link from "next/link";
import { Gamepad2, House, Star, Volleyball } from "lucide-react";
import { CHAVE_AO_VIVO } from "./api";
import { useFavoritos } from "@/features/favoritos/favoritos";
import type { Esporte } from "@/features/jogos/agrupamento";
import {
  IconeBasquete,
  IconeFutebol,
  IconeFutebolAmericano,
  IconeTenis,
  TAMANHO_ICONE,
  TRACO_ICONE,
} from "@/components/icones";

// Menu lateral da vitrine (.sidebar do prototipo): cada esporte e uma ROTA (/futebol, /basquete, /futebol-americano,
// /tenis). Futebol sempre; os outros so ficam clicaveis quando o book tem jogos deles (contagem de
// /api/vitrine/esportes), senao "em breve". "Ao vivo" (/ao-vivo) sempre clicavel, com o total de jogos em andamento.
// Volei e E-sports seguem desabilitados, sem contagem.

type Item = { icone: ReactNode; rotulo: string };

const ic = { size: TAMANHO_ICONE, strokeWidth: TRACO_ICONE } as const;

/** Rota da landing de cada esporte (a home "/" e a do futebol). */
export const ROTA_ESPORTE: Record<Esporte, string> = {
  futebol: "/futebol",
  basquete: "/basquete",
  "futebol-americano": "/futebol-americano",
  tenis: "/tenis",
};

/** Esportes que o book pode trazer (o futebol vai a parte: e sempre o primeiro e sempre clicavel). */
const ESPORTES_DO_BOOK: (Item & { esporte: Exclude<Esporte, "futebol"> })[] = [
  { esporte: "basquete", icone: <IconeBasquete {...ic} />, rotulo: "Basquete" },
  { esporte: "futebol-americano", icone: <IconeFutebolAmericano {...ic} />, rotulo: "Futebol americano" },
  { esporte: "tenis", icone: <IconeTenis {...ic} />, rotulo: "Tênis" },
];

const EM_BREVE: Item[] = [
  { icone: <Volleyball {...ic} />, rotulo: "Vôlei" },
  { icone: <Gamepad2 {...ic} />, rotulo: "E-sports" },
];

/** Contagem por esporte; null enquanto carrega (os esportes extras aparecem "em breve"). */
export type ContagemEsportes = Partial<Record<string, number>> | null;

/** Ponto do "Ao vivo": vermelho pulsando com jogo em andamento, cinza sem. */
function PontoAoVivo({ ativo }: { ativo: boolean }) {
  return (
    <span className={`inline-block size-[7px] rounded-full ${ativo ? "animate-pulse bg-bad-fg" : "bg-text-faint"}`} />
  );
}

/** Rota da pagina "Ao vivo". */
export const ROTA_AO_VIVO = "/ao-vivo";

/**
 * Coluna da esquerda no desktop: completa a partir de xl (230px), so icones entre lg e xl (68px),
 * como o prototipo abaixo de 1200px. Abaixo de lg a coluna some (ver FaixaEsportes).
 */
export function MenuEsportes({
  contagens,
  atual,
  aoVivo = false,
}: {
  contagens: ContagemEsportes;
  atual: Esporte | null;
  /** Na pagina "Ao vivo": o item fica marcado. */
  aoVivo?: boolean;
}) {
  const totalAoVivo = contagens?.[CHAVE_AO_VIVO] ?? null;
  return (
    <aside
      aria-label="Menu de esportes"
      className="sticky top-[58px] hidden h-[calc(100vh-58px)] self-start overflow-y-auto border-r border-border px-2 py-3 lg:block"
    >
      <Rotulo>Menu</Rotulo>
      <ItemLateral href="/" icone={<House {...ic} />} rotulo="Início" />
      <ItemLateral
        href={ROTA_AO_VIVO}
        ativo={aoVivo}
        icone={<PontoAoVivo ativo={!!totalAoVivo} />}
        rotulo="Ao vivo"
        contagem={totalAoVivo || null}
      />
      <ItemFavoritos />

      <Rotulo>Esportes</Rotulo>
      <ItemLateral
        href={ROTA_ESPORTE.futebol}
        ativo={atual === "futebol"}
        icone={<IconeFutebol {...ic} />}
        rotulo="Futebol"
        contagem={contagens?.futebol ?? null}
      />
      {ESPORTES_DO_BOOK.map((e) =>
        contagens?.[e.esporte] ? (
          <ItemLateral
            key={e.esporte}
            href={ROTA_ESPORTE[e.esporte]}
            ativo={atual === e.esporte}
            icone={e.icone}
            rotulo={e.rotulo}
            contagem={contagens[e.esporte]}
          />
        ) : (
          <ItemLateral key={e.esporte} icone={e.icone} rotulo={e.rotulo} />
        ),
      )}
      {EM_BREVE.map((e) => (
        <ItemLateral key={e.rotulo} icone={e.icone} rotulo={e.rotulo} />
      ))}
    </aside>
  );
}

function ItemFavoritos() {
  const { total } = useFavoritos();
  return <ItemLateral href="/favoritos" icone={<Star {...ic} />} rotulo="Favoritos" contagem={total || null} />;
}

function Rotulo({ children }: { children: ReactNode }) {
  return (
    <p className="px-0 pt-3 pb-1.5 text-center text-mini font-bold tracking-[0.09em] text-text-faint uppercase xl:px-3 xl:pt-4 xl:text-left">
      {children}
    </p>
  );
}

/** .side-item: com href e navegavel; sem href, desabilitado ("em breve"). */
function ItemLateral({
  href,
  ativo = false,
  icone,
  rotulo,
  contagem,
}: {
  href?: string;
  ativo?: boolean;
  icone: ReactNode;
  rotulo: string;
  contagem?: number | null;
}) {
  const base = [
    "relative flex w-full items-center justify-center gap-3 rounded-md px-0 py-3 text-left text-sm font-medium",
    "xl:justify-start xl:px-3 xl:py-2",
  ].join(" ");
  const conteudo = (
    <>
      <span aria-hidden className="grid w-[19px] shrink-0 place-items-center">
        {icone}
      </span>
      <span className="hidden truncate xl:inline">{rotulo}</span>
      {href && contagem != null && (
        <span className="ml-auto hidden rounded-full bg-surface-2 px-2 py-px text-mini font-semibold text-text-faint xl:inline">
          {contagem}
        </span>
      )}
      {!href && (
        <span className="ml-auto hidden rounded-full border border-line-soft px-2 py-px text-micro font-semibold text-text-faint xl:inline">
          em breve
        </span>
      )}
    </>
  );

  if (!href) {
    return (
      <span aria-disabled="true" title={`${rotulo}: em breve`} className={`${base} cursor-not-allowed text-text-faint`}>
        {conteudo}
      </span>
    );
  }
  return (
    <Link
      href={href}
      title={rotulo}
      aria-current={ativo ? "page" : undefined}
      className={[
        base,
        "text-text-dim transition-colors hover:bg-surface-2 hover:text-foreground",
        // Ativo: fundo surface-2 + filete laranja a esquerda (.side-item.active::before).
        "aria-[current=page]:bg-surface-2 aria-[current=page]:text-foreground",
        "aria-[current=page]:before:absolute aria-[current=page]:before:left-0 aria-[current=page]:before:h-5 aria-[current=page]:before:w-[3px]",
        "aria-[current=page]:before:rounded-r-xs aria-[current=page]:before:bg-primary",
      ].join(" ")}
    >
      {conteudo}
    </Link>
  );
}

/** Abaixo de lg: os esportes numa faixa horizontal no topo do conteudo (o menu lateral recolhe). */
export function FaixaEsportes({
  contagens,
  atual,
  aoVivo = false,
}: {
  contagens: ContagemEsportes;
  atual: Esporte | null;
  aoVivo?: boolean;
}) {
  const totalAoVivo = contagens?.[CHAVE_AO_VIVO] ?? 0;
  const chip = "flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-4 py-2 text-corpo font-semibold";
  const ativo = "border-primary bg-primary text-primary-foreground";
  const normal = "border-border bg-card text-foreground hover:border-text-faint";
  const comJogos = ESPORTES_DO_BOOK.filter((e) => contagens?.[e.esporte]);
  return (
    <nav
      aria-label="Esportes"
      className="-mt-0.5 mb-2 flex gap-2 overflow-x-auto pb-1.5 [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden"
    >
      <Link
        href={ROTA_AO_VIVO}
        aria-current={aoVivo ? "page" : undefined}
        className={`${chip} ${aoVivo ? ativo : normal}`}
      >
        <PontoAoVivo ativo={totalAoVivo > 0} />
        Ao vivo
        {totalAoVivo > 0 && <span className="text-mini opacity-70">{totalAoVivo}</span>}
      </Link>
      <Link
        href={ROTA_ESPORTE.futebol}
        aria-current={atual === "futebol" ? "page" : undefined}
        className={`${chip} ${atual === "futebol" ? ativo : normal}`}
      >
        <IconeFutebol aria-hidden {...ic} />
        Futebol
        {contagens?.futebol != null && <span className="text-mini opacity-70">{contagens.futebol}</span>}
      </Link>
      {comJogos.map((e) => (
        <Link
          key={e.esporte}
          href={ROTA_ESPORTE[e.esporte]}
          aria-current={atual === e.esporte ? "page" : undefined}
          className={`${chip} ${atual === e.esporte ? ativo : normal}`}
        >
          <span aria-hidden>{e.icone}</span>
          {e.rotulo}
          <span className="text-mini opacity-70">{contagens?.[e.esporte]}</span>
        </Link>
      ))}
      {[...ESPORTES_DO_BOOK.filter((e) => !contagens?.[e.esporte]), ...EM_BREVE].map((e) => (
        <span
          key={e.rotulo}
          aria-disabled="true"
          className={`${chip} cursor-not-allowed border-line-soft bg-card text-text-faint`}
        >
          <span aria-hidden className="opacity-60">{e.icone}</span>
          {e.rotulo}
          <span className="text-micro font-semibold">em breve</span>
        </span>
      ))}
    </nav>
  );
}
