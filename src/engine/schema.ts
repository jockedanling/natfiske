import { z } from "zod";
import { ParseError, allParts, toParts } from "./parts.ts";

// ---------------------------------------------------------------------------
// Schema: the single source of truth for content types (docs/ARCHITECTURE.md,
// "Typer"). Types below are derived with z.infer, never written by hand.
// ---------------------------------------------------------------------------

const id = z
  .string()
  .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "id must be kebab-case");
const text = z.string().trim().min(1);

export const verdictSchema = z.enum(["phishing", "legit"]);

export const clueCategorySchema = z.enum([
  "sender",
  "link",
  "attachment",
  "urgency",
  "request",
  "language",
  "context",
]);

export const clueSchema = z.strictObject({
  id,
  category: clueCategorySchema,
  title: text,
  explanation: text,
});

export const emailSchema = z.strictObject({
  id,
  verdict: verdictSchema,
  from: z.strictObject({ name: text, address: z.email(), clue: id.optional() }),
  subject: z.strictObject({ text, clue: id.optional() }),
  receivedAt: text,
  body: text,
  links: z.array(z.strictObject({ id, href: z.url(), clue: id.optional() })),
  attachments: z.array(
    z.strictObject({ id, filename: text, size: text, clue: id.optional() }),
  ),
  clues: z.array(clueSchema),
  summary: text,
});

export const levelSchema = z.strictObject({
  id,
  order: z.int().positive(),
  title: text,
  description: text,
  emails: z.array(emailSchema),
});

export const worldSchema = z.strictObject({
  player: z.strictObject({
    name: text,
    role: text,
    company: text,
    address: z.email(),
  }),
  contacts: z.array(
    z.strictObject({ name: text, role: text, address: z.email() }),
  ),
  companies: z.array(
    z.strictObject({
      name: text,
      domain: z
        .string()
        .regex(/^[a-z0-9-]+(\.[a-z0-9-]+)+$/, "domain like fraktia.se"),
      description: text,
    }),
  ),
});

export type Verdict = z.infer<typeof verdictSchema>;
export type ClueCategory = z.infer<typeof clueCategorySchema>;
export type Clue = z.infer<typeof clueSchema>;
export type Email = z.infer<typeof emailSchema>;
export type Level = z.infer<typeof levelSchema>;
export type World = z.infer<typeof worldSchema>;

export interface Content {
  world: World;
  /** Sorted by `order`. */
  levels: Level[];
}

// ---------------------------------------------------------------------------
// Invariants (docs/ARCHITECTURE.md, "Invarianter").
// ---------------------------------------------------------------------------

export const EMAILS_PER_LEVEL = 6;
export const MIN_LEGIT_PER_LEVEL = 2;
/** At most one clue per this many clickable parts (invariant 9, ADR 0009). */
export const PARTS_PER_CLUE = 3;

/** Real brands and agencies that must never appear (invariant 7). Extend as needed. */
export const BANNED_TERMS = [
  "bankid",
  "skatteverket",
  "postnord",
  "swish",
  "klarna",
  "nordea",
  "swedbank",
  "handelsbanken",
  "seb",
  "länsförsäkringar",
  "nordbanken",
  "försäkringskassan",
  "kronofogden",
  "dhl",
  "budbee",
  "instabox",
  "paypal",
  "netflix",
  "spotify",
  "microsoft",
  "google",
  "apple",
  "amazon",
] as const;

/** Inline clue markers: [[phrase|clue-id]]. Captures the id (may be empty). */
const CLUE_MARKER = /\[\[[^\]|]*\|([^\]]*)\]\]/g;
/** Inline links: [text](link:id). Captures the id. */
const LINK_MARKER = /\]\(link:([^)]*)\)/g;

export class ContentError extends Error {
  readonly issues: string[];

  constructor(issues: string[]) {
    super(
      `Invalid content:\n${issues.map((issue) => `- ${issue}`).join("\n")}`,
    );
    this.name = "ContentError";
    this.issues = issues;
  }
}

