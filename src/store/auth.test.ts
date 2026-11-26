import { beforeEach, describe, expect, it, vi } from "vitest";

// Os testes rodam em Node, sem localStorage: um em memoria, instalado antes de importar o store
// (o persist captura o storage na criacao).
const memoria = vi.hoisted(() => {
  const dados = new Map<string, string>();
  const storage: Storage = {
    get length() {
      return dados.size;
    },
    clear: () => dados.clear(),
    getItem: (k) => dados.get(k) ?? null,
    key: (i) => [...dados.keys()][i] ?? null,
    removeItem: (k) => void dados.delete(k),
    setItem: (k, v) => void dados.set(k, String(v)),
  };
  Object.defineProperty(globalThis, "localStorage", { value: storage, configurable: true });
  return storage;
});

import { TOKEN_CLIENTE, TOKEN_EXPIRADO, TOKEN_GERENTE } from "@/lib/auth/tokens-de-exemplo";
import { CHAVE_AUTH, useAuth } from "./auth";

const auth = () => useAuth.getState();
const salvo = () => JSON.parse(memoria.getItem(CHAVE_AUTH) ?? "null") as { state: { token: string | null } } | null;

describe("store de autenticacao", () => {
  beforeEach(() => {
    memoria.clear();
    useAuth.setState({ token: null, usuario: null, hidratado: false, deveAtivar2fa: false });
    memoria.clear();
  });

  it("comeca sem sessao", () => {
    expect(auth().token).toBeNull();
    expect(auth().usuario).toBeNull();
  });

  it("entrar guarda o token e o usuario lido dele, e salva o token no localStorage", () => {
    auth().entrar(TOKEN_CLIENTE);

    expect(auth().token).toBe(TOKEN_CLIENTE);
    expect(auth().usuario).toMatchObject({
      email: "maria@exemplo.com",
      perfil: "Cliente",
      clientId: "98ca156a-cf7c-49ce-813b-3b6f887b6a35",
    });
    expect(salvo()?.state).toEqual({ token: TOKEN_CLIENTE, deveAtivar2fa: false }); // so o token e o aviso do 2FA
  });

  it("entrar com token malformado ou expirado lanca e nao muda a sessao", () => {
    auth().entrar(TOKEN_GERENTE);

    expect(() => auth().entrar("nao-e-jwt")).toThrow("Token inválido.");
    expect(() => auth().entrar(TOKEN_EXPIRADO)).toThrow("Token expirado.");
    expect(auth().token).toBe(TOKEN_GERENTE);
  });

  it("sair limpa token, usuario e o localStorage", () => {
    auth().entrar(TOKEN_CLIENTE);

    auth().sair();

    expect(auth().token).toBeNull();
    expect(auth().usuario).toBeNull();
    expect(salvo()?.state).toEqual({ token: null, deveAtivar2fa: false });
  });

  describe("reidratacao", () => {
    const gravar = (token: unknown) => memoria.setItem(CHAVE_AUTH, JSON.stringify({ state: { token }, version: 0 }));

    it("le o token do localStorage e deriva o usuario", async () => {
      gravar(TOKEN_GERENTE);

      await useAuth.persist.rehydrate();

      expect(auth().hidratado).toBe(true);
      expect(auth().token).toBe(TOKEN_GERENTE);
      expect(auth().usuario).toMatchObject({ email: "gerente@duplachance.dev", perfil: "Gerente", clientId: null });
    });

    it("sem nada salvo, termina hidratado e sem sessao", async () => {
      await useAuth.persist.rehydrate();

      expect(auth().hidratado).toBe(true);
      expect(auth().usuario).toBeNull();
    });

    it.each([
      ["expirado", TOKEN_EXPIRADO],
      ["malformado", "lixo"],
    ])("token %s salvo e descartado (e apagado do localStorage)", async (_, token) => {
      gravar(token);

      await useAuth.persist.rehydrate();

      expect(auth().hidratado).toBe(true);
      expect(auth().token).toBeNull();
      expect(auth().usuario).toBeNull();
      expect(salvo()?.state).toEqual({ token: null, deveAtivar2fa: false });
    });
  });
});

describe("deveAtivar2fa (Admin sem 2FA)", () => {
  beforeEach(() => {
    memoria.clear();
    useAuth.setState({ token: null, usuario: null, hidratado: false, deveAtivar2fa: false });
    memoria.clear();
  });

  it("entrar com deveAtivar2fa guarda o aviso e persiste com o token", () => {
    auth().entrar(TOKEN_GERENTE, { deveAtivar2fa: true });

    expect(auth().deveAtivar2fa).toBe(true);
    expect(salvo()?.state).toEqual({ token: TOKEN_GERENTE, deveAtivar2fa: true });
  });

  it("concluirAtivacao2fa libera; sair tambem limpa", () => {
    auth().entrar(TOKEN_GERENTE, { deveAtivar2fa: true });
    auth().concluirAtivacao2fa();
    expect(auth().deveAtivar2fa).toBe(false);

    auth().entrar(TOKEN_GERENTE, { deveAtivar2fa: true });
    auth().sair();
    expect(auth().deveAtivar2fa).toBe(false);
  });

  it("reidrata o aviso junto com o token; token invalido descarta o aviso", async () => {
    memoria.setItem(CHAVE_AUTH, JSON.stringify({ state: { token: TOKEN_GERENTE, deveAtivar2fa: true }, version: 0 }));
    await useAuth.persist.rehydrate();
    expect(auth().deveAtivar2fa).toBe(true);

    memoria.setItem(CHAVE_AUTH, JSON.stringify({ state: { token: "lixo", deveAtivar2fa: true }, version: 0 }));
    await useAuth.persist.rehydrate();
    expect(auth().deveAtivar2fa).toBe(false);
  });
});
