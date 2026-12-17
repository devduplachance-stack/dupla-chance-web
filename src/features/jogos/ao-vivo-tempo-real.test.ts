import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

// Node, sem localStorage: um em memoria antes de importar os stores (o persist captura o storage na criacao).
vi.hoisted(() => {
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
});

import { CHAVE_AO_VIVO, contagensDosEsportes } from "@/features/vitrine/api";
import { jogoAoVivo, mercadosVisiveis, PlacarAoVivo, textoPlacar, textoRelogio } from "./ao-vivo";
import { queryDosJogos, type Jogo } from "./api";
import { apostasAbertasDoJogo } from "./apostas-no-jogo";
import { MercadosDoJogo } from "./detalhe-jogo";
import { classeSeta, setaRealce } from "./realce-odd";
import { aplicarAoVivo, fimDeJogo, lerDeltaAoVivo, type DeltaAoVivo } from "./tempo-real";

const jogo = (id: string, status = "Scheduled", aberto = true, aoVivo = status === "Live"): Jogo => ({
  jogo: id,
  mandante: "Arsenal",
  visitante: "Chelsea",
  inicio: "2026-12-15T19:45:00Z",
  status,
  esporte: "futebol",
  mercados: [
    {
      mercado: `${id}:1x2`,
      nome: "Resultado final",
      aberto,
      aoVivo,
      selecoes: [
        { selecao: `${id}:1x2:casa`, rotulo: "Arsenal", odd: 1.85, estado: aberto ? "Open" : "Suspended", versao: 1 },
        { selecao: `${id}:1x2:empate`, rotulo: "Empate", odd: 3.4, estado: aberto ? "Open" : "Suspended", versao: 1 },
        { selecao: `${id}:1x2:fora`, rotulo: "Chelsea", odd: 4.5, estado: aberto ? "Open" : "Suspended", versao: 1 },
      ],
    },
  ],
});

const gol: DeltaAoVivo = {
  jogo: "j1",
  status: "live",
  placarCasa: 1,
  placarFora: 0,
  minuto: 38,
  segundosJogados: 2250,
  relogioRodando: true,
  suspenso: true,
};

describe("evento aovivo do SSE", () => {
  it("le o formato da API e recusa o que nao tem o formato", () => {
    expect(lerDeltaAoVivo(JSON.stringify(gol))).toEqual(gol);
    expect(lerDeltaAoVivo(JSON.stringify({ ...gol, placarCasa: null, minuto: null }))).not.toBeNull();
    expect(lerDeltaAoVivo(JSON.stringify({ ...gol, jogo: 1 }))).toBeNull();
    expect(lerDeltaAoVivo(JSON.stringify({ ...gol, suspenso: undefined }))).toBeNull();
    expect(lerDeltaAoVivo("nao e json")).toBeNull();
  });

  it("pre-jogo -> ao vivo: o primeiro placar marca o jogo Live e poe placar e relogio", () => {
    const lista = [jogo("j1"), jogo("j2")];
    const r = aplicarAoVivo(lista, gol);

    expect(r[0].status).toBe("Live");
    expect(r[0].aoVivo).toEqual({
      placarCasa: 1,
      placarFora: 0,
      minuto: 38,
      segundosJogados: 2250,
      relogioRodando: true,
      suspenso: true,
    });
    expect(r[1]).toBe(lista[1]);
    expect(lista[0].aoVivo).toBeUndefined(); // nao muta o cache antigo
  });

  it("estado igual, jogo desconhecido ou fim de jogo devolvem a mesma lista", () => {
    const lista = aplicarAoVivo([jogo("j1")], gol);
    expect(aplicarAoVivo(lista, gol)).toBe(lista);
    expect(aplicarAoVivo(lista, { ...gol, jogo: "x" })).toBe(lista);
    expect(aplicarAoVivo(lista, { ...gol, status: "settled", placarCasa: 2 })).toBe(lista);
    expect(fimDeJogo({ status: "settled" })).toBe(true);
    expect(fimDeJogo({ status: "cancelled" })).toBe(true);
    expect(fimDeJogo({ status: "live" })).toBe(false);
  });
});

describe("placar e relogio", () => {
  it("placar so com os dois lados", () => {
    expect(textoPlacar({ placarCasa: 2, placarFora: 1 })).toBe("2 – 1");
    expect(textoPlacar({ placarCasa: null, placarFora: 1 })).toBeNull();
    expect(textoPlacar(null)).toBeNull();
  });

  it("relogio: minuto em curso rodando, minutos completos e pausado parado", () => {
    expect(textoRelogio(2250, true)).toBe("38'");
    expect(textoRelogio(0, true)).toBe("1'");
    expect(textoRelogio(2700, false)).toBe("45' · pausado");
    expect(textoRelogio(null, true)).toBeNull();
  });

  it("Live e Suspended contam como ao vivo", () => {
    expect(jogoAoVivo({ status: "Live" })).toBe(true);
    expect(jogoAoVivo({ status: "Suspended" })).toBe(true);
    expect(jogoAoVivo({ status: "Scheduled" })).toBe(false);
  });

  it("PlacarAoVivo mostra placar e minuto (minuto so com relogio)", () => {
    const aoVivo = { placarCasa: 1, placarFora: 0, segundosJogados: 2250, relogioRodando: true, suspenso: false };
    const html = renderToStaticMarkup(createElement(PlacarAoVivo, { aoVivo, comRelogio: true }));
    expect(html).toContain("1 – 0");
    expect(html).toContain("38&#x27;");
    expect(renderToStaticMarkup(createElement(PlacarAoVivo, { aoVivo, comRelogio: false }))).not.toContain("38");
    expect(renderToStaticMarkup(createElement(PlacarAoVivo, { aoVivo: null, comRelogio: true }))).toBe("");
  });
});

