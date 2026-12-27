import { allParts, toParts } from "./parts.ts";
import type { Email, Level, Verdict } from "./schema.ts";

// Scoring rules: docs/ARCHITECTURE.md, "Poängregler". The values are an open
// question until the T3.1 playtest; change them only together with an ADR.

export const POINTS_CORRECT_VERDICT = 100;
export const POINTS_PER_HIT = 50;
export const PENALTY_PER_FALSE_FLAG = 25;

/** Star thresholds as fractions of the level's max points, best first. */
export const STAR_THRESHOLDS = [
  { stars: 3, numerator: 9, denominator: 10 },
  { stars: 2, numerator: 7, denominator: 10 },
  { stars: 1, numerator: 5, denominator: 10 },
] as const;

export type Stars = 0 | 1 | 2 | 3;

export interface EmailResult {
  emailId: string;
  verdict: Verdict;
  correct: boolean;
  /** Clue ids the player flagged, even when the verdict was wrong. */
  hits: string[];
  /** Clue ids the player did not flag, in the email's clue order. */
  missed: string[];
  /** Part ids flagged without a clue, in reading order. */
  falseFlags: string[];
  points: number;
  maxPoints: number;
}

export interface LevelResult {
  levelId: string;
  points: number;
  maxPoints: number;
  stars: Stars;
}

export const maxPointsFor = (email: Email): number =>
  POINTS_CORRECT_VERDICT + POINTS_PER_HIT * email.clues.length;

/**
 * Scores one email from the parts the player flagged and their verdict.
 * Unknown or repeated part ids are ignored.
 */
export function scoreEmail(
  email: Email,
  flaggedPartIds: readonly string[],
  verdict: Verdict,
): EmailResult {
  const flagged = new Set(flaggedPartIds);
  const flaggedParts = allParts(toParts(email)).filter((part) =>
    flagged.has(part.id),
  );

  const hitSet = new Set(
    flaggedParts.flatMap((part) => (part.clueId ? [part.clueId] : [])),
  );
  const hits = email.clues
    .map((clue) => clue.id)
    .filter((clueId) => hitSet.has(clueId));
  const missed = email.clues
    .map((clue) => clue.id)
    .filter((clueId) => !hitSet.has(clueId));
  const falseFlags = flaggedParts
    .filter((part) => !part.clueId)
    .map((part) => part.id);

  const correct = verdict === email.verdict;
  const earned = correct
    ? POINTS_CORRECT_VERDICT + POINTS_PER_HIT * hits.length
    : 0;
  const points = Math.max(
    0,
    earned - PENALTY_PER_FALSE_FLAG * falseFlags.length,
  );

  return {
    emailId: email.id,
    verdict,
    correct,
    hits,
    missed,
    falseFlags,
    points,
    maxPoints: maxPointsFor(email),
  };
}

/** Stars for a level total, using integer maths so thresholds are exact. */
export function starsFor(points: number, maxPoints: number): Stars {
  if (maxPoints <= 0) return 0;
  const reached = STAR_THRESHOLDS.find(
    ({ numerator, denominator }) =>
      points * denominator >= maxPoints * numerator,
  );
  return reached?.stars ?? 0;
}

/**
 * Totals a level. Emails without a result count as 0 points but still add to
 * the max, so an unfinished level never earns stars it did not play for.
 */
export function scoreLevel(
  level: Level,
  results: Readonly<Record<string, EmailResult>>,
): LevelResult {
  const points = level.emails.reduce(
    (sum, email) => sum + (results[email.id]?.points ?? 0),
    0,
  );
  const maxPoints = level.emails.reduce(
    (sum, email) => sum + maxPointsFor(email),
    0,
  );
  return {
    levelId: level.id,
    points,
    maxPoints,
    stars: starsFor(points, maxPoints),
  };
}
