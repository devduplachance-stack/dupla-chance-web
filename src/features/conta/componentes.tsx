import { corDoEstado, mensagemContaBloqueada, rotuloDoEstado } from "./estado";

export function SeloEstadoConta({ estado }: { estado: string }) {
  return (
    <span className={`pill ${corDoEstado(estado)}`}>{rotuloDoEstado(estado)}</span>
  );
}

/** Aviso do cliente bloqueado (em /jogos, /conta e na recusa de aposta por conta bloqueada). */
export function AvisoContaBloqueada({ desde }: { desde: string | null | undefined }) {
  return (
    <p role="alert" className="aviso aviso-bad">
      {mensagemContaBloqueada(desde)}
    </p>
  );
}
