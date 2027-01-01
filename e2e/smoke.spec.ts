import { expect, test } from "@playwright/test";

test("shows the title, Tailwind styling and the fiction disclaimer", async ({
  page,
}) => {
  await page.goto("./");

  const heading = page.getByRole("heading", { level: 1, name: "Nätfiske" });
  await expect(heading).toBeVisible();
  // White is not the default text colour, so this proves Tailwind is applied.
  await expect(heading).toHaveCSS("color", "rgb(255, 255, 255)");

  await expect(
    page.getByText(
      "Övningsspel: alla avsändare, företag och personer är påhittade.",
    ),
  ).toBeVisible();
});
