import { beforeEach, describe, expect, it } from "vitest";
import { montarAposta } from "@/features/bilhete/api";
import {
  assinaturaEnvio,
  jogosRepetidos,
  mensagemJogoRepetido,
  oddTotalDasPernas,
  pernasDoBilhete,
  produtoIngenuo,
  tipoAutomatico,
  turbinadaDoBilhete,
  useBilhete,
  type PrecoVigente,
  type SelecaoBilhete,
} from "./bilhete";

const bilhete = () => useBilhete.getState();

function selecao(selecao: string, mercado: string, odd: number, jogo = mercado.split(":")[0]): SelecaoBilhete {
  return {
    jogo,
    mercado,
    selecao,
    odd,
    versao: 1,
    descricaoJogo: jogo,
    nomeMercado: mercado,
    rotulo: selecao,
  };
}

const flaCasa = selecao("fla-cor:1x2:casa", "fla-cor:1x2", 1.85);
const flaEmpate = selecao("fla-cor:1x2:empate", "fla-cor:1x2", 3.4);
const flaAmbasSim = selecao("fla-cor:ambas_marcam:sim", "fla-cor:ambas_marcam", 1.9);
const palFora = selecao("pal-sao:1x2:fora", "pal-sao:1x2", 3.6);

describe("store do bilhete", () => {
  beforeEach(() => bilhete().limpar());

  it("comeca vazio, sem tipo no estado (Simples/Multipla deriva das pernas)", () => {
    expect(bilhete().selecoes).toEqual([]);
    expect("tipo" in bilhete()).toBe(false);
    expect("alternarTipo" in bilhete()).toBe(false);
    expect(tipoAutomatico(pernasDoBilhete(bilhete().selecoes))).toBe("Simples");
  });

  it("adiciona selecoes de mercados diferentes", () => {
    bilhete().adicionar(flaCasa);
    bilhete().adicionar(palFora);

    expect(bilhete().selecoes.map((s) => s.selecao)).toEqual(["fla-cor:1x2:casa", "pal-sao:1x2:fora"]);
  });

  it("trocar a selecao no mesmo mercado substitui a anterior", () => {
    bilhete().adicionar(flaCasa);
    bilhete().adicionar(palFora);

    bilhete().adicionar(flaEmpate);

    expect(bilhete().selecoes.map((s) => s.selecao)).toEqual(["pal-sao:1x2:fora", "fla-cor:1x2:empate"]);
  });

  it("mercados diferentes do mesmo jogo convivem no store (a regra de multipla e da casa)", () => {
    bilhete().adicionar(flaCasa);
    bilhete().adicionar(flaAmbasSim);

    expect(bilhete().selecoes).toHaveLength(2);
  });

  it("remove pela selecao", () => {
    bilhete().adicionar(flaCasa);
    bilhete().adicionar(palFora);

    bilhete().remover("fla-cor:1x2:casa");

    expect(bilhete().selecoes.map((s) => s.selecao)).toEqual(["pal-sao:1x2:fora"]);
  });

  it("remover selecao que nao esta no bilhete nao faz nada", () => {
    bilhete().adicionar(flaCasa);

    bilhete().remover("nao-existe");

    expect(bilhete().selecoes).toHaveLength(1);
  });

  it("alternarSelecao adiciona e, na segunda vez, remove", () => {
    bilhete().alternarSelecao(flaCasa);
    expect(bilhete().selecoes).toHaveLength(1);

    bilhete().alternarSelecao(flaCasa);
    expect(bilhete().selecoes).toHaveLength(0);
  });

  it("alternarSelecao com outra selecao do mesmo mercado troca, nao remove", () => {
    bilhete().alternarSelecao(flaCasa);

    bilhete().alternarSelecao(flaEmpate);

    expect(bilhete().selecoes.map((s) => s.selecao)).toEqual(["fla-cor:1x2:empate"]);
  });

  it("limpar zera selecoes e o Criar aposta", () => {
    bilhete().adicionar(flaCasa);
    bilhete().definirCriarAposta("fla-cor", true);

    bilhete().limpar();

    expect(bilhete().selecoes).toEqual([]);
    expect(bilhete().criarAposta).toEqual({});
  });

  describe("atualizarOdds (depois de um 'odd mudou')", () => {
    const precos = (entradas: [string, PrecoVigente][]) => new Map(entradas);

    it("troca a odd e a versao e devolve o que mudou", () => {
      bilhete().adicionar(flaCasa);
      bilhete().adicionar(palFora);

      const alteradas = bilhete().atualizarOdds(
        precos([
          ["fla-cor:1x2:casa", { odd: 1.75, versao: 2 }],
          ["pal-sao:1x2:fora", { odd: 3.6, versao: 1 }],
        ]),
      );

      expect(alteradas).toEqual([{ selecao: "fla-cor:1x2:casa", rotulo: "fla-cor:1x2:casa", de: 1.85, para: 1.75 }]);
      expect(bilhete().selecoes.find((s) => s.selecao === "fla-cor:1x2:casa")).toMatchObject({ odd: 1.75, versao: 2 });
      expect(bilhete().selecoes).toHaveLength(2);
    });

    it("selecao sem preco vigente sai do bilhete", () => {
      bilhete().adicionar(flaCasa);
      bilhete().adicionar(palFora);

      const alteradas = bilhete().atualizarOdds(precos([["pal-sao:1x2:fora", { odd: 3.6, versao: 1 }]]));

      expect(alteradas).toEqual([{ selecao: "fla-cor:1x2:casa", rotulo: "fla-cor:1x2:casa", de: 1.85, para: null }]);
      expect(bilhete().selecoes.map((s) => s.selecao)).toEqual(["pal-sao:1x2:fora"]);
    });

    it("sem mudanca de preco nao muda nada", () => {
      bilhete().adicionar(flaCasa);

      expect(bilhete().atualizarOdds(precos([["fla-cor:1x2:casa", { odd: 1.85, versao: 1 }]]))).toEqual([]);
      expect(bilhete().selecoes).toEqual([flaCasa]);
    });
  });
});

