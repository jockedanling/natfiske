import { describe, expect, it } from "vitest";
import {
  PROGRESS_KEY,
  emptyProgress,
  isUnlocked,
  loadProgress,
  mergeLevelResult,
  resetProgress,
  saveLevelResult,
  type Progress,
  type ProgressStorage,
} from "./progress.ts";
import type { Level } from "./schema.ts";
import type { LevelResult } from "./scoring.ts";

/** In-memory stand-in for localStorage. */
class FakeStorage implements ProgressStorage {
  readonly data = new Map<string, string>();
  getItem(key: string) {
    return this.data.get(key) ?? null;
  }
  setItem(key: string, value: string) {
    this.data.set(key, value);
  }
}

/** Storage that throws on every call, like Safari with storage blocked. */
const throwingStorage: ProgressStorage = {
  getItem: () => {
    throw new DOMException("blocked", "SecurityError");
  },
  setItem: () => {
    throw new DOMException("full", "QuotaExceededError");
  },
};

const result = (
  levelId: string,
  points: number,
  stars: LevelResult["stars"],
): LevelResult => ({
  levelId,
  points,
  maxPoints: 1000,
  stars,
});

const storedProgress = (storage: FakeStorage): unknown =>
  JSON.parse(storage.getItem(PROGRESS_KEY) ?? "null");

describe("loadProgress", () => {
  it("returns empty progress when nothing is saved", () => {
    expect(loadProgress(new FakeStorage())).toEqual(emptyProgress());
  });

  it("returns empty progress without storage", () => {
    expect(loadProgress(undefined)).toEqual(emptyProgress());
  });

  it("reads valid saved progress", () => {
    const storage = new FakeStorage();
    const saved: Progress = {
      version: 1,
      levels: { "level-1": { bestPoints: 900, stars: 2 } },
    };
    storage.setItem(PROGRESS_KEY, JSON.stringify(saved));
    expect(loadProgress(storage)).toEqual(saved);
  });

  it.each([
    ["broken JSON", "{not json"],
    ["wrong version", JSON.stringify({ version: 2, levels: {} })],
    [
      "wrong shape",
      JSON.stringify({
        version: 1,
        levels: { "level-1": { bestPoints: "lots" } },
      }),
    ],
    [
      "impossible stars",
      JSON.stringify({
        version: 1,
        levels: { "level-1": { bestPoints: 1, stars: 4 } },
      }),
    ],
    [
      "negative points",
      JSON.stringify({
        version: 1,
        levels: { "level-1": { bestPoints: -5, stars: 0 } },
      }),
    ],
    ["null", "null"],
  ])("resets on %s", (_name, raw) => {
    const storage = new FakeStorage();
    storage.setItem(PROGRESS_KEY, raw);
    expect(loadProgress(storage)).toEqual(emptyProgress());
  });

  it("returns empty progress when storage throws", () => {
    expect(loadProgress(throwingStorage)).toEqual(emptyProgress());
  });
});

describe("mergeLevelResult", () => {
  it("adds a first result", () => {
    expect(
      mergeLevelResult(emptyProgress(), result("level-1", 700, 2)).levels,
    ).toEqual({
      "level-1": { bestPoints: 700, stars: 2 },
    });
  });

  it("keeps the better points and stars separately", () => {
    let progress = mergeLevelResult(emptyProgress(), result("level-1", 700, 2));
    progress = mergeLevelResult(progress, result("level-1", 650, 1));
    expect(progress.levels["level-1"]).toEqual({ bestPoints: 700, stars: 2 });
    progress = mergeLevelResult(progress, result("level-1", 950, 3));
    expect(progress.levels["level-1"]).toEqual({ bestPoints: 950, stars: 3 });
  });

  it("does not change other levels or the input", () => {
    const before: Progress = {
      version: 1,
      levels: { "level-1": { bestPoints: 500, stars: 1 } },
    };
    const after = mergeLevelResult(before, result("level-2", 800, 2));
    expect(after.levels["level-1"]).toEqual({ bestPoints: 500, stars: 1 });
    expect(before.levels["level-2"]).toBeUndefined();
  });
});

