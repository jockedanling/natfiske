import { describe, expect, it } from "vitest";
import { ParseError, allParts, toParts, type Part } from "./parts.ts";
import type { Email } from "./schema.ts";

const email = (body: string, overrides: Partial<Email> = {}): Email => ({
  id: "test-email",
  verdict: "phishing",
  from: { name: "Fraktia", address: "info@fraktia-falsk.xyz", clue: "sender" },
  subject: { text: "Ditt paket" },
  receivedAt: "tis 09:14",
  body,
  links: [{ id: "pay", href: "https://betala.xyz/", clue: "link" }],
  attachments: [],
  clues: [],
  summary: "S.",
  ...overrides,
});

/** Text of each body part per paragraph. */
const texts = (body: string, overrides?: Partial<Email>) =>
  toParts(email(body, overrides)).body.map((paragraph) =>
    paragraph.map((part) => part.text),
  );

const firstParagraph = (body: string, overrides?: Partial<Email>): Part[] =>
  toParts(email(body, overrides)).body[0] ?? [];

describe("toParts", () => {
  describe("sentence splitting", () => {
    it("splits after . ! and ? followed by whitespace", () => {
      expect(texts("Hej! Paketet väntar. Har du betalat? Tack.")).toEqual([
        ["Hej!", "Paketet väntar.", "Har du betalat?", "Tack."],
      ]);
    });

    it("does not split inside numbers, codes or domains", () => {
      expect(
        texts(
          "Avgiften är 29.50 kr för paket 4471.0923-SE. Se fraktia.se för info.",
        ),
      ).toEqual([
        [
          "Avgiften är 29.50 kr för paket 4471.0923-SE.",
          "Se fraktia.se för info.",
        ],
      ]);
    });

    it("does not split after Swedish abbreviations", () => {
      expect(
        texts(
          "Vi ses kl. 15 på fredag. Ta med t.ex. kaffe, bl.a. för Maria. Klart.",
        ),
      ).toEqual([
        [
          "Vi ses kl. 15 på fredag.",
          "Ta med t.ex. kaffe, bl.a. för Maria.",
          "Klart.",
        ],
      ]);
    });

    it("treats abbreviations case-insensitively", () => {
      expect(texts("Ring Kl. 9 i morgon. Tack.")).toEqual([
        ["Ring Kl. 9 i morgon.", "Tack."],
      ]);
    });

    it("still splits after an ordinary word that ends a sentence", () => {
      expect(texts("Vi ringer i dag. Sedan klart.")).toEqual([
        ["Vi ringer i dag.", "Sedan klart."],
      ]);
    });
  });

  describe("paragraphs and line breaks", () => {
    it("splits paragraphs on blank lines, ignoring extra blank lines", () => {
      expect(texts("Första. Andra.\n\n\n\nTredje.")).toEqual([
        ["Första.", "Andra."],
        ["Tredje."],
      ]);
    });

    it("ends a sentence at a single line break and marks it", () => {
      const parts = firstParagraph("Med vänliga hälsningar,\nMaria");
      expect(parts.map((part) => part.text)).toEqual([
        "Med vänliga hälsningar,",
        "Maria",
      ]);
      expect(parts[1]?.before).toBe("break");
    });

    it("marks spaces between sentences and nothing before the first part", () => {
      const parts = firstParagraph("Hej! Paketet väntar.");
      expect(parts[0]?.before).toBeUndefined();
      expect(parts[1]?.before).toBe("space");
    });
  });

  describe("clue phrases", () => {
    it("gives the whole sentence the clue and highlights only the phrase", () => {
      const [part] = firstParagraph(
        "Betala [[inom 24 timmar|urgency]] annars skickas paketet tillbaka.",
      );
      expect(part).toMatchObject({
        text: "Betala inom 24 timmar annars skickas paketet tillbaka.",
        clueId: "urgency",
      });
      expect(part?.text.slice(part.highlight?.start, part.highlight?.end)).toBe(
        "inom 24 timmar",
      );
    });

    it("treats a phrase that is a full sentence as its own sentence", () => {
      const parts = firstParagraph(
        "Hej. [[Betala inom 24 timmar.|urgency]] Tack.",
      );
      expect(parts.map((part) => part.text)).toEqual([
        "Hej.",
        "Betala inom 24 timmar.",
        "Tack.",
      ]);
      expect(parts[1]).toMatchObject({
        clueId: "urgency",
        highlight: { start: 0, end: 22 },
      });
    });

    it("never splits inside a phrase, even at a sentence end", () => {
      const parts = firstParagraph(
        "[[Betala nu. Annars stängs kontot.|urgency]] Tack.",
      );
      expect(parts.map((part) => part.text)).toEqual([
        "Betala nu. Annars stängs kontot.",
        "Tack.",
      ]);
    });

    it("gives sentences without a phrase no clue", () => {
      const parts = firstParagraph("Hej! [[Betala nu.|urgency]]");
      expect(parts[0]?.clueId).toBeUndefined();
      expect(parts[0]?.highlight).toBeUndefined();
    });

    it("rejects two clues in one sentence", () => {
      expect(() =>
        toParts(email("[[Betala|a]] nu eller [[stängs kontot|b]] i dag.")),
      ).toThrow(/two clues in one sentence/);
    });
  });

  describe("links", () => {
    it("makes a link its own part with the real href, splitting the sentence", () => {
      const parts = firstParagraph(
        "Betala enkelt via [vår säkra betalsida](link:pay). Tack!",
      );
      expect(parts.map((part) => [part.kind, part.text])).toEqual([
        ["text", "Betala enkelt via"],
        ["link", "vår säkra betalsida"],
        ["text", "Tack!"],
      ]);
      expect(parts[1]).toMatchObject({
        id: "link-pay",
        detail: "https://betala.xyz/",
        clueId: "link",
        before: "space",
      });
    });

    it("attaches punctuation right after a link as non-clickable trailing text", () => {
      const parts = firstParagraph("Läs [villkoren](link:pay), sedan klart.");
      expect(parts[1]).toMatchObject({
        kind: "link",
        text: "villkoren",
        trailing: ",",
      });
      expect(parts[2]).toMatchObject({ text: "sedan klart.", before: "space" });
    });

    it("keeps punctuation separated by a space as text", () => {
      const parts = firstParagraph("Klicka [här](link:pay) !");
      expect(parts[1]?.trailing).toBeUndefined();
      expect(parts[2]?.text).toBe("!");
    });

    it("handles a link at the start of a paragraph", () => {
      const parts = firstParagraph("[Logga in](link:pay) i dag.");
      expect(parts.map((part) => part.text)).toEqual(["Logga in", "i dag."]);
      expect(parts[0]?.before).toBeUndefined();
    });

    it("gives a link without a clue no clueId", () => {
      const parts = firstParagraph("Läs mer på [webbplatsen](link:info).", {
        links: [{ id: "info", href: "https://fraktia.se/" }],
      });
      expect(parts[1]?.clueId).toBeUndefined();
    });

    it("rejects a link id that is not in links[]", () => {
      expect(() => toParts(email("Klicka [här](link:okand)."))).toThrow(
        /unknown link "okand"/,
      );
    });
  });

  describe("ids", () => {
    it("numbers text parts per paragraph, skipping links", () => {
      const parsed = toParts(email("Ett. Via [länk](link:pay) två.\n\nTre."));
      expect(
        parsed.body.map((paragraph) => paragraph.map((part) => part.id)),
      ).toEqual([
        ["body-0-0", "body-0-1", "link-pay", "body-0-2"],
        ["body-1-0"],
      ]);
    });

    it("is deterministic", () => {
      const body = "Hej! [[Betala nu.|urgency]] Via [länk](link:pay).\n\nTack.";
      expect(toParts(email(body))).toEqual(toParts(email(body)));
    });

    it("gives every part a unique id", () => {
      const parsed = toParts(
        email("A. B. [länk](link:pay)\n\nC. D.", {
          attachments: [{ id: "f", filename: "f.pdf", size: "1 kB" }],
        }),
      );
      const ids = allParts(parsed).map((part) => part.id);
      expect(new Set(ids).size).toBe(ids.length);
    });
  });

  describe("header and attachments", () => {
    it("builds from and subject parts with details and clues", () => {
      const parsed = toParts(
        email("Hej.", { subject: { text: "Ditt paket", clue: "tone" } }),
      );
      expect(parsed.header).toEqual([
        {
          id: "from",
          kind: "from",
          text: "Fraktia",
          detail: "info@fraktia-falsk.xyz",
          clueId: "sender",
        },
        { id: "subject", kind: "subject", text: "Ditt paket", clueId: "tone" },
      ]);
    });

    it("builds attachment parts with file name and size", () => {
      const parsed = toParts(
        email("Hej.", {
          attachments: [
            {
              id: "fraktsedel",
              filename: "fraktsedel.pdf.exe",
              size: "84 kB",
              clue: "ext",
            },
          ],
        }),
      );
      expect(parsed.attachments).toEqual([
        {
          id: "attachment-fraktsedel",
          kind: "attachment",
          text: "fraktsedel.pdf.exe",
          detail: "fraktsedel.pdf.exe (84 kB)",
          clueId: "ext",
        },
      ]);
    });
  });

  describe("malformed markup", () => {
    it.each([
      ["unclosed clue", "Betala [[inom 24 timmar|urgency nu."],
      ["stray closing brackets", "Betala nu]] tack."],
      ["unclosed link", "Klicka [här](link:pay tack."],
    ])("rejects %s", (_name, body) => {
      expect(() => toParts(email(body))).toThrow(ParseError);
    });

    it("rejects a clue marker with an empty phrase or id", () => {
      expect(() => toParts(email("Hej [[|urgency]]."))).toThrow(ParseError);
      expect(() => toParts(email("Hej [[nu|]]."))).toThrow(ParseError);
    });

    it("names the email in the error", () => {
      expect(() => toParts(email("Hej [[nu|]]."))).toThrow(/^test-email:/);
    });
  });
});
