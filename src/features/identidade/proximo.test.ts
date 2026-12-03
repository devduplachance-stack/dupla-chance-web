import { describe, expect, it } from "vitest";
import { loginComRetorno, proximoSeguro } from "./proximo";

describe("proximoSeguro", () => {
  it("aceita caminho interno", () => {
    expect(proximoSeguro("/")).toBe("/");
    expect(proximoSeguro("/jogos?x=1")).toBe("/jogos?x=1");
  });

  it("recusa ausente, URL externa, //host, /\\host e o proprio /login", () => {
    for (const n of [null, undefined, "", "https://mal.com", "//mal.com", "/\\mal.com", "/login?next=/"])
      expect(proximoSeguro(n)).toBeNull();
  });
});

describe("loginComRetorno", () => {
  it("leva o caminho atual no next", () => {
    expect(loginComRetorno("/jogos")).toBe("/login?next=%2Fjogos");
    expect(loginComRetorno("/login")).toBe("/login");
  });
});
