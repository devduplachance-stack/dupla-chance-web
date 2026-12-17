import { cepCompleto, MENSAGENS, somenteDigitos } from "./validacao-cadastro";

// Busca de endereco pelo CEP no ViaCEP (chamada direta do navegador; a API publica nao pede chave). O fetch e injetado
// para testar sem rede.

/** O que o ViaCEP devolve (so o que usamos). CEP inexistente: { erro: true } (ou "true", nas versoes novas). */
type RespostaViaCep = {
  logradouro?: string;
  bairro?: string;
  localidade?: string;
  uf?: string;
  erro?: boolean | string;
};

export type EnderecoDoCep = { rua: string; bairro: string; cidade: string; estado: string };

export type ResultadoCep =
  | { tipo: "ok"; endereco: EnderecoDoCep }
  | { tipo: "nao-encontrado"; mensagem: string }
  | { tipo: "erro"; mensagem: string };

export const MENSAGEM_CEP_FORA = "Não foi possível buscar o CEP agora. Preencha o endereço.";

export function urlViaCep(cep: string): string {
  return `https://viacep.com.br/ws/${somenteDigitos(cep)}/json/`;
}

type Buscar = (url: string, init?: RequestInit) => Promise<Pick<Response, "ok" | "json">>;

/**
 * Endereco do CEP. "ok" traz rua, bairro, cidade e UF (rua/bairro podem vir vazios: CEP geral de cidade pequena, o
 * cliente preenche). "nao-encontrado": o ViaCEP respondeu erro: true. "erro": rede, timeout ou resposta estranha (o
 * cadastro continua: o cliente digita o endereco).
 */
export async function buscarCep(cep: string, buscar: Buscar = fetch, sinal?: AbortSignal): Promise<ResultadoCep> {
  if (!cepCompleto(cep)) return { tipo: "nao-encontrado", mensagem: MENSAGENS.cepInvalido };
  let corpo: RespostaViaCep;
  try {
    const r = await buscar(urlViaCep(cep), { signal: sinal, headers: { Accept: "application/json" } });
    // ViaCEP responde 400 para CEP mal formado; 200 com erro para inexistente.
    if (!r.ok) return { tipo: "nao-encontrado", mensagem: MENSAGENS.cepNaoEncontrado };
    corpo = (await r.json()) as RespostaViaCep;
  } catch (e) {
    if (e instanceof DOMException && e.name === "AbortError") throw e;
    return { tipo: "erro", mensagem: MENSAGEM_CEP_FORA };
  }
  if (!corpo || typeof corpo !== "object") return { tipo: "erro", mensagem: MENSAGEM_CEP_FORA };
  if (corpo.erro === true || corpo.erro === "true") return { tipo: "nao-encontrado", mensagem: MENSAGENS.cepNaoEncontrado };
  return {
    tipo: "ok",
    endereco: {
      rua: (corpo.logradouro ?? "").trim(),
      bairro: (corpo.bairro ?? "").trim(),
      cidade: (corpo.localidade ?? "").trim(),
      estado: (corpo.uf ?? "").trim().toUpperCase(),
    },
  };
}

/**
 * Endereco do formulario depois do CEP: preenche rua, bairro, cidade e estado com o que veio (o que veio vazio nao
 * apaga o que o cliente ja digitou). Numero e complemento ficam como estavam.
 */
export function preencherComCep<T extends EnderecoDoCep>(atual: T, doCep: EnderecoDoCep): T {
  return {
    ...atual,
    rua: doCep.rua || atual.rua,
    bairro: doCep.bairro || atual.bairro,
    cidade: doCep.cidade || atual.cidade,
    estado: doCep.estado || atual.estado,
  };
}
