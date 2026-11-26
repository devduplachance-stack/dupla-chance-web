import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import {
  destravarDoisFatores,
  MENSAGEM_DESTRAVADO,
  MENSAGEM_NAO_ESTAVA_BLOQUEADO,
  MENSAGEM_RESETADO,
  mostrarAcoesDoisFatoresAdmin,
  resetarDoisFatores,
} from "./dois-fatores-admin";

const USUARIO = "9d351f8c-6ab4-4576-ae54-4adcafe725ab";

describe("mostrarAcoesDoisFatoresAdmin (botoes so para Admin)", () => {
  it("Admin ve Resetar e Destravar 2FA", () => {
    expect(mostrarAcoesDoisFatoresAdmin("Admin")).toBe(true);
  });

  it.each(["Gerente", "Cliente", null, undefined] as const)("%s nao ve", (perfil) => {
    expect(mostrarAcoesDoisFatoresAdmin(perfil)).toBe(false);
  });
});

describe("resetarDoisFatores", () => {
  it("chama o endpoint pelo usuarioId e devolve a mensagem de sucesso", async () => {
    const enviar = vi.fn().mockResolvedValue({ ativo: false });

    expect(await resetarDoisFatores(USUARIO, enviar)).toEqual({ tipo: "sucesso", mensagem: MENSAGEM_RESETADO });
    expect(enviar).toHaveBeenCalledWith(USUARIO);
  });

  it("409 (usuario sem 2FA): aviso com a mensagem da API", async () => {
    const enviar = vi.fn().mockRejectedValue(new ApiError(409, { codigo: "NaoAtivo", motivo: "o usuário não tem 2FA" }));

    expect(await resetarDoisFatores(USUARIO, enviar)).toEqual({ tipo: "aviso", mensagem: "o usuário não tem 2FA" });
  });

  it("404 (usuario inexistente): aviso com a mensagem da API", async () => {
    const enviar = vi
      .fn()
      .mockRejectedValue(new ApiError(404, { codigo: "UsuarioNaoEncontrado", motivo: "usuário não encontrado" }));

    expect(await resetarDoisFatores(USUARIO, enviar)).toEqual({ tipo: "aviso", mensagem: "usuário não encontrado" });
  });

  it("erro que nao e da API (rede) sobe como veio", async () => {
    const enviar = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));

    await expect(resetarDoisFatores(USUARIO, enviar)).rejects.toThrow("Failed to fetch");
  });
});

describe("destravarDoisFatores", () => {
  it("estava bloqueado: sucesso", async () => {
    const enviar = vi.fn().mockResolvedValue({ estavaBloqueado: true });

    expect(await destravarDoisFatores(USUARIO, enviar)).toEqual({ tipo: "sucesso", mensagem: MENSAGEM_DESTRAVADO });
    expect(enviar).toHaveBeenCalledWith(USUARIO);
  });

  it("nao estava bloqueado: aviso dizendo isso", async () => {
    const enviar = vi.fn().mockResolvedValue({ estavaBloqueado: false });

    expect(await destravarDoisFatores(USUARIO, enviar)).toEqual({ tipo: "aviso", mensagem: MENSAGEM_NAO_ESTAVA_BLOQUEADO });
  });

  it("404: aviso com a mensagem da API", async () => {
    const enviar = vi
      .fn()
      .mockRejectedValue(new ApiError(404, { codigo: "UsuarioNaoEncontrado", motivo: "usuário não encontrado" }));

    expect(await destravarDoisFatores(USUARIO, enviar)).toEqual({ tipo: "aviso", mensagem: "usuário não encontrado" });
  });
});
