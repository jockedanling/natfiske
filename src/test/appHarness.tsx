import { cleanup, render, screen, within } from "@testing-library/react";
import { userEvent } from "@testing-library/user-event";
import { afterEach, beforeEach, vi } from "vitest";
import { App } from "../App.tsx";
import { content as realContent } from "../content/index.ts";
import { allParts, toParts } from "../engine/parts.ts";
import type { Content, Email, Level } from "../engine/schema.ts";

export const level1 = realContent.levels[0];
if (!level1) throw new Error("level 1 is missing");

// Level 2 exists only in this fixture, so unlocking can be tested before M3.
const level2: Level = {
  ...level1,
  id: "level-2",
  order: 2,
  title: "Fixturnivå",
  emails: level1.emails.map((email) => ({ ...email, id: `l2-${email.id}` })),
};
export const content: Content = { ...realContent, levels: [level1, level2] };

beforeEach(() => {
  window.localStorage.clear();
  // Browser APIs that jsdom does not implement.
  vi.stubGlobal("scrollTo", vi.fn());
  vi.stubGlobal("matchMedia", () => ({ matches: false }));
  Element.prototype.scrollIntoView = vi.fn();
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
});

export const renderApp = () =>
  render(<App content={content} storage={window.localStorage} />);
// The pointer-events check walks every ancestor's computed style, which is
// slow in jsdom. Real clickability is covered by the Playwright tests.
export const user = userEvent.setup({ delay: null, pointerEventsCheck: 0 });

export const clickButton = (name: string | RegExp) =>
  user.click(screen.getByRole("button", { name }));

/**
 * Role queries are slow in jsdom, so the long play-through loops find buttons
 * by text. The tests' own steps and assertions still use roles.
 */
const clickText = (text: string) => user.click(screen.getByText(text));

/** Plays one email with the right verdict, optionally flagging every clue. */
export async function playEmail(
  email: Email,
  index: number,
  flagClues: boolean,
) {
  const inbox = screen.getByRole("navigation", { name: "Inkorg" });
  const item = within(inbox).getAllByRole("button")[index];
  if (!item) throw new Error(`no email ${index}`);
  await user.click(item);
  for (const part of flagClues ? allParts(toParts(email)) : []) {
    if (!part.clueId) continue;
    const element = document.querySelector(`[data-part-id="${part.id}"]`);
    if (!element) throw new Error(`no part ${part.id}`);
    await user.click(element);
    await clickText("Flagga som misstänkt");
  }
  await clickText(
    email.verdict === "phishing" ? "Rapportera som phishing" : "Det är äkta",
  );
}

export async function playLevel1(flagClues: boolean) {
  for (const [index, email] of level1?.emails.entries() ?? []) {
    await playEmail(email, index, flagClues);
    await clickText("Fortsätt");
  }
}
