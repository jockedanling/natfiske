import { describe, expect, it } from "vitest";
import { content } from "./index.ts";

// Validates the real content in src/content (SPEC N6). If this fails, the
// error lists every problem with file name and path.
describe("game content", () => {
  it("passes schema and all invariants", () => {
    expect(content.levels.length).toBeGreaterThan(0);
    expect(content.world.companies.length).toBeGreaterThan(0);
  });

  it("is sorted by level order", () => {
    expect(content.levels.map((level) => level.order)).toEqual(
      content.levels.map((_, index) => index + 1),
    );
  });
});
