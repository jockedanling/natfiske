// @vitest-environment jsdom
import { render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { clickButton, renderApp, user } from "./test/appHarness.tsx";
import { ErrorBoundary } from "./ui/ErrorBoundary.tsx";

describe("feedback", () => {
  it("notes that found clues give no points when the verdict is wrong", async () => {
    renderApp();
    await clickButton("Börja spela");
    await clickButton(/Fraktia Kundtjänst/);
    const email = screen.getByRole("article", { name: "Mejl" });
    await user.click(
      within(email).getByRole("button", { name: "Fraktia Kundtjänst" }),
    );
    await clickButton("Flagga som misstänkt");
    await clickButton("Det är äkta");

    const feedback = screen.getByRole("region", {
      name: "Resultat för mejlet",
    });
    expect(
      within(feedback).getByRole("heading", { name: "Du nappade!" }),
    ).toHaveFocus();
    expect(within(feedback).getByText(/gav inga poäng/)).toBeInTheDocument();
    expect(
      within(feedback).getByText("Krokar du missade (3)"),
    ).toBeInTheDocument();
  });
});

describe("ErrorBoundary", () => {
  it("shows a reload button instead of a blank page", () => {
    vi.spyOn(console, "error").mockImplementation(() => undefined);
    const Broken = () => {
      throw new Error("boom");
    };
    render(
      <ErrorBoundary>
        <Broken />
      </ErrorBoundary>,
    );
    expect(
      screen.getByRole("button", { name: "Ladda om" }),
    ).toBeInTheDocument();
    expect(screen.getByText(/^Övningsspel:/)).toBeInTheDocument();
  });
});
