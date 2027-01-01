// @vitest-environment jsdom
import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { App } from "./App.tsx";
import { PROGRESS_KEY } from "./engine/progress.ts";
import {
  clickButton,
  content,
  level1,
  playEmail,
  playLevel1,
  renderApp,
} from "./test/appHarness.tsx";

describe("progress and unlocking", () => {
  it("unlocks level 2 after a good run and remembers it after a reload", async () => {
    const { unmount } = renderApp();
    await clickButton("Börja spela");
    await playLevel1(true);
    expect(screen.getByText("3 av 3 stjärnor")).toBeInTheDocument();
    expect(screen.getByText(/Fixturnivå, är upplåst/)).toBeInTheDocument();

    unmount();
    renderApp();
    await clickButton("Fortsätt spela");
    expect(
      screen.getByRole("button", { name: /Nivå 1:.*3 av 3.*Bästa:/ }),
    ).toBeInTheDocument();
    await clickButton(/Nivå 2:/);
    expect(screen.getByText("Nivå 2: Fixturnivå")).toBeInTheDocument();
  });

  it("keeps level 2 locked without a star and says what is needed", async () => {
    renderApp();
    await clickButton("Börja spela");
    await playLevel1(false);
    expect(screen.getByText("0 av 3 stjärnor")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Nästa nivå" })).toBeNull();

    await clickButton("Till nivåerna");
    expect(screen.queryByRole("button", { name: /Nivå 2/ })).toBeNull();
    expect(
      screen.getByText("Få minst 1 stjärna på nivå 1 för att låsa upp."),
    ).toBeInTheDocument();
  });

  it("starts the next level from the result", async () => {
    renderApp();
    await clickButton("Börja spela");
    await playLevel1(true);
    await clickButton("Nästa nivå");
    expect(screen.getByText("Nivå 2: Fixturnivå")).toBeInTheDocument();
    expect(screen.getAllByText("Oläst")).toHaveLength(6);
  });

  it("resets progress only after confirmation", async () => {
    const saved = {
      version: 1,
      levels: { "level-1": { bestPoints: 900, stars: 2 } },
    };
    window.localStorage.setItem(PROGRESS_KEY, JSON.stringify(saved));
    renderApp();
    await clickButton("Fortsätt spela");

    await clickButton("Nollställ framsteg");
    await clickButton("Behåll dem");
    expect(screen.getByRole("button", { name: /Nivå 2/ })).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Nollställ framsteg" }),
    ).toHaveFocus();

    await clickButton("Nollställ framsteg");
    await clickButton("Ja, nollställ");
    expect(screen.queryByRole("button", { name: /Nivå 2/ })).toBeNull();
    expect(
      JSON.parse(window.localStorage.getItem(PROGRESS_KEY) ?? "null"),
    ).toEqual({ version: 1, levels: {} });
  });

  it("does not save a level that is abandoned halfway", async () => {
    renderApp();
    await clickButton("Börja spela");
    const [first] = level1?.emails ?? [];
    if (!first) throw new Error("no emails");
    await playEmail(first, 0, false);
    await clickButton("Avsluta nivån");
    await clickButton("Ja, avsluta");
    expect(screen.getByText("Inte spelad")).toBeInTheDocument();
    expect(window.localStorage.getItem(PROGRESS_KEY)).toBeNull();
  });

  it("works without storage", async () => {
    render(<App content={content} storage={undefined} />);
    await clickButton("Börja spela");
    await playLevel1(true);
    await clickButton("Till nivåerna");
    expect(screen.getByRole("button", { name: /Nivå 2/ })).toBeInTheDocument();
  });
});
