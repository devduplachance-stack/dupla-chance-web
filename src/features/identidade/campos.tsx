import { useId, type ComponentProps, type ReactNode } from "react";

// Pecas visuais comuns aos formularios de login e cadastro.

export function CartaoFormulario({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-[440px] flex-1 px-4 py-12">
      <section className="rounded-xl border border-border bg-card p-6">
        <h1 className="titulo-pagina mb-4">{titulo}</h1>
        {children}
      </section>
    </main>
  );
}

/**
 * Campo com rotulo e, opcional, a mensagem de erro inline (abaixo do input, ligada por aria-describedby e com
 * aria-invalid; leitor de tela anuncia). Sem "erro", igual ao de antes.
 */
export function Campo({
  rotulo,
  erro,
  dica,
  ...input
}: { rotulo: string; erro?: string | null; dica?: string } & ComponentProps<"input">) {
  const id = useId();
  const idMensagem = `${id}-mensagem`;
  const mensagem = erro ?? dica ?? null;
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-text-dim">{rotulo}</span>
      <input
        {...input}
        aria-invalid={erro ? true : input["aria-invalid"]}
        aria-describedby={mensagem ? idMensagem : input["aria-describedby"]}
        className="w-full rounded-md border border-border bg-surface-2 px-3 py-3 text-sm text-foreground outline-none placeholder:text-text-faint focus:border-primary aria-invalid:border-destructive [color-scheme:dark]"
      />
      {mensagem && <MensagemCampo id={idMensagem} erro={!!erro}>{mensagem}</MensagemCampo>}
    </label>
  );
}

/** Mensagem abaixo de um campo: erro (vermelho, anunciado) ou dica (neutra). */
export function MensagemCampo({ id, erro, children }: { id?: string; erro: boolean; children: ReactNode }) {
  return (
    <span id={id} role={erro ? "alert" : undefined} className={`mt-1 block text-xs ${erro ? "text-bad-text" : "text-text-faint"}`}>
      {children}
    </span>
  );
}

export function BotaoEnviar({ children, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="submit"
      {...props}
      className="w-full rounded-md bg-primary p-3 text-destaque font-bold text-primary-foreground transition-colors hover:bg-orange-deep disabled:cursor-not-allowed disabled:bg-surface-3 disabled:text-text-faint"
    >
      {children}
    </button>
  );
}

export function MensagemErro({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-md border border-bad-line bg-surface-2 px-3 py-2.5 text-xs leading-snug text-bad-text">
      {children}
    </p>
  );
}
