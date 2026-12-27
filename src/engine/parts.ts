import type { Email } from "./schema.ts";

// Turns an Email into clickable parts with stable ids (docs/ARCHITECTURE.md,
// "Syntax i brödtexten" and "Delar och id:n").

export type PartKind = "from" | "subject" | "text" | "link" | "attachment";

export interface Part {
  id: string;
  kind: PartKind;
  /** Trimmed display text. */
  text: string;
  /** Shown in the Inspector: full address, real href, or file name and size. */
  detail?: string;
  clueId?: string;
  /** Position of the marked phrase in `text`; only used in feedback. */
  highlight?: { start: number; end: number };
  /** Body parts only: what separated this part from the previous one. */
  before?: "space" | "break";
  /** Links only: punctuation shown right after the link, not clickable (e.g. "."). */
  trailing?: string;
}

export interface ParsedEmail {
  email: Email;
  header: Part[];
  body: Part[][];
  attachments: Part[];
}

export class ParseError extends Error {
  constructor(emailId: string, message: string) {
    super(`${emailId}: ${message}`);
    this.name = "ParseError";
  }
}

/** A sentence never ends right after one of these (compared in lower case). */
export const SWEDISH_ABBREVIATIONS = [
  "t.ex.",
  "bl.a.",
  "kl.",
  "ca.",
  "dvs.",
  "m.m.",
  "osv.",
  "p.g.a.",
  "s.k.",
  "fr.o.m.",
  "t.o.m.",
  "nr.",
  "tel.",
  "o.s.v.",
  "m.fl.",
  "resp.",
  "ang.",
  "inkl.",
  "exkl.",
] as const;

type Segment =
  | { type: "plain"; text: string }
  | { type: "clue"; text: string; clueId: string }
  | { type: "link"; text: string; linkId: string };

const MARKER = /\[\[([^\]|]*)\|([^\]]*)\]\]|\[([^\]]+)\]\(link:([^)]*)\)/g;

/** Splits a paragraph into plain text, clue phrases and links. */
function segment(paragraph: string, emailId: string): Segment[] {
  const segments: Segment[] = [];
  let last = 0;
  const pushPlain = (text: string) => {
    if (
      text.includes("[[") ||
      text.includes("]]") ||
      text.includes("](link:")
    ) {
      throw new ParseError(
        emailId,
        `unmatched marker near "${text.trim().slice(0, 40)}"`,
      );
    }
    if (text !== "") segments.push({ type: "plain", text });
  };
  for (const match of paragraph.matchAll(MARKER)) {
    pushPlain(paragraph.slice(last, match.index));
    const [, phrase, clueId, linkText, linkId] = match;
    if (phrase !== undefined && clueId !== undefined) {
      if (phrase.trim() === "" || clueId.trim() === "") {
        throw new ParseError(
          emailId,
          "clue marker needs both a phrase and an id",
        );
      }
      segments.push({ type: "clue", text: phrase, clueId });
    } else if (linkText !== undefined && linkId !== undefined) {
      segments.push({ type: "link", text: linkText, linkId });
    }
    last = match.index + match[0].length;
  }
  pushPlain(paragraph.slice(last));
  return segments;
}

const LINK_TOKEN = "\u0000";

/** True if the word ending at `index` (a ".") is a known abbreviation like "kl.". */
const isAbbreviationAt = (flat: string, index: number) => {
  const wordStart = flat.slice(0, index + 1).search(/\S+$/);
  const word = flat.slice(wordStart, index + 1).toLowerCase();
  return SWEDISH_ABBREVIATIONS.some((abbreviation) => word === abbreviation);
};

