import { describe, expect, it } from "vitest";
import {
  ContentError,
  validateContent,
  type Email,
  type Level,
  type World,
} from "./schema.ts";

// ---------------------------------------------------------------------------
// Fixtures: a minimal valid world and level that each test breaks in one way.
// ---------------------------------------------------------------------------

const world = (): World => ({
  player: {
    name: "Alex Lind",
    role: "Ekonomiassistent",
    company: "Fjällgren AB",
    address: "alex@fjallgren.se",
  },
  contacts: [
    { name: "Maria Holm", role: "Chef", address: "maria@fjallgren.se" },
  ],
  companies: [
    { name: "Fraktia", domain: "fraktia.se", description: "Paketbolag" },
  ],
});

/** Ordinary sentences so the fixture respects invariant 9 (one clue per three parts). */
const FILLER =
  "\n\nVi har försökt leverera ditt paket. Det väntar på terminalen. Avgiften är 29 kr. Tack för att du väljer oss. Hälsningar, Fraktia";

const phishing = (id: string): Email => ({
  id,
  verdict: "phishing",
  from: { name: "Fraktia", address: "info@fraktia-falsk.xyz", clue: "sender" },
  subject: { text: "Ditt paket" },
  receivedAt: "tis 09:14",
  // 12 clickable parts for 4 clues: exactly at the invariant 9 limit.
  body: `Hej! [[Betala inom 24 timmar.|urgency]] Gå till [betalsidan](link:pay).${FILLER}`,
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
    {
      id: "sender",
      category: "sender",
      title: "Fel domän",
      explanation: "Förklaring.",
    },
    {
      id: "urgency",
      category: "urgency",
      title: "Brådska",
      explanation: "Förklaring.",
    },
    {
      id: "link",
      category: "link",
      title: "Fel länk",
      explanation: "Förklaring.",
    },
    {
      id: "attachment",
      category: "attachment",
      title: "Farlig fil",
      explanation: "Förklaring.",
    },
  ],
  summary: "Sammanfattning.",
});

const legit = (id: string): Email => ({
  id,
  verdict: "legit",
  from: { name: "Maria Holm", address: "maria@fjallgren.se" },
  subject: { text: "Fika?" },
  receivedAt: "ons 13:20",
  body: "Hej! Fika på fredag kl. 15?",
  links: [],
  attachments: [],
  clues: [],
  summary: "Äkta.",
});

const level = (order: number, emails?: Email[]): Level => ({
  id: `level-${order}`,
  order,
  title: `Nivå ${order}`,
  description: "Beskrivning.",
  emails: emails ?? [
    phishing(`l${order}-a`),
    phishing(`l${order}-b`),
    phishing(`l${order}-c`),
    phishing(`l${order}-d`),
    legit(`l${order}-e`),
    legit(`l${order}-f`),
  ],
});

/** Runs validation and returns the issue list (empty when valid). */
const issuesFor = (w: unknown, levels: Record<string, unknown>): string[] => {
  try {
    validateContent(w, levels);
    return [];
  } catch (error) {
    if (error instanceof ContentError) return error.issues;
    throw error;
  }
};

/** Validates a single level-1.json after applying `breakIt` to the first email. */
const issuesForEmail = (
  breakIt: (email: Email) => void,
  verdict: "phishing" | "legit" = "phishing",
) => {
  const l = level(1);
  const email = l.emails.find((e) => e.verdict === verdict);
  if (!email) throw new Error("fixture has no such email");
  breakIt(email);
  return issuesFor(world(), { "level-1.json": l });
};

const expectIssue = (issues: string[], pattern: RegExp) =>
  expect(
    issues.some((issue) => pattern.test(issue)),
    issues.join("\n"),
  ).toBe(true);

// ---------------------------------------------------------------------------

