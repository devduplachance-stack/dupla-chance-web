import { describe, expect, it, vi } from "vitest";
import { MENSAGENS } from "./validacao-cadastro";
import { buscarCep, MENSAGEM_CEP_FORA, preencherComCep, urlViaCep } from "./via-cep";

const resposta = (corpo: unknown, ok = true) => vi.fn().mockResolvedValue({ ok, json: () => Promise.resolve(corpo) });

const PAULISTA = {
  cep: "01310-100",
  logradouro: "Avenida Paulista",
  complemento: "de 612 a 1510 - lado par",
  bairro: "Bela Vista",
  localidade: "São Paulo",
  uf: "SP",
};

describe("ViaCEP", () => {
  it("busca na URL do ViaCEP so com os digitos", async () => {
    const buscar = resposta(PAULISTA);
    await buscarCep("01310-100", buscar);
    expect(urlViaCep("01310-100")).toBe("https://viacep.com.br/ws/01310100/json/");
    expect(buscar).toHaveBeenCalledWith("https://viacep.com.br/ws/01310100/json/", expect.anything());
  });

  it("CEP encontrado: devolve rua (logradouro), bairro, cidade (localidade) e estado (uf)", async () => {
    expect(await buscarCep("01310100", resposta(PAULISTA))).toEqual({
      tipo: "ok",
      endereco: { rua: "Avenida Paulista", bairro: "Bela Vista", cidade: "São Paulo", estado: "SP" },
    });
  });

  it("erro: true (ou a string true) vira CEP não encontrado", async () => {
    for (const erro of [true, "true"])
      expect(await buscarCep("99999999", resposta({ erro }))).toEqual({ tipo: "nao-encontrado", mensagem: "CEP não encontrado" });
    expect(MENSAGENS.cepNaoEncontrado).toBe("CEP não encontrado");
    expect(await buscarCep("99999999", resposta(null, false))).toEqual({ tipo: "nao-encontrado", mensagem: "CEP não encontrado" });
  });

  it("rede fora: erro legivel (o cliente digita o endereco); CEP incompleto nem busca", async () => {
    const falha = vi.fn().mockRejectedValue(new TypeError("Failed to fetch"));
    expect(await buscarCep("01310100", falha)).toEqual({ tipo: "erro", mensagem: MENSAGEM_CEP_FORA });
    const buscar = resposta(PAULISTA);
    expect((await buscarCep("01310", buscar)).tipo).toBe("nao-encontrado");
    expect(buscar).not.toHaveBeenCalled();
  });

  it("preenche rua, bairro, cidade e estado; o que veio vazio nao apaga o digitado; numero/complemento ficam", () => {
    const atual = { cep: "01310-100", rua: "", numero: "1000", complemento: "Apto 12", bairro: "Meu bairro", cidade: "", estado: "" };
    expect(preencherComCep(atual, { rua: "Avenida Paulista", bairro: "", cidade: "São Paulo", estado: "SP" })).toEqual({
      cep: "01310-100",
      rua: "Avenida Paulista",
      numero: "1000",
      complemento: "Apto 12",
      bairro: "Meu bairro",
      cidade: "São Paulo",
      estado: "SP",
    });
  });
});