/** Builds the parts of one paragraph. */
function paragraphParts(
  paragraph: string,
  paragraphIndex: number,
  email: Email,
): Part[] {
  // 1. Flatten: links become a single placeholder character; clue phrases are
  //    remembered as ranges in the flat string.
  let flat = "";
  const clueRanges: { start: number; end: number; clueId: string }[] = [];
  const links: { id: string; text: string }[] = [];
  for (const seg of segment(paragraph, email.id)) {
    if (seg.type === "plain") {
      flat += seg.text;
    } else if (seg.type === "clue") {
      if (seg.text.includes("\n")) {
        throw new ParseError(
          email.id,
          `clue phrase "${seg.clueId}" must not contain a line break`,
        );
      }
      clueRanges.push({
        start: flat.length,
        end: flat.length + seg.text.length,
        clueId: seg.clueId,
      });
      flat += seg.text;
    } else {
      links.push({ id: seg.linkId, text: seg.text.trim() });
      flat += LINK_TOKEN;
    }
  }

  // 2. Cut points: sentence ends, line breaks and both sides of every link.
  //    Never inside a clue phrase.
  const insideClue = (index: number) =>
    clueRanges.some((range) => index >= range.start && index < range.end - 1);
  const cuts = new Set<number>([0, flat.length]);
  for (let index = 0; index < flat.length; index += 1) {
    const char = flat[index];
    if (char === LINK_TOKEN || char === "\n") {
      cuts.add(index);
      cuts.add(index + 1);
    } else if (
      (char === "." || char === "!" || char === "?") &&
      /\s/.test(flat[index + 1] ?? "") &&
      !insideClue(index) &&
      !(char === "." && isAbbreviationAt(flat, index))
    ) {
      cuts.add(index + 1);
    }
  }
  const sortedCuts = [...cuts].sort((a, b) => a - b);

  // 3. Each piece between cuts becomes a part (whitespace-only pieces are gaps).
  const parts: Part[] = [];
  let textIndex = 0;
  let linkIndex = 0;
  let previousEnd: number | undefined;
  for (let i = 0; i < sortedCuts.length - 1; i += 1) {
    const pieceStart = sortedCuts[i] ?? 0;
    const piece = flat.slice(pieceStart, sortedCuts[i + 1]);
    let content = piece.trim();
    if (content === "") continue;
    let contentStart = pieceStart + (piece.length - piece.trimStart().length);

    let before: Part["before"];
    if (previousEnd !== undefined) {
      const gap = flat.slice(previousEnd, contentStart);
      if (gap.includes("\n")) before = "break";
      else if (gap !== "") before = "space";
    }

    // Punctuation glued to a preceding link ("[länk](link:x).") is not a part of
    // its own: a clickable full stop would only be a false-flag trap.
    const previous = parts[parts.length - 1];
    const glued =
      previous?.kind === "link" && !before ? /^[.,!?:;)]+/.exec(content) : null;
    if (previous && glued) {
      previous.trailing = (previous.trailing ?? "") + glued[0];
      const rest = content.slice(glued[0].length);
      if (rest.trim() === "") {
        previousEnd = contentStart + content.length;
        continue;
      }
      before = /^\s/.test(rest) ? "space" : undefined;
      contentStart += glued[0].length + (rest.length - rest.trimStart().length);
      content = rest.trim();
    }
    const contentEnd = contentStart + content.length;
    previousEnd = contentEnd;

    let part: Part;
    if (content === LINK_TOKEN) {
      const ref = links[linkIndex];
      linkIndex += 1;
      const link = email.links.find((candidate) => candidate.id === ref?.id);
      if (!ref || !link)
        throw new ParseError(email.id, `unknown link "${ref?.id ?? ""}"`);
      part = {
        id: `link-${link.id}`,
        kind: "link",
        text: ref.text,
        detail: link.href,
      };
      if (link.clue) part.clueId = link.clue;
    } else {
      part = {
        id: `body-${paragraphIndex}-${textIndex}`,
        kind: "text",
        text: content,
      };
      textIndex += 1;
      const clues = clueRanges.filter(
        (range) => range.start < contentEnd && range.end > contentStart,
      );
      if (clues.length > 1) {
        throw new ParseError(
          email.id,
          `two clues in one sentence (${clues.map((range) => `"${range.clueId}"`).join(" and ")})`,
        );
      }
      const clue = clues[0];
      if (clue) {
        part.clueId = clue.clueId;
        const start = Math.max(clue.start, contentStart) - contentStart;
        const end = Math.min(clue.end, contentEnd) - contentStart;
        part.highlight = { start, end };
      }
    }
    if (before) part.before = before;
    parts.push(part);
  }
  return parts;
}

/** Converts an email into its clickable parts. Throws ParseError on bad markup. */
export function toParts(email: Email): ParsedEmail {
  const from: Part = {
    id: "from",
    kind: "from",
    text: email.from.name,
    detail: email.from.address,
  };
  if (email.from.clue) from.clueId = email.from.clue;
  const subject: Part = {
    id: "subject",
    kind: "subject",
    text: email.subject.text,
  };
  if (email.subject.clue) subject.clueId = email.subject.clue;

  const body = email.body
    .split(/\n\s*\n/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph !== "")
    .map((paragraph, index) => paragraphParts(paragraph, index, email));

  const attachments = email.attachments.map((attachment): Part => {
    const part: Part = {
      id: `attachment-${attachment.id}`,
      kind: "attachment",
      text: attachment.filename,
      detail: `${attachment.filename} (${attachment.size})`,
    };
    if (attachment.clue) part.clueId = attachment.clue;
    return part;
  });

  return { email, header: [from, subject], body, attachments };
}

/** All parts of a parsed email in reading order. */
export const allParts = (parsed: ParsedEmail): Part[] => [
  ...parsed.header,
  ...parsed.body.flat(),
  ...parsed.attachments,
];
