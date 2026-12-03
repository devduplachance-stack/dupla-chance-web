import { describe, expect, it } from "vitest";
import { chaveDia, separarHoje } from "./dias";

// 03/12/2026 10:00 em Brasilia (13:00 UTC).
const agora = new Date("2026-12-03T13:00:00Z");

describe("chaveDia", () => {
  it("usa o dia de Brasilia, nao o UTC", () => {
    // 02:00 UTC do dia 4 ainda e 23:00 do dia 3 em Brasilia.
    expect(chaveDia("2026-12-04T02:00:00Z")).toBe("2026-12-03");
    expect(chaveDia("2026-12-04T19:00:00Z")).toBe("2026-12-04");
  });
});

describe("separarHoje", () => {
  it("separa os jogos de hoje (Brasilia) dos proximos, mantendo a ordem", () => {
    const jogos = [
      { jogo: "a", inicio: "2026-12-04T19:00:00Z" },
      { jogo: "b", inicio: "2026-12-03T22:00:00Z" },
      { jogo: "c", inicio: "2026-12-04T01:30:00Z" }, // 22:30 do dia 3 em Brasilia
      { jogo: "d", inicio: "2026-12-05T19:00:00Z" },
    ];
    const { hoje, proximos } = separarHoje(jogos, agora);
    expect(hoje.map((j) => j.jogo)).toEqual(["b", "c"]);
    expect(proximos.map((j) => j.jogo)).toEqual(["a", "d"]);
  });

  it("sem jogo hoje, tudo vai para proximos", () => {
    const { hoje, proximos } = separarHoje([{ inicio: "2026-12-06T19:00:00Z" }], agora);
    expect(hoje).toEqual([]);
    expect(proximos).toHaveLength(1);
  });
});
