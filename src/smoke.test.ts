import { describe, expect, it } from "vitest";

// Placeholder so the test pipeline runs before the engine exists. Removed in T2.2.
describe("smoke", () => {
  it("runs the test pipeline", () => {
    expect(1 + 1).toBe(2);
  });
});
