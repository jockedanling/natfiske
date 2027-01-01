import { allParts, toParts } from "./parts.ts";
import { isUnlocked, type Progress } from "./progress.ts";
import type { Content, Email, Level, Verdict } from "./schema.ts";
import { scoreEmail, type EmailResult } from "./scoring.ts";

// The game's state machine: docs/ARCHITECTURE.md, "Spelets tillstånd" and
// "Viktiga flöden". Pure: saving progress and animations belong to the UI.

export type Screen =
  | { name: "start" }
  | { name: "levels" }
  | { name: "inbox" }
  | { name: "email"; emailId: string }
  | { name: "feedback"; emailId: string }
  | { name: "result" };

export interface LevelRun {
  levelId: string;
  /** Email id -> flagged part ids, in the order they were flagged. */
  flags: Record<string, string[]>;
  /** Email id -> result, set once when the verdict is given. */
  results: Record<string, EmailResult>;
}

export interface GameState {
  screen: Screen;
  run: LevelRun | null;
  selectedPartId: string | null;
}

export type Action =
  | { type: "goToLevels" }
  | { type: "startLevel"; levelId: string; progress: Progress }
  | { type: "openEmail"; emailId: string }
  | { type: "selectPart"; partId: string | null }
  | { type: "toggleFlag"; partId: string }
  | { type: "submitVerdict"; verdict: Verdict }
  | { type: "closeFeedback" }
  | { type: "backToInbox" }
  | { type: "goToStart" };

export const initialGameState: GameState = {
  screen: { name: "start" },
  run: null,
  selectedPartId: null,
};

const warn = (message: string) => {
  if (import.meta.env.DEV) console.warn(`gameReducer: ${message}`);
};

const hasPart = (email: Email, partId: string) =>
  allParts(toParts(email)).some((part) => part.id === partId);

const isHandled = (run: LevelRun, emailId: string) =>
  Object.hasOwn(run.results, emailId);

/**
 * Creates the reducer for the given content. Actions that do not apply in the
 * current state are ignored by returning the same state object; it never throws.
 */
export function createGameReducer(content: Content) {
  const levelOf = (run: LevelRun): Level | undefined =>
    content.levels.find((level) => level.id === run.levelId);

  /** The run and email being inspected, or undefined once it has a verdict. */
  const openForInspection = (state: GameState) => {
    const { screen, run } = state;
    if (screen.name !== "email" || !run || isHandled(run, screen.emailId)) {
      return undefined;
    }
    const email = levelOf(run)?.emails.find(
      (candidate) => candidate.id === screen.emailId,
    );
    return email && { run, email };
  };

  return (state: GameState, action: Action): GameState => {
    switch (action.type) {
      case "goToStart":
        return initialGameState;

      // Leaving a level drops the run: unfinished levels are not kept (F10).
      case "goToLevels":
        return { screen: { name: "levels" }, run: null, selectedPartId: null };

      case "startLevel": {
        const { levelId, progress } = action;
        if (!isUnlocked(progress, content.levels, levelId)) {
          warn(`level "${levelId}" is locked or unknown`);
          return state;
        }
        return {
          screen: { name: "inbox" },
          run: { levelId, flags: {}, results: {} },
          selectedPartId: null,
        };
      }

      case "openEmail": {
        const { screen, run } = state;
        const { emailId } = action;
        // The desktop layout shows the inbox list next to the open email, so
        // the player can also switch directly from one email to another.
        if (
          !run ||
          (screen.name !== "inbox" &&
            screen.name !== "email" &&
            screen.name !== "feedback")
        ) {
          return state;
        }
        if (!levelOf(run)?.emails.some((email) => email.id === emailId)) {
          warn(`unknown email "${emailId}"`);
          return state;
        }
        return {
          ...state,
          screen: {
            name: isHandled(run, emailId) ? "feedback" : "email",
            emailId,
          },
          selectedPartId: null,
        };
      }

      case "selectPart": {
        const open = openForInspection(state);
        if (!open) return state;
        const { partId } = action;
        if (partId !== null && !hasPart(open.email, partId)) {
          warn(`unknown part "${partId}" in "${open.email.id}"`);
          return state;
        }
        return { ...state, selectedPartId: partId };
      }

      case "toggleFlag": {
        const open = openForInspection(state);
        if (!open) return state;
        const { run, email } = open;
        const { partId } = action;
        if (!hasPart(email, partId)) {
          warn(`unknown part "${partId}" in "${email.id}"`);
          return state;
        }
        const flagged = run.flags[email.id] ?? [];
        const next = flagged.includes(partId)
          ? flagged.filter((id) => id !== partId)
          : [...flagged, partId];
        return {
          ...state,
          run: { ...run, flags: { ...run.flags, [email.id]: next } },
        };
      }

      case "submitVerdict": {
        const open = openForInspection(state);
        if (!open) return state;
        const { run, email } = open;
        const result = scoreEmail(
          email,
          run.flags[email.id] ?? [],
          action.verdict,
        );
        return {
          screen: { name: "feedback", emailId: email.id },
          run: { ...run, results: { ...run.results, [email.id]: result } },
          selectedPartId: null,
        };
      }

      case "closeFeedback": {
        const { screen, run } = state;
        if (screen.name !== "feedback" || !run) return state;
        const done = levelOf(run)?.emails.every((email) =>
          isHandled(run, email.id),
        );
        return {
          ...state,
          screen: { name: done ? "result" : "inbox" },
          selectedPartId: null,
        };
      }

      // Only from an email without a verdict. Feedback is left with
      // closeFeedback, so the level result can never be skipped (F3).
      case "backToInbox":
        if (state.screen.name !== "email") return state;
        return { ...state, screen: { name: "inbox" }, selectedPartId: null };
    }
  };
}
