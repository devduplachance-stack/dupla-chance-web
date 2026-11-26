import { describe, expect, it, vi } from "vitest";
import { ApiError } from "@/lib/api/client";
import {
  AVISO_EXIBICAO_UNICA,
  cardSeguranca,
  desativarDoisFatores,
  podeDesativarDoisFatores,
  PAINEL_INICIAL,
  painelCodigos,
  podeContinuar,
  regenerarCodigos,
  textoDosCodigos,
  type EstadoPainelCodigos,
} from "./codigos";

const CODIGOS = ["D8MNF-HSSKM", "BCBPH-TETTN", "NV9V5-YQ366", "AAAAA-BBBBB", "CCCCC-DDDDD",
  "EEEEE-FFFFF", "GGGGG-HHHHH", "JJJJJ-KKKKK", "MMMMM-NNNNN", "PPPPP-QQQQQ"];

describe("exibicao unica dos codigos (painelCodigos)", () => {
  const mostrando = () => painelCodigos(PAINEL_INICIAL, { tipo: "mostrar", codigos: CODIGOS, origem: "ativacao" });

  it("comeca oculto e, ao mostrar, traz os 10 codigos sem a confirmacao marcada", () => {
    expect(PAINEL_INICIAL).toEqual({ tipo: "oculto" });
    expect(mostrando()).toEqual({ tipo: "mostrando", codigos: CODIGOS, origem: "ativacao", guardei: false });
  });

  it("trava: sem marcar 'guardei', continuar nao faz nada", () => {
    const estado = mostrando();

    expect(podeContinuar(estado)).toBe(false);
    expect(painelCodigos(estado, { tipo: "continuar" })).toBe(estado);
  });

  it("marcado 'guardei', continua e os codigos somem do estado (nao ha como ver de novo)", () => {
    const marcado = painelCodigos(mostrando(), { tipo: "marcar-guardei", guardei: true });
    expect(podeContinuar(marcado)).toBe(true);

    const concluido = painelCodigos(marcado, { tipo: "continuar" });

    expect(concluido).toEqual({ tipo: "concluido", origem: "ativacao" });
    expect(JSON.stringify(concluido)).not.toContain("D8MNF");
  });

  it("desmarcar 'guardei' trava de novo", () => {
    const marcado = painelCodigos(mostrando(), { tipo: "marcar-guardei", guardei: true });
    const desmarcado = painelCodigos(marcado, { tipo: "marcar-guardei", guardei: false });

    expect(podeContinuar(desmarcado)).toBe(false);
  });

  it("guarda uma copia dos codigos (mudar a lista original nao altera o que esta na tela)", () => {
    const origem = [...CODIGOS];
    const estado = painelCodigos(PAINEL_INICIAL, { tipo: "mostrar", codigos: origem, origem: "regeneracao" });
    origem[0] = "MUDOU";

    expect((estado as Extract<EstadoPainelCodigos, { tipo: "mostrando" }>).codigos[0]).toBe("D8MNF-HSSKM");
  });

  it("aviso forte da exibicao unica", () => {
    expect(AVISO_EXIBICAO_UNICA).toBe("Guarde agora. Eles não vão aparecer de novo.");
  });
});

describe("textoDosCodigos (.txt para baixar)", () => {
  it("tem a conta, a data e um codigo por linha", () => {
    const texto = textoDosCodigos(CODIGOS, "gerente@duplachance.dev", new Date("2026-11-26T15:00:00Z"));
    const linhas = texto.split("\n");

    expect(linhas[0]).toBe("Dupla Chance - códigos de recuperação do 2FA");
    expect(texto).toContain("Conta: gerente@duplachance.dev");
    expect(texto).toContain("Gerados em: 2026-11-26T15:00:00.000Z");
    for (const c of CODIGOS) expect(linhas).toContain(c);
  });

  it("sem e-mail conhecido, sem a linha da conta", () => {
    expect(textoDosCodigos(CODIGOS, null, new Date())).not.toContain("Conta:");
  });
});