describe("validateContent", () => {
  it("accepts valid content and sorts levels by order", () => {
    const result = validateContent(world(), {
      "b.json": level(2),
      "a.json": level(1),
    });
    expect(result.levels.map((l) => l.order)).toEqual([1, 2]);
  });

  describe("schema", () => {
    it("rejects a missing field with the file name", () => {
      const l = level(1) as Partial<Level>;
      delete l.title;
      expectIssue(
        issuesFor(world(), { "level-1.json": l }),
        /^level-1\.json: .*title/s,
      );
    });

    it("rejects unknown fields (typos)", () => {
      const l = { ...level(1), titel: "stavfel" };
      expectIssue(issuesFor(world(), { "level-1.json": l }), /titel/);
    });

    it("rejects an invalid world", () => {
      expectIssue(
        issuesFor({ player: {} }, { "level-1.json": level(1) }),
        /^world\.json/,
      );
    });

    it("rejects an unknown clue category", () => {
      const issues = issuesForEmail((e) => {
        (e.clues[0] as { category: string }).category = "spooky";
      });
      expectIssue(issues, /category/);
    });
  });

  describe("invariant 1: unique ids and consecutive order", () => {
    it("rejects duplicate email ids across levels", () => {
      const l2 = level(2);
      l2.emails[0] = { ...l2.emails[0]!, id: "l1-a" };
      expectIssue(
        issuesFor(world(), { "1.json": level(1), "2.json": l2 }),
        /"l1-a" is used more than once \(invariant 1\)/,
      );
    });

    it("rejects duplicate level ids", () => {
      const l2 = { ...level(2), id: "level-1" };
      expectIssue(
        issuesFor(world(), { "1.json": level(1), "2.json": l2 }),
        /duplicate level ids \(invariant 1\)/,
      );
    });

    it("rejects a gap in level order", () => {
      expectIssue(
        issuesFor(world(), { "1.json": level(1), "3.json": level(3) }),
        /order 3, expected 2/,
      );
    });

    it("rejects levels that do not start at 1", () => {
      expectIssue(
        issuesFor(world(), { "2.json": level(2) }),
        /order 2, expected 1/,
      );
    });
  });

  describe("invariant 2: six emails, at least two legit", () => {
    it("rejects a level with five emails", () => {
      const l = level(1);
      l.emails.pop();
      expectIssue(
        issuesFor(world(), { "level-1.json": l }),
        /has 5 emails, expected 6 \(invariant 2\)/,
      );
    });

    it("rejects a level with only one legit email", () => {
      const l = level(1);
      l.emails[5] = phishing("l1-extra");
      expectIssue(
        issuesFor(world(), { "level-1.json": l }),
        /has 1 legit emails, expected at least 2/,
      );
    });
  });

  describe("invariant 3: phishing has clues, legit has none", () => {
    it("rejects phishing without clues", () => {
      const issues = issuesForEmail((e) => {
        e.clues = [];
        e.from.clue = undefined;
        e.links[0]!.clue = undefined;
        e.attachments[0]!.clue = undefined;
        e.body = "Hej! Gå till [betalsidan](link:pay).";
      });
      expectIssue(issues, /at least one clue \(invariant 3\)/);
    });

    it("rejects legit with a clue", () => {
      const issues = issuesForEmail((e) => {
        e.clues = [
          { id: "x", category: "sender", title: "T", explanation: "E" },
        ];
        e.from.clue = "x";
      }, "legit");
      expectIssue(issues, /legit email must have no clues \(invariant 3\)/);
    });
  });

  describe("invariant 4: each clue referenced exactly once", () => {
    it("rejects an unreferenced clue", () => {
      const issues = issuesForEmail((e) => {
        e.attachments[0]!.clue = undefined;
      });
      expectIssue(issues, /"attachment" is referenced 0 times/);
    });

    it("rejects a clue referenced twice", () => {
      const issues = issuesForEmail((e) => {
        e.subject.clue = "sender";
      });
      expectIssue(issues, /"sender" is referenced 2 times/);
    });

    it("rejects a reference to an unknown clue", () => {
      const issues = issuesForEmail((e) => {
        e.body =
          "Hej! [[Betala inom 24 timmar.|urgncy]] Gå till [betalsidan](link:pay).";
      });
      expectIssue(issues, /unknown clue "urgncy"/);
    });

    it("rejects a clue marker without id", () => {
      const issues = issuesForEmail((e) => {
        e.body =
          "Hej! [[Betala inom 24 timmar.|]] Gå till [betalsidan](link:pay).";
      });
      expectIssue(issues, /clue marker without id/);
    });

    it("rejects duplicate clue ids", () => {
      const issues = issuesForEmail((e) => {
        e.clues.push({ ...e.clues[0]! });
      });
      expectIssue(issues, /duplicate clue ids/);
    });
  });

  describe("invariant 5: body links match links[]", () => {
    it("rejects a body link missing from links[]", () => {
      const issues = issuesForEmail((e) => {
        e.body = e.body.replace("link:pay", "link:betala");
      });
      expectIssue(issues, /body uses link "betala"/);
    });

    it("rejects an unused links[] entry", () => {
      const issues = issuesForEmail((e) => {
        e.links.push({ id: "extra", href: "https://fraktia.se/" });
      });
      expectIssue(issues, /"extra" is never used in body/);
    });
  });

  describe("invariant 6: legit senders come from the world", () => {
    it("accepts a known company domain", () => {
      expect(
        issuesForEmail((e) => {
          e.from.address = "kundtjanst@fraktia.se";
        }, "legit"),
      ).toEqual([]);
    });

    it("rejects an unknown sender", () => {
      const issues = issuesForEmail((e) => {
        e.from.address = "maria@fjallgren-mail.com";
      }, "legit");
      expectIssue(
        issues,
        /not a known company domain or contact \(invariant 6\)/,
      );
    });
  });

  describe("invariant 7: no real brands", () => {
    it("rejects a real brand in body text", () => {
      const issues = issuesForEmail((e) => {
        e.summary = "Logga in med BankID.";
      });
      expectIssue(issues, /emails\[0\]\.summary: contains real brand "bankid"/);
    });

    it("rejects a real brand inside a domain", () => {
      const issues = issuesForEmail((e) => {
        e.from.address = "info@postnord-paket.xyz";
      });
      expectIssue(issues, /contains real brand "postnord"/);
    });

    it("rejects a real brand in the world", () => {
      const w = world();
      w.companies[0]!.name = "Swish";
      expectIssue(
        issuesFor(w, { "level-1.json": level(1) }),
        /^world\.json.*"swish"/,
      );
    });

    it("does not match brands inside other words", () => {
      // "seb" must not match "Sebastian".
      expect(
        issuesForEmail((e) => {
          e.summary = "Sebastian på ekonomi frågade om fakturan.";
        }),
      ).toEqual([]);
    });
  });

  describe("invariant 8: the body parses", () => {
    it("rejects two clues in one sentence", () => {
      const issues = issuesForEmail((e) => {
        e.body =
          "Hej! [[Betala|urgency]] nu eller [[stängs|sender]] i dag. Gå till [betalsidan](link:pay).";
        e.from.clue = undefined;
      });
      expectIssue(issues, /two clues in one sentence.*\(invariant 8\)/);
    });

    it("rejects an unclosed marker", () => {
      const issues = issuesForEmail((e) => {
        e.body =
          "Hej! [[Betala inom 24 timmar.|urgency]] Gå till [betalsidan](link:pay). [[Oj";
      });
      expectIssue(issues, /unmatched marker.*\(invariant 8\)/);
    });
  });

  describe("invariant 9: at most one clue per three parts", () => {
    it("accepts exactly one clue per three parts", () => {
      expect(issuesFor(world(), { "level-1.json": level(1) })).toEqual([]);
    });

    it("rejects an email with too many clues for its length", () => {
      const issues = issuesForEmail((e) => {
        e.body =
          "Hej! [[Betala inom 24 timmar.|urgency]] Gå till [betalsidan](link:pay).";
      });
      expectIssue(issues, /4 clues in 7 clickable parts.*\(invariant 9\)/);
    });
  });

  it("reports several problems at once", () => {
    const l = level(1);
    l.emails.pop();
    l.emails[0]!.from.address = "x@postnord.xyz";
    const issues = issuesFor(world(), { "level-1.json": l });
    expect(issues.length).toBeGreaterThanOrEqual(2);
  });
});