describe("aplicarPreco (tempo real)", () => {
  beforeEach(() => useBilhete.getState().limpar());

  it("troca odd e versao da selecao que esta no bilhete e ignora as outras", () => {
    useBilhete.getState().adicionar(selecao("j1:1x2:casa", "j1:1x2", 1.85));
    useBilhete.getState().adicionar(selecao("j2:1x2:fora", "j2:1x2", 3.1));

    useBilhete.getState().aplicarPreco("j1:1x2:casa", 2.05, 7);
    useBilhete.getState().aplicarPreco("j9:1x2:casa", 9.9, 1);

    const [a, b] = useBilhete.getState().selecoes;
    expect([a.odd, a.versao]).toEqual([2.05, 7]);
    expect(b.odd).toBe(3.1);
  });

  it("sem odd (suspensa/removida) nao mexe: o aceite recusa e a tela explica", () => {
    useBilhete.getState().adicionar(selecao("j1:1x2:casa", "j1:1x2", 1.85));
    const antes = useBilhete.getState().selecoes;

    useBilhete.getState().aplicarPreco("j1:1x2:casa", null, 8);

    expect(useBilhete.getState().selecoes).toBe(antes);
  });
});

describe("regra uma selecao por jogo (multipla padrao)", () => {
  it("aponta o jogo com 2+ selecoes e quantas", () => {
    expect(jogosRepetidos([flaCasa, flaAmbasSim, palFora])).toEqual([{ jogo: "fla-cor", descricaoJogo: "fla-cor", quantidade: 2 }]);
  });

  it("jogos diferentes nao repetem", () => {
    expect(jogosRepetidos([flaCasa, palFora])).toEqual([]);
  });

  it("mensagem clara, no mesmo texto do motivo da casa", () => {
    expect(mensagemJogoRepetido({ jogo: "fla-cor", descricaoJogo: "Flamengo x Corinthians", quantidade: 2 })).toBe(
      "Uma perna por jogo: Flamengo x Corinthians aparece 2 vezes no bilhete. Remova uma ou ligue o Criar aposta nesse jogo para combinar as seleções.",
    );
  });
});

