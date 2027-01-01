import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { content as realContent } from "../content/index.ts";
import {
  createGameReducer,
  initialGameState,
  type Action,
  type GameState,
} from "./gameReducer.ts";
import { allParts, toParts } from "./parts.ts";
import { emptyProgress, type Progress } from "./progress.ts";
import type { Content, Level } from "./schema.ts";
import { scoreLevel } from "./scoring.ts";

const [level1] = realContent.levels;
if (!level1) throw new Error("level 1 is missing");

// Level 2 exists only here, so locking can be tested before M3.
const level2: Level = {
  ...level1,
  id: "level-2",
  order: 2,
  emails: level1.emails.map((email) => ({ ...email, id: `l2-${email.id}` })),
};
const content: Content = { ...realContent, levels: [level1, level2] };
const reduce = createGameReducer(content);

const play = (state: GameState, ...actions: Action[]) =>
  actions.reduce(reduce, state);

const progress = emptyProgress();
const phishing = level1.emails.find((email) => email.verdict === "phishing");
const other = level1.emails.find((email) => email.id !== phishing?.id);
if (!phishing || !other) throw new Error("level 1 needs two emails");

const start: Action = { type: "startLevel", levelId: level1.id, progress };
const open: Action = { type: "openEmail", emailId: phishing.id };
const inbox = play(initialGameState, start);
const email = play(inbox, open);
const feedback = play(email, { type: "submitVerdict", verdict: "phishing" });

const warn = vi.spyOn(console, "warn");
beforeEach(() => {
  warn.mockReset();
});
afterEach(() => {
  warn.mockReset();
});

describe("a whole level", () => {
  it("plays from start to a perfect result", () => {
    let state = play(initialGameState, { type: "goToLevels" }, start);
    expect(state.screen).toEqual({ name: "inbox" });

    level1.emails.forEach((current, index) => {
      state = play(state, { type: "openEmail", emailId: current.id });
      expect(state.screen).toEqual({ name: "email", emailId: current.id });

      for (const part of allParts(toParts(current))) {
        if (!part.clueId) continue;
        state = play(
          state,
          { type: "selectPart", partId: part.id },
          { type: "toggleFlag", partId: part.id },
        );
        expect(state.selectedPartId).toBe(part.id);
      }

      state = play(state, { type: "submitVerdict", verdict: current.verdict });
      expect(state.screen).toEqual({ name: "feedback", emailId: current.id });

      state = play(state, { type: "closeFeedback" });
      const last = index === level1.emails.length - 1;
      expect(state.screen).toEqual({ name: last ? "result" : "inbox" });
    });

    const result = scoreLevel(level1, state.run?.results ?? {});
    expect(result.points).toBe(result.maxPoints);
    expect(result.stars).toBe(3);
    expect(warn).not.toHaveBeenCalled();
  });

  it("can be replayed from the result with an empty run", () => {
    const result: GameState = { ...feedback, screen: { name: "result" } };
    expect(play(result, start)).toEqual(inbox);
  });
});

describe("startLevel", () => {
  const startSecond = (saved: Progress): Action => ({
    type: "startLevel",
    levelId: level2.id,
    progress: saved,
  });

  it("ignores a locked level", () => {
    expect(play(initialGameState, startSecond(progress))).toBe(
      initialGameState,
    );
    expect(warn).toHaveBeenCalledOnce();
  });

  it("starts the level once it is unlocked", () => {
    const saved: Progress = {
      version: 1,
      levels: { [level1.id]: { bestPoints: 500, stars: 1 } },
    };
    expect(play(initialGameState, startSecond(saved)).run).toEqual({
      levelId: level2.id,
      flags: {},
      results: {},
    });
  });

  it("ignores an unknown level", () => {
    const unknown: Action = { type: "startLevel", levelId: "nope", progress };
    expect(play(initialGameState, unknown)).toBe(initialGameState);
  });
});

