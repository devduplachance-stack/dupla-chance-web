import { describe, expect, it } from "vitest";
import { jogoAoVivo } from "./ao-vivo";

describe("jogoAoVivo", () => {
  it("Live e Suspended do book contam como ao vivo", () => {
    expect(jogoAoVivo({ status: "Live" })).toBe(true);
    expect(jogoAoVivo({ status: "Scheduled" })).toBe(false);
    expect(jogoAoVivo({ status: "Finished" })).toBe(false);
    expect(jogoAoVivo({ status: "Suspended" })).toBe(true);
  });
});
