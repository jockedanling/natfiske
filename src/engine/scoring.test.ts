import { describe, expect, it } from "vitest";
import { content } from "../content/index.ts";
import { allParts, toParts } from "./parts.ts";
import type { Email, Level } from "./schema.ts";
import {
  maxPointsFor,
  scoreEmail,
  scoreLevel,
  starsFor,
  type EmailResult,
} from "./scoring.ts";

// Parts of `phishing`: from[sender], subject, body-0-0 "Hej!",
// body-0-1[urgency], body-0-2 "Gå till", link-pay[link], attachment-file[attachment].
const phishing: Email = {
  id: "phish",
  verdict: "phishing",
  from: { name: "Fraktia", address: "info@fraktia-falsk.xyz", clue: "sender" },
  subject: { text: "Ditt paket" },
  receivedAt: "tis 09:14",
  body: "Hej! [[Betala inom 24 timmar.|urgency]] Gå till [betalsidan](link:pay).",
  links: [{ id: "pay", href: "https://betala.xyz/", clue: "link" }],
  attachments: [
    {
      id: "file",
      filename: "faktura.pdf.exe",
      size: "84 kB",
      clue: "attachment",
    },
  ],
  clues: [
    { id: "sender", category: "sender", title: "T", explanation: "E" },
    { id: "urgency", category: "urgency", title: "T", explanation: "E" },
    { id: "link", category: "link", title: "T", explanation: "E" },
    { id: "attachment", category: "attachment", title: "T", explanation: "E" },
  ],
  summary: "S.",
};

const legit: Email = {
  id: "legit",
  verdict: "legit",
  from: { name: "Maria Holm", address: "maria@fjallgren.se" },
  subject: { text: "Fika?" },
  receivedAt: "ons 13:20",
  body: "Hej! Fika på fredag kl. 15?",
  links: [],
  attachments: [],
  clues: [],
  summary: "S.",
};

const ALL_CLUE_PARTS = ["from", "body-0-1", "link-pay", "attachment-file"];

describe("scoreEmail", () => {
  it("gives full points for the right verdict with every clue flagged", () => {
    expect(scoreEmail(phishing, ALL_CLUE_PARTS, "phishing")).toEqual({
      emailId: "phish",
      verdict: "phishing",
      correct: true,
      hits: ["sender", "urgency", "link", "attachment"],
      missed: [],
      falseFlags: [],
      points: 300,
      maxPoints: 300,
    });
  });

  it("gives 100 for the right verdict alone", () => {
    const result = scoreEmail(phishing, [], "phishing");
    expect(result.points).toBe(100);
    expect(result.missed).toEqual(["sender", "urgency", "link", "attachment"]);
  });

  it("adds 50 per hit and subtracts 25 per false flag", () => {
    // 100 + 2 × 50 − 1 × 25
    const result = scoreEmail(
      phishing,
      ["from", "link-pay", "body-0-0"],
      "phishing",
    );
    expect(result).toMatchObject({
      points: 175,
      hits: ["sender", "link"],
      falseFlags: ["body-0-0"],
    });
  });

  it("gives 0 when phishing is judged legit, but still lists the hits", () => {
    const result = scoreEmail(phishing, ["from", "link-pay"], "legit");
    expect(result).toMatchObject({
      correct: false,
      points: 0,
      hits: ["sender", "link"],
    });
    expect(result.missed).toEqual(["urgency", "attachment"]);
  });

  it("gives 100 for a correctly judged legit email", () => {
    expect(scoreEmail(legit, [], "legit")).toMatchObject({
      correct: true,
      points: 100,
      maxPoints: 100,
    });
  });

  it("penalises flags on a legit email", () => {
    expect(scoreEmail(legit, ["subject"], "legit")).toMatchObject({
      points: 75,
      falseFlags: ["subject"],
    });
  });

  it("gives 0 when a legit email is reported as phishing", () => {
    expect(scoreEmail(legit, [], "phishing")).toMatchObject({
      correct: false,
      points: 0,
    });
  });

  it("never goes below 0", () => {
    // Wrong verdict (0) with two false flags would be −50 without the floor.
    expect(scoreEmail(legit, ["from", "subject"], "phishing").points).toBe(0);
    // Right verdict with four false flags: 100 − 100 = 0, never negative.
    expect(
      scoreEmail(legit, ["from", "subject", "body-0-0", "body-0-1"], "legit")
        .points,
    ).toBe(0);
  });

  it("ignores unknown and repeated part ids", () => {
    const result = scoreEmail(
      phishing,
      ["from", "from", "nope", "link-pay"],
      "phishing",
    );
    expect(result).toMatchObject({
      points: 200,
      hits: ["sender", "link"],
      falseFlags: [],
    });
  });

  it("lists hits in clue order and false flags in reading order", () => {
    const result = scoreEmail(
      phishing,
      ["attachment-file", "body-0-2", "from", "subject"],
      "phishing",
    );
    expect(result.hits).toEqual(["sender", "attachment"]);
    expect(result.falseFlags).toEqual(["subject", "body-0-2"]);
  });

  it("never pays to flag everything", () => {
    const everything = allParts(toParts(phishing)).map((part) => part.id);
    const precise = scoreEmail(phishing, ALL_CLUE_PARTS, "phishing").points;
    expect(scoreEmail(phishing, everything, "phishing").points).toBeLessThan(
      precise,
    );
  });
});