describe("bilhete de pernas (simples + blocos same-game)", () => {
  beforeEach(() => bilhete().limpar());

  const sg = (s: SelecaoBilhete): SelecaoBilhete => ({ ...s, sameGame: true });

  it("Criar aposta OFF: cada clique e uma perna simples", () => {
    bilhete().alternarSelecao(flaCasa);
    bilhete().alternarSelecao(palFora);
    const pernas = pernasDoBilhete(bilhete().selecoes);
    expect(pernas.map((p) => p.tipo)).toEqual(["simples", "simples"]);
    expect(tipoAutomatico(pernas)).toBe("Multipla");
  });

  it("Criar aposta ON no jogo: os cliques desse jogo montam UM bloco same-game (uma perna)", () => {
    bilhete().definirCriarAposta("fla-cor", true);
    bilhete().alternarSelecao(flaCasa);
    bilhete().alternarSelecao(flaAmbasSim);
    const pernas = pernasDoBilhete(bilhete().selecoes);
    expect(pernas).toHaveLength(1);
    expect(pernas[0].tipo).toBe("sameGame");
    expect(tipoAutomatico(pernas)).toBe("Simples");
    expect(jogosRepetidos(bilhete().selecoes)).toEqual([]);
  });

  it("ligar o Criar aposta traz a selecao simples do jogo para o bloco", () => {
    bilhete().alternarSelecao(flaCasa);
    bilhete().definirCriarAposta("fla-cor", true);
    bilhete().alternarSelecao(flaAmbasSim);
    expect(bilhete().selecoes.every((s) => s.sameGame)).toBe(true);
  });

  it("bloco com uma selecao so vale como simples; simples + bloco do mesmo jogo repete", () => {
    expect(pernasDoBilhete([sg(flaCasa)]).map((p) => p.tipo)).toEqual(["simples"]);
    const pernas = pernasDoBilhete([sg(flaCasa), palFora, sg(flaAmbasSim)]);
    expect(pernas.map((p) => [p.tipo, p.jogo])).toEqual([
      ["sameGame", "fla-cor"],
      ["simples", "pal-sao"],
    ]);
    expect(jogosRepetidos([sg(flaCasa), sg(flaAmbasSim), { ...flaCasa, selecao: "fla-cor:1x2:fora", mercado: "fla-cor:dc" }])).toHaveLength(1);
  });

  it("odd total = produto das pernas com o bloco na odd combinada; sem cotacao do bloco, sem odd total", () => {
    const pernas = pernasDoBilhete([sg(flaCasa), sg(flaAmbasSim), palFora]);
    expect(oddTotalDasPernas(pernas, new Map([["fla-cor", 3.1]]))).toBeCloseTo(3.1 * palFora.odd, 10);
    expect(oddTotalDasPernas(pernas, new Map())).toBeNull();
    expect(produtoIngenuo([flaCasa, flaAmbasSim])).toBeCloseTo(flaCasa.odd * flaAmbasSim.odd, 10);
  });

  it("com o Criar aposta ligado, a Dupla chance entra no bloco same-game do jogo", () => {
    const dc = selecao("fla-cor:dupla_chance:1x", "fla-cor:dupla_chance", 1.3);
    bilhete().definirCriarAposta("fla-cor", true);
    bilhete().alternarSelecao(flaAmbasSim);
    bilhete().alternarSelecao(dc);
    const pernas = pernasDoBilhete(bilhete().selecoes);
    expect(pernas).toHaveLength(1);
    expect(pernas[0].tipo).toBe("sameGame");
  });

  describe("Oferta da casa (Odd Turbinada / aposta sugerida)", () => {
    const oferta = { id: "tb-1", oddBloco: 6.5, oddBlocoOriginal: 5.65 };
    const pernas = () => [flaCasa, flaAmbasSim].map((s) => ({ ...s, sameGame: true, turbinada: oferta }));

    it("adicionarTurbinada troca o bilhete pelo bloco same-game da oferta, com o Criar aposta ligado no jogo", () => {
      bilhete().adicionar(palFora);
      bilhete().adicionarTurbinada(pernas());
      expect(bilhete().selecoes.map((s) => [s.selecao, s.odd, s.sameGame])).toEqual([
        [flaCasa.selecao, 1.85, true],
        [flaAmbasSim.selecao, 1.9, true],
      ]);
      expect(bilhete().criarAposta).toEqual({ "fla-cor": true });
      expect(turbinadaDoBilhete(bilhete().selecoes)).toBe("tb-1");
      expect(pernasDoBilhete(bilhete().selecoes)).toHaveLength(1);
    });

    it("adicionar outra selecao ou remover uma perna desfaz a oferta (o bloco volta a ser cotado pela casa)", () => {
      bilhete().adicionarTurbinada(pernas());
      bilhete().adicionar(palFora);
      expect(turbinadaDoBilhete(bilhete().selecoes)).toBeNull();
      expect(bilhete().selecoes.some((s) => s.turbinada)).toBe(false);

      bilhete().adicionarTurbinada(pernas());
      bilhete().remover(flaAmbasSim.selecao);
      expect(bilhete().selecoes).toEqual([{ ...flaCasa, sameGame: true }]);
    });

    it("preco do book igual nao desfaz; preco novo desfaz a oferta", () => {
      bilhete().adicionarTurbinada(pernas());
      bilhete().aplicarPreco(flaCasa.selecao, 1.85, 1);
      expect(turbinadaDoBilhete(bilhete().selecoes)).toBe("tb-1");

      bilhete().aplicarPreco(flaCasa.selecao, 1.8, 2);
      expect(bilhete().selecoes.map((s) => [s.odd, s.turbinada])).toEqual([
        [1.8, undefined],
        [1.9, undefined],
      ]);
    });

    it("atualizarOdds (depois de odd mudou) desfaz a oferta", () => {
      bilhete().adicionarTurbinada(pernas());
      const precos = new Map<string, PrecoVigente>([
        [flaCasa.selecao, { odd: 1.85, versao: 1 }],
        [flaAmbasSim.selecao, { odd: 1.9, versao: 1 }],
      ]);
      bilhete().atualizarOdds(precos);
      expect(turbinadaDoBilhete(bilhete().selecoes)).toBeNull();
      expect(bilhete().selecoes.every((s) => s.sameGame)).toBe(true);
    });
  });
});

