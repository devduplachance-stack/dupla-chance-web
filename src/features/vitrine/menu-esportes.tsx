import type { MouseEvent, ReactNode } from "react";
import { Gamepad2, House, Star, Volleyball } from "lucide-react";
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

// Menu lateral da vitrine (.sidebar do prototipo). Futebol sempre; Basquete, Futebol americano e Tenis
// so ficam clicaveis quando o book tem jogos deles (The Odds API com NBA/NFL/ATP, ou o tenis simulado),
// senao "em breve". Volei, E-sports e o "Ao vivo" seguem desabilitados, sem contagem.

type Item = { icone: ReactNode; rotulo: string };

const ic = { size: TAMANHO_ICONE, strokeWidth: TRACO_ICONE } as const;

/** Esportes que o book pode trazer (o futebol vai a parte: e sempre o primeiro e o "ativo"). */
const ESPORTES_DO_BOOK: (Item & { esporte: Exclude<Esporte, "futebol"> })[] = [
  { esporte: "basquete", icone: <IconeBasquete {...ic} />, rotulo: "Basquete" },
  { esporte: "futebol-americano", icone: <IconeFutebolAmericano {...ic} />, rotulo: "Futebol americano" },
  { esporte: "tenis", icone: <IconeTenis {...ic} />, rotulo: "Tênis" },
];

const EM_BREVE: Item[] = [
  { icone: <Volleyball {...ic} />, rotulo: "Vôlei" },
  { icone: <Gamepad2 {...ic} />, rotulo: "E-sports" },
];

/** Contagem por esporte; null enquanto o book carrega (os esportes extras aparecem "em breve"). */
export type ContagemEsportes = Record<Esporte, number> | null;

/** Rola ate o primeiro grupo de liga do esporte (data-esporte, na lista) e foca o grupo. */
function irParaEsporte(esporte: Esporte) {
  return (e: MouseEvent<HTMLAnchorElement>) => {
    const grupo = document.querySelector<HTMLElement>(`[data-esporte="${esporte}"]`);
    if (!grupo) return;
    e.preventDefault();
    const suave = !window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    grupo.scrollIntoView({ behavior: suave ? "smooth" : "auto", block: "start" });
    grupo.focus({ preventScroll: true });
  };
}

const PONTO_AO_VIVO = <span className="inline-block size-[7px] rounded-full bg-text-faint" />;

/**
 * Coluna da esquerda no desktop: completa a partir de xl (230px), so icones entre lg e xl (68px),
 * como o prototipo abaixo de 1200px. Abaixo de lg a coluna some (ver FaixaEsportes).
 */