describe("openEmail", () => {
  it("ignores unknown emails, also from other levels", () => {
    for (const emailId of ["nope", `l2-${phishing.id}`]) {
      expect(play(inbox, { type: "openEmail", emailId })).toBe(inbox);
    }
    expect(warn).toHaveBeenCalledTimes(2);
  });

  it("is ignored without a run and on the result screen", () => {
    expect(play(initialGameState, open)).toBe(initialGameState);
    const result: GameState = { ...feedback, screen: { name: "result" } };
    expect(play(result, open)).toBe(result);
  });

  it("shows the feedback again for a handled email", () => {
    const back = play(feedback, { type: "closeFeedback" });
    expect(back.screen).toEqual({ name: "inbox" });
    expect(play(back, open).screen).toEqual(feedback.screen);
  });

  it("switches directly between emails and clears the selection", () => {
    const state = play(
      email,
      { type: "selectPart", partId: "from" },
      { type: "openEmail", emailId: other.id },
    );
    expect(state.screen).toEqual({ name: "email", emailId: other.id });
    expect(state.selectedPartId).toBeNull();
  });
});

describe("selectPart and toggleFlag", () => {
  it("selects and deselects a part", () => {
    const selected = play(email, { type: "selectPart", partId: "subject" });
    expect(selected.selectedPartId).toBe("subject");
    const cleared = play(selected, { type: "selectPart", partId: null });
    expect(cleared.selectedPartId).toBeNull();
  });

  it("adds and removes a flag without changing the old state", () => {
    const flagged = play(email, { type: "toggleFlag", partId: "from" });
    expect(flagged.run?.flags).toEqual({ [phishing.id]: ["from"] });
    expect(email.run?.flags).toEqual({});
    const removed = play(flagged, { type: "toggleFlag", partId: "from" });
    expect(removed.run?.flags).toEqual({ [phishing.id]: [] });
  });

  it("keeps flags per email when the player leaves and returns", () => {
    const state = play(
      email,
      { type: "toggleFlag", partId: "from" },
      { type: "backToInbox" },
      { type: "openEmail", emailId: other.id },
      { type: "toggleFlag", partId: "subject" },
      open,
    );
    expect(state.run?.flags).toEqual({
      [phishing.id]: ["from"],
      [other.id]: ["subject"],
    });
  });

  it.each(["selectPart", "toggleFlag"] as const)(
    "%s ignores unknown parts with a warning",
    (type) => {
      expect(play(email, { type, partId: "nope" })).toBe(email);
      expect(warn).toHaveBeenCalledOnce();
    },
  );

  it.each(["selectPart", "toggleFlag"] as const)(
    "%s is ignored after the verdict",
    (type) => {
      expect(play(feedback, { type, partId: "from" })).toBe(feedback);
      // Even if the email screen were somehow shown for a handled email.
      const stale: GameState = { ...feedback, screen: email.screen };
      expect(play(stale, { type, partId: "from" })).toBe(stale);
    },
  );
});

describe("submitVerdict", () => {
  it("scores the flags on the open email", () => {
    const state = play(
      email,
      { type: "toggleFlag", partId: "from" },
      { type: "submitVerdict", verdict: "phishing" },
    );
    expect(state.run?.results[phishing.id]).toMatchObject({
      correct: true,
      hits: [phishing.from.clue],
      falseFlags: [],
      points: 150,
    });
  });

  it("cannot be changed once given", () => {
    const again: Action = { type: "submitVerdict", verdict: "legit" };
    expect(play(feedback, again)).toBe(feedback);
    const stale: GameState = { ...feedback, screen: email.screen };
    expect(play(stale, again)).toBe(stale);
  });

  it("is ignored in the inbox", () => {
    const verdict: Action = { type: "submitVerdict", verdict: "legit" };
    expect(play(inbox, verdict)).toBe(inbox);
  });
});

describe("navigation", () => {
  it("ignores closeFeedback outside feedback", () => {
    expect(play(email, { type: "closeFeedback" })).toBe(email);
  });

  it("only goes back to the inbox from an email without a verdict", () => {
    expect(play(email, { type: "backToInbox" }).screen.name).toBe("inbox");
    expect(play(feedback, { type: "backToInbox" })).toBe(feedback);
    expect(play(initialGameState, { type: "backToInbox" })).toBe(
      initialGameState,
    );
  });

  it("drops the run when the player leaves the level", () => {
    expect(play(feedback, { type: "goToLevels" })).toEqual({
      screen: { name: "levels" },
      run: null,
      selectedPartId: null,
    });
    expect(play(feedback, { type: "goToStart" })).toEqual(initialGameState);
  });
});
