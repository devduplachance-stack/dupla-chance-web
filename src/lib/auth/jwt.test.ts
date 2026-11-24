import { describe, expect, it } from "vitest";
import { decodificarJwt, expirado, podeGerenciar } from "./jwt";
import { TOKEN_CLIENTE, TOKEN_EXPIRADO, TOKEN_GERENTE } from "./tokens-de-exemplo";

/** Monta um JWT sem assinatura valida com o payload dado. */
function jwtCom(payload: unknown): string {
  const b64 = (texto: string) => Buffer.from(texto).toString("base64url");
  return `${b64('{"alg":"HS256","typ":"JWT"}')}.${b64(JSON.stringify(payload))}.x`;
}

describe("decodificarJwt", () => {
  it("le sub, email, perfil, clientId e exp do token de cliente", () => {
    expect(decodificarJwt(TOKEN_CLIENTE)).toEqual({
      usuarioId: "ac5663ac-a70f-4257-9899-8719f7502228",
      email: "maria@exemplo.com",
      perfil: "Cliente",
      clientId: "98ca156a-cf7c-49ce-813b-3b6f887b6a35",
      expiraEm: 4102444800_000,
    });
  });

  it("token de gerente nao tem clientId", () => {
    expect(decodificarJwt(TOKEN_GERENTE)).toMatchObject({ perfil: "Gerente", clientId: null });
  });

  it("decodifica texto UTF-8 do payload", () => {
    const token = jwtCom({ sub: "u-1", email: "joão@exemplo.com", perfil: "Admin", exp: 1 });
    expect(decodificarJwt(token)?.email).toBe("joão@exemplo.com");
  });

  it.each([
    ["vazio", ""],
    ["sem tres partes", "abc.def"],
    ["payload que nao e base64/JSON", "a.%%%.c"],
    ["sem sub", jwtCom({ perfil: "Cliente", exp: 1 })],
    ["perfil desconhecido", jwtCom({ sub: "u", perfil: "Root", exp: 1 })],
    ["sem exp", jwtCom({ sub: "u", perfil: "Cliente" })],
  ])("token invalido (%s) devolve null", (_, token) => {
    expect(decodificarJwt(token)).toBeNull();
  });
});

describe("expirado", () => {
  it("compara exp com agora", () => {
    expect(expirado({ expiraEm: 1000 }, 999)).toBe(false);
    expect(expirado({ expiraEm: 1000 }, 1000)).toBe(true);
    expect(expirado(decodificarJwt(TOKEN_EXPIRADO)!)).toBe(true);
    expect(expirado(decodificarJwt(TOKEN_CLIENTE)!)).toBe(false);
  });
});

describe("podeGerenciar", () => {
  it("so Gerente e Admin", () => {
    expect(podeGerenciar("Gerente")).toBe(true);
    expect(podeGerenciar("Admin")).toBe(true);
    expect(podeGerenciar("Cliente")).toBe(false);
    expect(podeGerenciar(null)).toBe(false);
  });
});
