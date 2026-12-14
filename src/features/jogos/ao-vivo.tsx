import type { Jogo } from "./api";

/** Jogo em andamento (status "Live" do book): os mercados ao vivo seguem abertos depois do inicio. */
export function jogoAoVivo(jogo: Pick<Jogo, "status">): boolean {
  return jogo.status === "Live";
}

/** Selo "Ao vivo" (vermelho, com ponto pulsando) no lugar do horario do jogo. */
export function SeloAoVivo({ className = "" }: { className?: string }) {
  return (
    <span className={`pill pill-bad ${className}`} data-ao-vivo>
      <span aria-hidden className="size-1.5 animate-pulse rounded-full bg-current" />
      Ao vivo
    </span>
  );
}
