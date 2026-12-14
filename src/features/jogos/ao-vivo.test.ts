import { describe, expect, it } from "vitest";
import { jogoAoVivo } from "./ao-vivo";

describe("jogoAoVivo", () => {
  it("so o status Live do book conta como ao vivo", () => {
    expect(jogoAoVivo({ status: "Live" })).toBe(true);
    expect(jogoAoVivo({ status: "Scheduled" })).toBe(false);
    expect(jogoAoVivo({ status: "Finished" })).toBe(false);
  });
});