describe("mercado suspenso no ao vivo", () => {
  const render = (j: Jogo) =>
    renderToStaticMarkup(
      createElement(MercadosDoJogo, {
        jogo: j,
        bloqueada: false,
        categoria: "todos",
        onCategoria: () => {},
        criarAposta: false,
        onCriarAposta: null,
      }),
    );

  it("fica na tela, cinza, com o selo Suspenso e as odds sem clique", () => {
    const html = render(jogo("j1", "Live", false));
    expect(html).toContain("Resultado final");
    expect(html).toContain(">Suspenso<");
    const botoes = [...html.matchAll(/<button[^>]*title="[^"]*· Resultado final"[^>]*>/g)].map((m) => m[0]);
    expect(botoes).toHaveLength(3);
    expect(botoes.every((b) => / disabled=""/.test(b))).toBe(true);
  });

  it("aberto, as odds sao clicaveis; pre-jogo fechado continua 'Fechado'", () => {
    const aberto = [
      ...render(jogo("j1", "Live", true)).matchAll(/<button[^>]*title="[^"]*· Resultado final"[^>]*>/g),
    ].map((m) => m[0]);
    expect(aberto.some((b) => / disabled=""/.test(b))).toBe(false);
    expect(render(jogo("j1", "Scheduled", false))).toContain(">Fechado<");
  });
});

describe("mercados so pre-jogo no ao vivo", () => {
  /** Jogo com o 1x2 dado + escanteios pre-jogo (fechado ao vivo, sem versao ao vivo). */
  const comEscanteios = (j: Jogo, escanteiosAberto = false): Jogo => ({
    ...j,
    mercados: [
      ...j.mercados,
      {
        mercado: `${j.jogo}:total_escanteios_9.5`,
        nome: "Total de escanteios",
        aberto: escanteiosAberto,
        aoVivo: false,
        selecoes: [
          {
            selecao: `${j.jogo}:total_escanteios_9.5:mais`,
            rotulo: "Mais de 9.5",
            odd: 1.9,
            estado: "Open",
            versao: 1,
          },
        ],
      },
    ],
  });
  const render = (j: Jogo) =>
    renderToStaticMarkup(
      createElement(MercadosDoJogo, {
        jogo: j,
        bloqueada: false,
        categoria: "todos",
        onCategoria: () => {},
        criarAposta: false,
        onCriarAposta: null,
      }),
    );

  it("ao vivo: o pre-jogo fechado some; o ao vivo suspenso fica com o selo Suspenso", () => {
    const j = comEscanteios(jogo("j1", "Live", false, true));
    expect(mercadosVisiveis(j).mercados.map((m) => m.nome)).toEqual(["Resultado final"]);
    const html = render(j);
    expect(html).not.toContain("Total de escanteios");
    expect(html).toContain("Resultado final");
    expect(html).toContain(">Suspenso<");
  });

  it("pre-jogo: tudo aparece (nada escondido, mesma referencia)", () => {
    const j = comEscanteios(jogo("j1", "Scheduled", true));
    expect(mercadosVisiveis(j)).toBe(j);
    expect(render(j)).toContain("Total de escanteios");
  });

  it("ao vivo sem nada escondido devolve o mesmo jogo; mercado aberto sem a flag continua (o book manda)", () => {
    const vivo = jogo("j1", "Live", true, true);
    expect(mercadosVisiveis(vivo)).toBe(vivo);
    expect(mercadosVisiveis(comEscanteios(vivo, true)).mercados).toHaveLength(2);
  });

  it("ao vivo so com mercados pre-jogo: aviso de que nao ha mercado ao vivo agora", () => {
    const j = {
      ...comEscanteios(jogo("j1", "Live", false, true)),
      mercados: comEscanteios(jogo("j1")).mercados.slice(1),
    };
    expect(render(j)).toContain("Nenhum mercado ao vivo neste jogo agora.");
  });
});

describe("indicador de odd subindo/descendo", () => {
  it("seta e cor pela direcao", () => {
    expect([setaRealce("sobe"), classeSeta("sobe")]).toEqual(["▲", "text-ok-fg"]);
    expect([setaRealce("desce"), classeSeta("desce")]).toEqual(["▼", "text-bad-fg"]);
    expect([setaRealce(null), classeSeta(null)]).toEqual(["", ""]);
  });
});

describe("menu e lista ao vivo", () => {
  it("contagens somam os jogos ao vivo de todos os esportes no item Ao vivo", () => {
    const c = contagensDosEsportes([
      { esporte: "futebol", quantidade: 40, aoVivo: 3 },
      { esporte: "basquete", quantidade: 5, aoVivo: 1 },
      { esporte: "tenis", quantidade: 0 },
    ]);
    expect(c).toEqual({ futebol: 40, basquete: 5, tenis: 0, [CHAVE_AO_VIVO]: 4 });
  });

  it("a lista ao vivo pede so os jogos em andamento", () => {
    expect(queryDosJogos({ aoVivo: true })).toBe("?aoVivo=true");
    expect(queryDosJogos({ esporte: "futebol" })).toBe("?esporte=futebol");
  });

  it("cashout ao vivo: as apostas abertas com selecao do jogo", () => {
    const b = (id: string, status: string, jogos: string[]) => ({
      id,
      status,
      selecoes: jogos.map((jogo) => ({ jogo })),
    });
    const lista = [
      b("1", "Aberto", ["j1"]),
      b("2", "Aberto", ["j2", "j1"]),
      b("3", "Ganho", ["j1"]),
      b("4", "Aberto", ["j2"]),
    ];
    expect(apostasAbertasDoJogo(lista as never[], "j1").map((x: { id: string }) => x.id)).toEqual(["1", "2"]);
  });
});
