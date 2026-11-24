import type { ComponentProps, ReactNode } from "react";

// Pecas visuais comuns aos formularios de login e cadastro.

export function CartaoFormulario({ titulo, children }: { titulo: string; children: ReactNode }) {
  return (
    <main className="mx-auto w-full max-w-sm flex-1 px-4 py-10">
      <section className="rounded-lg border border-border bg-card">
        <h1 className="border-b border-border px-5 py-3 text-lg font-semibold">{titulo}</h1>
        <div className="px-5 py-4">{children}</div>
      </section>
    </main>
  );
}

export function Campo({ rotulo, ...input }: { rotulo: string } & ComponentProps<"input">) {
  return (
    <label className="block space-y-1 text-sm">
      <span className="text-muted-foreground">{rotulo}</span>
      <input
        {...input}
        className="w-full rounded-md border border-border bg-muted/40 px-3 py-2 text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring/50"
      />
    </label>
  );
}

export function BotaoEnviar({ children, ...props }: ComponentProps<"button">) {
  return (
    <button
      type="submit"
      {...props}
      className="w-full rounded-md bg-emerald-600 px-3 py-2 font-medium text-white hover:bg-emerald-500 disabled:cursor-not-allowed disabled:opacity-40"
    >
      {children}
    </button>
  );
}

export function MensagemErro({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-md border border-destructive/40 bg-destructive/10 px-3 py-2 text-sm">
      {children}
    </p>
  );
}