describe("regenerarCodigos", () => {
  it("pede um TOTP atual, envia e devolve os codigos novos", async () => {
    const enviar = vi.fn().mockResolvedValue({ codigosRecuperacao: CODIGOS });

    expect(await regenerarCodigos("512 154", enviar)).toEqual(CODIGOS);
    expect(enviar).toHaveBeenCalledWith({ codigo: "512154" });
  });

  it.each(["", "12345", "D8MNF-HSSKM"])("sem um TOTP de 6 digitos (%j) nem envia", async (codigo) => {
    const enviar = vi.fn();

    await expect(regenerarCodigos(codigo, enviar)).rejects.toThrow("Informe o código de 6 dígitos do app autenticador.");
    expect(enviar).not.toHaveBeenCalled();
  });

  it("recusa da API (codigo errado, bloqueio) sai com a mensagem da API", async () => {
    const enviar = vi.fn().mockRejectedValue(new ApiError(429, { codigo: "Bloqueado", motivo: "muitas tentativas de código: tente novamente em 15 min" }));

    await expect(regenerarCodigos("123456", enviar)).rejects.toThrow("muitas tentativas de código: tente novamente em 15 min");
  });
});

describe("cardSeguranca (qual card /seguranca mostra pelo GET /2fa/status)", () => {
  it("carregando: estado neutro", () => {
    expect(cardSeguranca({ isPending: true, isError: false })).toBe("carregando");
  });

  it("ativo=false: Ativar 2FA", () => {
    expect(cardSeguranca({ isPending: false, isError: false, data: { ativo: false } })).toBe("ativar");
  });

  it("ativo=true: Regenerar códigos de recuperação", () => {
    expect(cardSeguranca({ isPending: false, isError: false, data: { ativo: true } })).toBe("regenerar");
  });

  it("falha ao buscar o status: erro (nao chuta um card)", () => {
    expect(cardSeguranca({ isPending: false, isError: true })).toBe("erro");
  });
});

describe("desativarDoisFatores (campos e erros)", () => {
  it("envia senha e codigo (TOTP ou de recuperacao)", async () => {
    const enviar = vi.fn().mockResolvedValue({ ativo: false });

    await desativarDoisFatores("Senha@dev123", "512 154", enviar);
    expect(enviar).toHaveBeenLastCalledWith({ senha: "Senha@dev123", codigo: "512154" });

    await desativarDoisFatores("Senha@dev123", "D8MNF-HSSKM", enviar);
    expect(enviar).toHaveBeenLastCalledWith({ senha: "Senha@dev123", codigo: "D8MNF-HSSKM" });
  });

  it("sem senha, ou com codigo mal formado, nem envia", async () => {
    const enviar = vi.fn();

    await expect(desativarDoisFatores("", "123456", enviar)).rejects.toThrow("Informe a senha atual.");
    await expect(desativarDoisFatores("Senha@dev123", "123", enviar)).rejects.toThrow("Informe o código");
    expect(enviar).not.toHaveBeenCalled();
  });

  it.each([
    [400, { codigo: "SenhaIncorreta", motivo: "senha incorreta" }, "senha incorreta"],
    [400, { codigo: "CodigoInvalido", motivo: "código inválido ou expirado" }, "código inválido ou expirado"],
    [409, { codigo: "NaoAtivo", motivo: "o 2FA não está ativo" }, "o 2FA não está ativo"],
    [409, { codigo: "ProibidoParaAdmin", motivo: "o 2FA é obrigatório para Admin" }, "o 2FA é obrigatório para Admin"],
  ])("recusa %i (%j) sai com a mensagem da API", async (status, corpo, mensagem) => {
    const enviar = vi.fn().mockRejectedValue(new ApiError(status, corpo));

    await expect(desativarDoisFatores("Senha@dev123", "123456", enviar)).rejects.toThrow(mensagem);
  });
});

describe("podeDesativarDoisFatores", () => {
  it("Admin nao ve o botao (o 2FA e obrigatorio); os demais veem", () => {
    expect(podeDesativarDoisFatores("Admin")).toBe(false);
    expect(podeDesativarDoisFatores("Gerente")).toBe(true);
    expect(podeDesativarDoisFatores("Cliente")).toBe(true);
  });
});
