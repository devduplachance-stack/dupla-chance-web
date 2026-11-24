import { describe, expect, it } from "vitest";
import { formatarData, formatarDataHora, mascararCpf } from "./formatos";

describe("formatarData (data sem hora)", () => {
  it("formata AAAA-MM-DD como DD/MM/AAAA sem deslocar o dia pelo fuso", () => {
    expect(formatarData("1990-05-10")).toBe("10/05/1990");
    expect(formatarData("2000-01-01")).toBe("01/01/2000");
  });

  it.each(["", "10/05/1990", "1990-5-10", "1990-05-10T00:00:00Z"])("formato inesperado (%j) vira traco", (data) => {
    expect(formatarData(data)).toBe("–");
  });
});

describe("mascararCpf", () => {
  it("formata os 11 digitos da API como 000.000.000-00", () => {
    expect(mascararCpf("52998224725")).toBe("529.982.247-25");
  });

  it("CPF ja mascarado sai igual", () => {
    expect(mascararCpf("529.982.247-25")).toBe("529.982.247-25");
  });

  it("preserva zeros a esquerda", () => {
    expect(mascararCpf("01234567890")).toBe("012.345.678-90");
  });

  it.each(["", "123", "529982247251"])("sem 11 digitos (%j) volta como veio", (cpf) => {
    expect(mascararCpf(cpf)).toBe(cpf);
  });
});

describe("formatarDataHora", () => {
  it("mostra o instante no horario de Brasilia (UTC-3)", () => {
    expect(formatarDataHora("2026-11-24T13:35:34.7435567+00:00")).toBe("24/11/2026 10:35");
  });

  it("instante UTC perto da meia-noite cai no dia anterior em Brasilia", () => {
    expect(formatarDataHora("2026-11-25T01:30:00Z")).toBe("24/11/2026 22:30");
  });

  it("respeita o offset que vier no texto", () => {
    expect(formatarDataHora("2026-11-24T10:35:00-03:00")).toBe("24/11/2026 10:35");
  });

  it("data invalida vira traco", () => {
    expect(formatarDataHora("nao-e-data")).toBe("–");
  });
});