const domainOf = (address: string) =>
  address.slice(address.lastIndexOf("@") + 1);

const containsBannedTerm = (value: string): string | undefined => {
  const lower = value.toLowerCase();
  return BANNED_TERMS.find((term) =>
    new RegExp(`(?<![\\p{L}\\p{N}])${term}(?![\\p{L}\\p{N}])`, "u").test(lower),
  );
};

/** Every string in a value, with its path, for the banned-terms scan. */
function* stringsIn(value: unknown, path: string): Generator<[string, string]> {
  if (typeof value === "string") {
    yield [path, value];
  } else if (Array.isArray(value)) {
    for (const [index, item] of value.entries())
      yield* stringsIn(item, `${path}[${index}]`);
  } else if (value !== null && typeof value === "object") {
    for (const [key, item] of Object.entries(value))
      yield* stringsIn(item, `${path}.${key}`);
  }
}

function checkEmail(
  email: Email,
  where: string,
  world: World,
  issues: string[],
) {
  const at = `${where} (${email.id})`;
  const clueIds = email.clues.map((clue) => clue.id);

  // Invariant 3: phishing has clues, legit has none.
  if (email.verdict === "phishing" && clueIds.length === 0) {
    issues.push(
      `${at}: phishing email must have at least one clue (invariant 3)`,
    );
  }
  if (email.verdict === "legit" && clueIds.length > 0) {
    issues.push(`${at}: legit email must have no clues (invariant 3)`);
  }

  // Invariant 4: every clue is referenced exactly once; every reference exists.
  const references: string[] = [];
  if (email.from.clue) references.push(email.from.clue);
  if (email.subject.clue) references.push(email.subject.clue);
  for (const link of email.links) if (link.clue) references.push(link.clue);
  for (const attachment of email.attachments) {
    if (attachment.clue) references.push(attachment.clue);
  }
  for (const match of email.body.matchAll(CLUE_MARKER)) {
    const markerId = match[1] ?? "";
    if (markerId === "") {
      issues.push(`${at}: clue marker without id in body (invariant 4)`);
    } else {
      references.push(markerId);
    }
  }
  for (const ref of new Set(references)) {
    if (!clueIds.includes(ref)) {
      issues.push(`${at}: reference to unknown clue "${ref}" (invariant 4)`);
    }
  }
  for (const clueId of clueIds) {
    const count = references.filter((ref) => ref === clueId).length;
    if (count !== 1) {
      issues.push(
        `${at}: clue "${clueId}" is referenced ${count} times, expected 1 (invariant 4)`,
      );
    }
  }
  if (new Set(clueIds).size !== clueIds.length) {
    issues.push(`${at}: duplicate clue ids (invariant 4)`);
  }

  // Invariant 5: body links and links[] match one-to-one.
  const bodyLinkIds = [...email.body.matchAll(LINK_MARKER)].map(
    (match) => match[1] ?? "",
  );
  const linkIds = email.links.map((link) => link.id);
  for (const bodyLinkId of bodyLinkIds) {
    if (!linkIds.includes(bodyLinkId)) {
      issues.push(
        `${at}: body uses link "${bodyLinkId}" which is not in links[] (invariant 5)`,
      );
    }
  }
  for (const linkId of linkIds) {
    if (!bodyLinkIds.includes(linkId)) {
      issues.push(
        `${at}: links[] entry "${linkId}" is never used in body (invariant 5)`,
      );
    }
  }

  // Invariant 8: the body parses into parts.
  try {
    const partCount = allParts(toParts(email)).length;
    // Invariant 9: clues are sparse enough that flagging blindly never pays.
    if (clueIds.length * PARTS_PER_CLUE > partCount) {
      issues.push(
        `${at}: ${clueIds.length} clues in ${partCount} clickable parts; at most one clue per ${PARTS_PER_CLUE} parts, so add ordinary sentences or remove a clue (invariant 9)`,
      );
    }
  } catch (error) {
    if (!(error instanceof ParseError)) throw error;
    issues.push(`${at}: ${error.message} (invariant 8)`);
  }

  // Invariant 6: legit senders come from the game world.
  if (email.verdict === "legit") {
    const knownDomains = world.companies.map((company) => company.domain);
    const knownAddresses = world.contacts.map((contact) => contact.address);
    const address = email.from.address.toLowerCase();
    if (
      !knownDomains.includes(domainOf(address)) &&
      !knownAddresses.includes(address)
    ) {
      issues.push(
        `${at}: legit sender ${email.from.address} is not a known company domain or contact (invariant 6)`,
      );
    }
  }
}

