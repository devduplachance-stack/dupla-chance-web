import { describe, expect, it } from "vitest";
import { criarLeitorSse, lerBilheteLiquidado } from "./tempo-real";

describe("criarLeitorSse", () => {
  it("le eventos completos e ignora comentarios", () => {
    const ler = criarLeitorSse();
    expect(ler(': conectado\n\nevent: bilhete\ndata: {"a":1}\n\n: ping\n\n')).toEqual([
      { evento: "bilhete", dados: '{"a":1}' },
    ]);
  });

  it("junta pedacos cortados no meio da linha e do evento", () => {
    const ler = criarLeitorSse();
    expect(ler("event: bil")).toEqual([]);
    expect(ler('hete\ndata: {"x"')).toEqual([]);
    expect(ler(":2}\n")).toEqual([]);
    expect(ler("\n")).toEqual([{ evento: "bilhete", dados: '{"x":2}' }]);
  });

  it("aceita CRLF e varios eventos num pedaco", () => {
    const ler = criarLeitorSse();
    expect(ler("event: a\r\ndata: 1\r\n\r\nevent: b\r\ndata: 2\r\n\r\n")).toEqual([
      { evento: "a", dados: "1" },
      { evento: "b", dados: "2" },
    ]);
  });
});

describe("lerBilheteLiquidado", () => {
  it("le o evento da API", () => {
    expect(lerBilheteLiquidado('{"bilheteId":"b1","status":"Ganho","valorPago":185,"saldo":585.5}')).toEqual({
      bilheteId: "b1",
      status: "Ganho",
      valorPago: 185,
      saldo: 585.5,
    });
  });

  it("JSON invalido ou incompleto: null", () => {
    expect(lerBilheteLiquidado("{")).toBeNull();
    expect(lerBilheteLiquidado('{"bilheteId":"b1"}')).toBeNull();
  });
});