describe("idempotencia do envio (requestId por tentativa)", () => {
  beforeEach(() => bilhete().limpar());
  let n = 0;
  const gerar = () => `id-${++n}`;
  const envio = (valor = 10) =>
    assinaturaEnvio(montarAposta({ clienteId: "c-1", selecoes: bilhete().selecoes, valor, requestId: "", oddsBlocos: new Map() }));

  it("dois envios do mesmo bilhete usam o mesmo requestId (o backend devolve o mesmo bilhete)", () => {
    bilhete().adicionar(flaCasa);
    bilhete().adicionar(palFora);
    const primeiro = bilhete().requestIdPara(envio(), gerar);
    const segundo = bilhete().requestIdPara(envio(), gerar);
    expect(segundo).toBe(primeiro);
  });

  it("mudar uma selecao, a odd ou o valor gera id novo", () => {
    bilhete().adicionar(flaCasa);
    const a = bilhete().requestIdPara(envio(), gerar);
    bilhete().adicionar(flaEmpate); // troca a selecao do mesmo mercado
    const b = bilhete().requestIdPara(envio(), gerar);
    expect(b).not.toBe(a);
    const c = bilhete().requestIdPara(envio(25), gerar);
    expect(c).not.toBe(b);
    bilhete().aplicarPreco(flaEmpate.selecao, 3.5, 2);
    expect(bilhete().requestIdPara(envio(25), gerar)).not.toBe(c);
  });

  it("o bilhete aceito (limpar) descarta a tentativa: a proxima aposta igual e outra aposta", () => {
    bilhete().adicionar(flaCasa);
    const a = bilhete().requestIdPara(envio(), gerar);
    bilhete().limpar();
    bilhete().adicionar(flaCasa);
    expect(bilhete().requestIdPara(envio(), gerar)).not.toBe(a);
  });

  it("a assinatura ignora o proprio requestId", () => {
    expect(assinaturaEnvio({ valor: 10, requestId: "a" })).toBe(assinaturaEnvio({ valor: 10, requestId: "b" }));
  });
});
