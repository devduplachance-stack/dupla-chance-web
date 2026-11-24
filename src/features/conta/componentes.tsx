import { corDoEstado, mensagemContaBloqueada, rotuloDoEstado } from "./estado";

export function SeloEstadoConta({ estado }: { estado: string }) {
  return (
    <span className={`rounded px-1.5 py-0.5 text-xs font-medium ${corDoEstado(estado)}`}>{rotuloDoEstado(estado)}</span>
  );
}

/** Aviso do cliente bloqueado (em /jogos, /conta e na recusa de aposta por conta bloqueada). */
export function AvisoContaBloqueada({ desde }: { desde: string | null | undefined }) {
  return (
    <p role="alert" className="rounded-lg border border-rose-500/40 bg-rose-500/10 px-4 py-3 text-sm text-rose-100">
      {mensagemContaBloqueada(desde)}
    </p>
  );
}