describe("maxPointsFor", () => {
  it("is 100 plus 50 per clue", () => {
    expect(maxPointsFor(phishing)).toBe(300);
    expect(maxPointsFor(legit)).toBe(100);
  });
});

describe("starsFor", () => {
  it.each([
    [1000, 3],
    [900, 3],
    [899, 2],
    [700, 2],
    [699, 1],
    [500, 1],
    [499, 0],
    [0, 0],
  ])("%i of 1000 points gives %i stars", (points, stars) => {
    expect(starsFor(points, 1000)).toBe(stars);
  });

  it("is exact at thresholds that are not round in binary", () => {
    // 0.7 × 30 = 21 exactly; floating point would give 20.999…
    expect(starsFor(21, 30)).toBe(2);
  });

  it("gives 0 stars when there is nothing to score", () => {
    expect(starsFor(0, 0)).toBe(0);
  });
});

describe("scoreLevel", () => {
  const level: Level = {
    id: "level-x",
    order: 1,
    title: "T",
    description: "D",
    emails: [phishing, legit],
  };

  it("sums points and max points over the level", () => {
    const results: Record<string, EmailResult> = {
      phish: scoreEmail(phishing, ALL_CLUE_PARTS, "phishing"),
      legit: scoreEmail(legit, [], "legit"),
    };
    expect(scoreLevel(level, results)).toEqual({
      levelId: "level-x",
      points: 400,
      maxPoints: 400,
      stars: 3,
    });
  });

  it("counts emails without a result as 0 but keeps their max", () => {
    const results = { phish: scoreEmail(phishing, ALL_CLUE_PARTS, "phishing") };
    expect(scoreLevel(level, results)).toMatchObject({
      points: 300,
      maxPoints: 400,
      stars: 2,
    });
  });
});

// Balance guard on the real content: lazy strategies must never earn a star.
describe.each(content.levels.map((l) => [l.id, l] as const))(
  "balance of %s",
  (_id, level) => {
    const play = (
      flagAll: boolean,
      verdictFor: (email: Email) => "phishing" | "legit",
    ) =>
      scoreLevel(
        level,
        Object.fromEntries(
          level.emails.map((email) => {
            const flags = flagAll
              ? allParts(toParts(email)).map((part) => part.id)
              : [];
            return [email.id, scoreEmail(email, flags, verdictFor(email))];
          }),
        ),
      );

    it("gives 3 stars for perfect play", () => {
      const perfect = scoreLevel(
        level,
        Object.fromEntries(
          level.emails.map((email) => {
            const clueParts = allParts(toParts(email))
              .filter((part) => part.clueId)
              .map((part) => part.id);
            return [email.id, scoreEmail(email, clueParts, email.verdict)];
          }),
        ),
      );
      expect(perfect.points).toBe(perfect.maxPoints);
      expect(perfect.stars).toBe(3);
    });

    it("gives 0 stars for reporting everything as phishing", () => {
      expect(play(false, () => "phishing").stars).toBe(0);
    });

    it("gives 0 stars for flagging everything and reporting everything as phishing", () => {
      expect(play(true, () => "phishing").stars).toBe(0);
    });

    it("gives 0 stars for calling everything legit", () => {
      expect(play(false, () => "legit").stars).toBe(0);
    });
  },
);
