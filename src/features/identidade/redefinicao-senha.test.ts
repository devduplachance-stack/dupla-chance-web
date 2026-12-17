import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

// Estado das mutations falsas (cada teste ajusta antes de renderizar).
const estado = vi.hoisted(() => ({
  redefinir: {} as Record<string, unknown>,
  pedir: {} as Record<string, unknown>,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ replace: () => undefined, push: () => undefined }),
  useSearchParams: () => new URLSearchParams(""),
}));
vi.mock("@/store/auth", () => ({ useAuth: (sel: (s: unknown) => unknown) => sel({ hidratado: true, usuario: null }) }));
vi.mock("./api", () => {
  const base = {
    mutate: () => undefined,
    reset: () => undefined,
    isPending: false,
    isError: false,
    isSuccess: false,
    error: null,
  };
  return {
    useEntrar: () => base,
    useEsqueciSenha: () => ({ ...base, ...estado.pedir }),
    useRedefinirSenha: () => ({ ...base, ...estado.redefinir }),
  };
});

import { ApiError } from "@/lib/api/client";
import { FormularioEsqueciSenha } from "./formulario-esqueci-senha";
import { FormularioLogin } from "./formulario-login";
import { FormularioNovaSenha } from "./formulario-redefinir-senha";
import {
  erroConfirmacao,
  erroDeLink,
  erroEmailPedido,
  erroNovaSenha,
  errosRedefinicao,
  MENSAGEM_PEDIDO_ENVIADO,
  MENSAGENS_REDEFINICAO,
  tokenDaUrl,
} from "./redefinicao-senha";

beforeEach(() => {
  estado.redefinir = {};
  estado.pedir = {};
});

describe("validacao da nova senha", () => {
  it("exige ao menos 8 caracteres, como no cadastro", () => {
    expect(erroNovaSenha("")).toBe(MENSAGENS_REDEFINICAO.senhaCurta);
    expect(erroNovaSenha("1234567")).toBe(MENSAGENS_REDEFINICAO.senhaCurta);
    expect(erroNovaSenha("12345678")).toBeNull();
    expect(MENSAGENS_REDEFINICAO.senhaCurta).toBe("A senha precisa de ao menos 8 caracteres");
  });

  it("confirmacao precisa ser igual", () => {
    expect(erroConfirmacao("senha-nova-1", "senha-nova-2")).toBe("As senhas não conferem");
    expect(erroConfirmacao("senha-nova-1", "senha-nova-1")).toBeNull();
  });

  it("junta os erros por campo; vazio quando pode enviar", () => {
    expect(errosRedefinicao("curta", "outra")).toEqual({
      novaSenha: MENSAGENS_REDEFINICAO.senhaCurta,
      confirmacao: MENSAGENS_REDEFINICAO.confirmacaoDiferente,
    });
    expect(errosRedefinicao("senha-nova-1", "senha-nova-1")).toEqual({});
  });

  it("e-mail do pedido precisa ser valido", () => {
    expect(erroEmailPedido("maria")).toBe("Informe um e-mail válido");
    expect(erroEmailPedido(" maria@exemplo.com ")).toBeNull();
  });
});

describe("token do link", () => {
  it("le o ?token= e ignora ausente ou vazio", () => {
    expect(tokenDaUrl("?token=abc_DEF-123")).toBe("abc_DEF-123");
    expect(tokenDaUrl(new URLSearchParams("token=%20xyz%20"))).toBe("xyz");
    expect(tokenDaUrl("?token=")).toBeNull();
    expect(tokenDaUrl("")).toBeNull();
    expect(tokenDaUrl(null)).toBeNull();
  });

  it("TokenInvalido e TokenExpirado sao recusas do link", () => {
    expect(erroDeLink("TokenInvalido")).toBe(true);
    expect(erroDeLink("TokenExpirado")).toBe(true);
    expect(erroDeLink("DadosInvalidos")).toBe(false);
    expect(erroDeLink(null)).toBe(false);
  });
});

describe("telas", () => {
  it("login mostra 'Esqueci minha senha' apontando para /esqueci-senha", () => {
    const html = renderToStaticMarkup(createElement(FormularioLogin));
    expect(html).toContain("Esqueci minha senha");
    expect(html).toContain('href="/esqueci-senha"');
  });

  it("pedido enviado mostra a mesma confirmacao, sem dizer se o e-mail existe", () => {
    estado.pedir = { isSuccess: true, data: { mensagem: MENSAGEM_PEDIDO_ENVIADO } };
    const html = renderToStaticMarkup(createElement(FormularioEsqueciSenha));
    expect(html).toContain("Se o e-mail estiver cadastrado");
    expect(html).not.toMatch(/não encontrad|nao existe|inexistente/i);
  });

  it("pedido barrado pelo rate limit mostra frase amigavel, sem status", () => {
    estado.pedir = {
      isError: true,
      error: new ApiError(429, {
        codigo: "MuitasTentativas",
        motivo: "Muitos pedidos de redefinição deste endereço. Tente novamente em 15 min.",
      }),
    };
    const html = renderToStaticMarkup(createElement(FormularioEsqueciSenha));
    expect(html).toContain("Muitos pedidos de redefinição");
    expect(html).not.toContain("429");
  });

  it("link expirado: mensagem amigavel, oferta de novo link e nenhum status cru", () => {
    estado.redefinir = {
      isError: true,
      error: new ApiError(400, {
        codigo: "TokenExpirado",
        motivo: "Este link de redefinição expirou. Peça um novo.",
        campo: "token",
      }),
    };
    const html = renderToStaticMarkup(createElement(FormularioNovaSenha, { token: "abc" }));
    expect(html).toContain("Este link de redefinição expirou. Peça um novo.");
    expect(html).toContain('href="/esqueci-senha"');
    expect(html).not.toMatch(/\b400\b|Bad Request/);
  });

  it("link invalido sem motivo no corpo ainda vira frase amigavel", () => {
    estado.redefinir = { isError: true, error: new ApiError(400, { codigo: "TokenInvalido" }) };
    const html = renderToStaticMarkup(createElement(FormularioNovaSenha, { token: "abc" }));
    expect(html).toContain("Este link de redefinição não é válido ou já foi usado. Peça um novo.");
  });

  it("sem token na URL avisa e oferece pedir outro link", () => {
    const html = renderToStaticMarkup(createElement(FormularioNovaSenha, { token: null }));
    expect(html).toContain(MENSAGENS_REDEFINICAO.semToken);
    expect(html).toContain('href="/esqueci-senha"');
  });

  it("sucesso leva ao login", () => {
    estado.redefinir = { isSuccess: true };
    const html = renderToStaticMarkup(createElement(FormularioNovaSenha, { token: "abc" }));
    expect(html).toContain(MENSAGENS_REDEFINICAO.sucesso);
    expect(html).toContain('href="/login"');
  });
});
