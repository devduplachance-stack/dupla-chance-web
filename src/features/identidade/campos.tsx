import type { ComponentProps, ReactNode } from "react";

// Pecas visuais comuns aos formularios de login e cadastro.

export function CartaoFormulario({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-[440px] flex-1 px-4 py-12">
      <section className="rounded-[18px] border border-border bg-card p-[22px]">
        <h1 className="titulo-pagina mb-4">{titulo}</h1>
        {children}
      </section>
    </main>
  );
}

export function Campo({ rotulo, ...input }: { rotulo: string } & ComponentProps<"input">) {
  return (
    <label className="block">
      <span className="mb-1.5 block text-xs font-semibold text-text-dim">{rotulo}</span>
      <input
        {...input}
        className="w-full rounded-[10px] border border-border bg-surface-2 px-[13px] py-[11px] text-sm text-foreground outline-none placeholder:text-text-faint focus:border-primary aria-invalid:border-destructive [color-scheme:dark]"
      />
    </label>
  );
}

export function BotaoEnviar({ children, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="submit"
      {...props}
      className="w-full rounded-[11px] bg-primary p-[13px] text-[15px] font-bold text-primary-foreground transition-colors hover:bg-orange-deep disabled:cursor-not-allowed disabled:bg-surface-3 disabled:text-text-faint"
    >
      {children}
    </button>
  );
}

export function MensagemErro({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-[10px] border border-[#7a2d1e] bg-surface-2 px-3 py-2.5 text-xs leading-snug text-[#f0b9a6]">
      {children}
    </p>
  );
}