describe("saveLevelResult", () => {
  it("saves and survives a reload", () => {
    const storage = new FakeStorage();
    const saved = saveLevelResult(
      storage,
      emptyProgress(),
      result("level-1", 800, 2),
    );
    expect(loadProgress(storage)).toEqual(saved);
  });

  it("does not overwrite a better saved result", () => {
    const storage = new FakeStorage();
    const first = saveLevelResult(
      storage,
      emptyProgress(),
      result("level-1", 900, 3),
    );
    saveLevelResult(storage, first, result("level-1", 400, 0));
    expect(storedProgress(storage)).toEqual({
      version: 1,
      levels: { "level-1": { bestPoints: 900, stars: 3 } },
    });
  });

  it("overwrites corrupt data on the next save", () => {
    const storage = new FakeStorage();
    storage.setItem(PROGRESS_KEY, "{broken");
    saveLevelResult(storage, loadProgress(storage), result("level-1", 600, 1));
    expect(loadProgress(storage).levels["level-1"]).toEqual({
      bestPoints: 600,
      stars: 1,
    });
  });

  it("keeps progress in memory when storage throws", () => {
    const next = saveLevelResult(
      throwingStorage,
      emptyProgress(),
      result("level-1", 800, 2),
    );
    expect(next.levels["level-1"]).toEqual({ bestPoints: 800, stars: 2 });
  });

  it("works without storage", () => {
    expect(
      saveLevelResult(undefined, emptyProgress(), result("level-1", 1, 0))
        .levels,
    ).toHaveProperty("level-1");
  });
});

describe("resetProgress", () => {
  it("clears saved progress", () => {
    const storage = new FakeStorage();
    saveLevelResult(storage, emptyProgress(), result("level-1", 800, 2));
    expect(resetProgress(storage)).toEqual(emptyProgress());
    expect(loadProgress(storage)).toEqual(emptyProgress());
  });

  it("does not throw when storage throws", () => {
    expect(resetProgress(throwingStorage)).toEqual(emptyProgress());
  });
});

describe("isUnlocked", () => {
  const level = (order: number): Level => ({
    id: `level-${order}`,
    order,
    title: "T",
    description: "D",
    emails: [],
  });
  const levels = [level(1), level(2), level(3)];
  const withStars = (
    stars: Record<string, LevelResult["stars"]>,
  ): Progress => ({
    version: 1,
    levels: Object.fromEntries(
      Object.entries(stars).map(([id, s]) => [
        id,
        { bestPoints: 100, stars: s },
      ]),
    ),
  });

  it("always unlocks level 1", () => {
    expect(isUnlocked(emptyProgress(), levels, "level-1")).toBe(true);
  });

  it("locks level 2 until level 1 has a star", () => {
    expect(isUnlocked(emptyProgress(), levels, "level-2")).toBe(false);
    expect(isUnlocked(withStars({ "level-1": 0 }), levels, "level-2")).toBe(
      false,
    );
    expect(isUnlocked(withStars({ "level-1": 1 }), levels, "level-2")).toBe(
      true,
    );
  });

  it("only looks at the level directly before", () => {
    expect(isUnlocked(withStars({ "level-1": 3 }), levels, "level-3")).toBe(
      false,
    );
    expect(isUnlocked(withStars({ "level-2": 1 }), levels, "level-3")).toBe(
      true,
    );
  });

  it("locks unknown levels", () => {
    expect(isUnlocked(withStars({ "level-1": 3 }), levels, "level-9")).toBe(
      false,
    );
  });

  it("does not depend on the order of the levels array", () => {
    expect(
      isUnlocked(
        withStars({ "level-1": 1 }),
        [level(3), level(1), level(2)],
        "level-2",
      ),
    ).toBe(true);
  });
});
