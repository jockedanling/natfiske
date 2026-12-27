import { z } from "zod";
import type { Level } from "./schema.ts";
import type { LevelResult, Stars } from "./scoring.ts";

// Saved progress: docs/ARCHITECTURE.md, "Tillstånd och persistens". The engine
// never touches window; App passes in localStorage (or nothing if unavailable).

export const PROGRESS_KEY = "natfiske:progress";

const starsSchema = z.union([
  z.literal(0),
  z.literal(1),
  z.literal(2),
  z.literal(3),
]);

const progressSchema = z.object({
  version: z.literal(1),
  levels: z.record(
    z.string(),
    z.object({ bestPoints: z.int().nonnegative(), stars: starsSchema }),
  ),
});

export type Progress = z.infer<typeof progressSchema>;

/** The part of the Web Storage API that progress needs; easy to fake in tests. */
export interface ProgressStorage {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
}

const maxStars = (a: Stars, b: Stars): Stars => (a >= b ? a : b);

export const emptyProgress = (): Progress => ({ version: 1, levels: {} });

/**
 * Reads saved progress. Missing, unreadable, corrupt or outdated data gives
 * empty progress instead of an error; the key is overwritten on the next save.
 */
export function loadProgress(storage: ProgressStorage | undefined): Progress {
  if (!storage) return emptyProgress();
  try {
    const raw = storage.getItem(PROGRESS_KEY);
    if (raw === null) return emptyProgress();
    const parsed = progressSchema.safeParse(JSON.parse(raw));
    return parsed.success ? parsed.data : emptyProgress();
  } catch {
    // JSON.parse failed, or storage threw (e.g. blocked in private mode).
    return emptyProgress();
  }
}

/**
 * Combines a finished level into progress: best points and stars are each kept
 * as their maximum, so a worse replay never lowers a record.
 */
export function mergeLevelResult(
  progress: Progress,
  result: LevelResult,
): Progress {
  const previous = progress.levels[result.levelId];
  const best = previous
    ? {
        bestPoints: Math.max(previous.bestPoints, result.points),
        stars: maxStars(previous.stars, result.stars),
      }
    : { bestPoints: result.points, stars: result.stars };
  return {
    ...progress,
    levels: { ...progress.levels, [result.levelId]: best },
  };
}

/** Writes progress; failures are ignored so the game keeps working unsaved. */
function writeProgress(
  storage: ProgressStorage | undefined,
  progress: Progress,
) {
  try {
    storage?.setItem(PROGRESS_KEY, JSON.stringify(progress));
  } catch {
    // Quota exceeded or storage blocked: progress still lives in memory.
  }
}

/** Merges a finished level into progress, saves it and returns the new progress. */
export function saveLevelResult(
  storage: ProgressStorage | undefined,
  progress: Progress,
  result: LevelResult,
): Progress {
  const next = mergeLevelResult(progress, result);
  writeProgress(storage, next);
  return next;
}

/** Clears all saved progress and returns empty progress. */
export function resetProgress(storage: ProgressStorage | undefined): Progress {
  const empty = emptyProgress();
  writeProgress(storage, empty);
  return empty;
}

/**
 * Level 1 is always open; level n+1 opens when level n has at least one star.
 * Unknown level ids are locked.
 */
export function isUnlocked(
  progress: Progress,
  levels: readonly Level[],
  levelId: string,
): boolean {
  const level = levels.find((candidate) => candidate.id === levelId);
  if (!level) return false;
  if (level.order === 1) return true;
  const previous = levels.find(
    (candidate) => candidate.order === level.order - 1,
  );
  return (
    previous !== undefined && (progress.levels[previous.id]?.stars ?? 0) >= 1
  );
}
