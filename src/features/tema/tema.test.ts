import { describe, expect, it } from "vitest";
import { CHAVE_TEMA, SCRIPT_TEMA, aplicarTema, guardarTema, resolverTema, temaSalvo } from "./tema";

function memoria() {
  const dados = new Map<string, string>();
  return {
    getItem: (k: string) => dados.get(k) ?? null,
    setItem: (k: string, v: string) => void dados.set(k, v),
  };
}

const quebrado = {
  getItem: () => {
    throw new Error("bloqueado");
  },
  setItem: () => {
    throw new Error("cota");
  },
};

describe("tema", () => {
  it("padrao e escuro; sem escolha salva, so o sistema claro troca para claro", () => {
    expect(resolverTema(null, false)).toBe("dark");
    expect(resolverTema(null, true)).toBe("light");
  });

  it("a escolha salva vence o sistema", () => {
    expect(resolverTema("dark", true)).toBe("dark");
    expect(resolverTema("light", false)).toBe("light");
  });

  it("guarda e le a escolha; valor estranho conta como sem escolha", () => {
    const s = memoria();
    expect(temaSalvo(s)).toBeNull();
    expect(guardarTema("light", s)).toBe(true);
    expect(temaSalvo(s)).toBe("light");
    s.setItem(CHAVE_TEMA, "roxo");
    expect(temaSalvo(s)).toBeNull();
  });

  it("localStorage quebrado nao derruba nada", () => {
    expect(temaSalvo(quebrado)).toBeNull();
    expect(guardarTema("dark", quebrado)).toBe(false);
    expect(guardarTema("dark", null)).toBe(false);
  });

  it("aplicarTema poe data-theme, a classe dark e o color-scheme", () => {
    const attrs = new Map<string, string>();
    const classes = new Set<string>(["dark"]);
    const html = {
      setAttribute: (k: string, v: string) => void attrs.set(k, v),
      classList: { toggle: (c: string, on: boolean) => void (on ? classes.add(c) : classes.delete(c)) },
      style: {} as { colorScheme?: string },
    };

    aplicarTema("light", html as unknown as HTMLElement);
    expect(attrs.get("data-theme")).toBe("light");
    expect(classes.has("dark")).toBe(false);
    expect(html.style.colorScheme).toBe("light");

    aplicarTema("dark", html as unknown as HTMLElement);
    expect(classes.has("dark")).toBe(true);
  });

  it("o script inline usa a mesma chave e e JS valido", () => {
    expect(SCRIPT_TEMA).toContain(JSON.stringify(CHAVE_TEMA));
    expect(() => new Function(SCRIPT_TEMA)).not.toThrow();
  });
});