/**
 * Parses and validates all game content. Throws ContentError listing every
 * problem found, with file name and path, so authors can fix them in one go.
 */
export function validateContent(
  worldRaw: unknown,
  levelsRaw: Record<string, unknown>,
): Content {
  const issues: string[] = [];

  const worldResult = worldSchema.safeParse(worldRaw);
  if (!worldResult.success) {
    issues.push(`world.json: ${z.prettifyError(worldResult.error)}`);
  }

  const levels: Level[] = [];
  const levelFiles = new Map<Level, string>();
  for (const [file, raw] of Object.entries(levelsRaw)) {
    const result = levelSchema.safeParse(raw);
    if (result.success) {
      levels.push(result.data);
      levelFiles.set(result.data, file);
    } else {
      issues.push(`${file}: ${z.prettifyError(result.error)}`);
    }
  }

  // Structural errors make the invariant checks below unreliable.
  if (!worldResult.success || issues.length > 0) throw new ContentError(issues);
  const world = worldResult.data;
  levels.sort((a, b) => a.order - b.order);

  // Invariant 1: unique ids and consecutive order from 1.
  const levelIds = levels.map((level) => level.id);
  if (new Set(levelIds).size !== levelIds.length) {
    issues.push(`levels: duplicate level ids (invariant 1)`);
  }
  levels.forEach((level, index) => {
    if (level.order !== index + 1) {
      issues.push(
        `${levelFiles.get(level)}: order ${level.order}, expected ${index + 1} (orders must run 1, 2, 3 … without gaps or duplicates, invariant 1)`,
      );
    }
  });
  const emailIds = levels.flatMap((level) =>
    level.emails.map((email) => email.id),
  );
  const duplicateEmailIds = emailIds.filter(
    (emailId, index) => emailIds.indexOf(emailId) !== index,
  );
  for (const duplicate of new Set(duplicateEmailIds)) {
    issues.push(
      `levels: email id "${duplicate}" is used more than once (invariant 1)`,
    );
  }

  for (const level of levels) {
    const file = levelFiles.get(level) ?? level.id;

    // Invariant 2: six emails, at least two legit.
    if (level.emails.length !== EMAILS_PER_LEVEL) {
      issues.push(
        `${file}: has ${level.emails.length} emails, expected ${EMAILS_PER_LEVEL} (invariant 2)`,
      );
    }
    const legitCount = level.emails.filter(
      (email) => email.verdict === "legit",
    ).length;
    if (legitCount < MIN_LEGIT_PER_LEVEL) {
      issues.push(
        `${file}: has ${legitCount} legit emails, expected at least ${MIN_LEGIT_PER_LEVEL} (invariant 2)`,
      );
    }

    level.emails.forEach((email, index) =>
      checkEmail(email, `${file}: emails[${index}]`, world, issues),
    );
  }

  // Invariant 7: no real brands anywhere.
  const scans: [string, unknown][] = [
    ["world.json", world],
    ...levels.map((level): [string, unknown] => [
      levelFiles.get(level) ?? level.id,
      level,
    ]),
  ];
  for (const [file, value] of scans) {
    for (const [path, string] of stringsIn(value, "")) {
      const term = containsBannedTerm(string);
      if (term)
        issues.push(
          `${file}${path}: contains real brand "${term}" (invariant 7)`,
        );
    }
  }

  if (issues.length > 0) throw new ContentError(issues);
  return { world, levels };
}