export function MenuEsportes({ contagens, alvo }: { contagens: ContagemEsportes; alvo: string }) {
  return (
    <aside
      aria-label="Menu de esportes"
      className="sticky top-[58px] hidden h-[calc(100vh-58px)] self-start overflow-y-auto border-r border-border px-[9px] py-3 lg:block"
    >
      <Rotulo>Menu</Rotulo>
      <ItemLateral href="/" ativo icone={<House {...ic} />} rotulo="Início" />
      <ItemLateral icone={PONTO_AO_VIVO} rotulo="Ao vivo" />
      <ItemFavoritos />

      <Rotulo>Esportes</Rotulo>
      <ItemLateral href={`#${alvo}`} ativo icone={<IconeFutebol {...ic} />} rotulo="Futebol" contagem={contagens?.futebol ?? null} />
      {ESPORTES_DO_BOOK.map((e) =>
        contagens?.[e.esporte] ? (
          <ItemLateral
            key={e.esporte}
            href={`#${alvo}`}
            aoClicar={irParaEsporte(e.esporte)}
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
    <p className="px-0 pt-3 pb-1.5 text-center text-[10.5px] font-bold tracking-[0.09em] text-text-faint uppercase xl:px-[11px] xl:pt-[14px] xl:text-left">
      {children}
    </p>
  );
}

/** .side-item: com href e navegavel; sem href, desabilitado ("em breve"). */
function ItemLateral({
  href,
  aoClicar,
  ativo = false,
  icone,
  rotulo,
  contagem,
}: {
  href?: string;
  aoClicar?: (e: MouseEvent<HTMLAnchorElement>) => void;
  ativo?: boolean;
  icone: ReactNode;
  rotulo: string;
  contagem?: number | null;
}) {
  const base = [
    "relative flex w-full items-center justify-center gap-[11px] rounded-[9px] px-0 py-[11px] text-left text-[13.5px] font-medium",
    "xl:justify-start xl:px-[11px] xl:py-[9px]",
  ].join(" ");
  const conteudo = (
    <>
      <span aria-hidden className="grid w-[19px] shrink-0 place-items-center">
        {icone}
      </span>
      <span className="hidden truncate xl:inline">{rotulo}</span>
      {href && contagem != null && (
        <span className="ml-auto hidden rounded-full bg-surface-2 px-[7px] py-px text-[10.5px] font-semibold text-text-faint xl:inline">
          {contagem}
        </span>
      )}
      {!href && (
        <span className="ml-auto hidden rounded-full border border-line-soft px-[7px] py-px text-[10px] font-semibold text-text-faint xl:inline">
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
    <a
      href={href}
      onClick={aoClicar}
      title={rotulo}
      aria-current={ativo ? "true" : undefined}
      className={[
        base,
        "text-text-dim transition-colors hover:bg-surface-2 hover:text-foreground",
        // Ativo: fundo surface-2 + filete laranja a esquerda (.side-item.active::before).
        "aria-[current=true]:bg-surface-2 aria-[current=true]:text-foreground",
        "aria-[current=true]:before:absolute aria-[current=true]:before:left-0 aria-[current=true]:before:h-5 aria-[current=true]:before:w-[3px]",
        "aria-[current=true]:before:rounded-r-[3px] aria-[current=true]:before:bg-primary",
      ].join(" ")}
    >
      {conteudo}
    </a>
  );
}

/** Abaixo de lg: os esportes numa faixa horizontal no topo do conteudo (o menu lateral recolhe). */
export function FaixaEsportes({ contagens, alvo }: { contagens: ContagemEsportes; alvo: string }) {
  const chip = "flex min-h-10 shrink-0 items-center gap-2 rounded-full border px-[15px] py-[9px] text-[13px] font-semibold";
  return (
    <nav
      aria-label="Esportes"
      className="-mt-0.5 mb-2 flex gap-2 overflow-x-auto pb-1.5 [scrollbar-width:none] lg:hidden [&::-webkit-scrollbar]:hidden"
    >
      <a href={`#${alvo}`} aria-current="true" className={`${chip} border-primary bg-primary text-primary-foreground`}>
        <IconeFutebol aria-hidden {...ic} />
        Futebol
        {contagens && <span className="text-[11px] opacity-70">{contagens.futebol}</span>}
      </a>
      {ESPORTES_DO_BOOK.filter((e) => contagens?.[e.esporte]).map((e) => (
        <a
          key={e.esporte}
          href={`#${alvo}`}
          onClick={irParaEsporte(e.esporte)}
          className={`${chip} border-border bg-card text-foreground hover:border-text-faint`}
        >
          <span aria-hidden>{e.icone}</span>
          {e.rotulo}
          <span className="text-[11px] opacity-70">{contagens?.[e.esporte]}</span>
        </a>
      ))}
      {[...ESPORTES_DO_BOOK.filter((e) => !contagens?.[e.esporte]), ...EM_BREVE].map((e) => (
        <span
          key={e.rotulo}
          aria-disabled="true"
          className={`${chip} cursor-not-allowed border-line-soft bg-card text-text-faint`}
        >
          <span aria-hidden className="opacity-60">{e.icone}</span>
          {e.rotulo}
          <span className="text-[10px] font-semibold">em breve</span>
        </span>
      ))}
    </nav>
  );
}
