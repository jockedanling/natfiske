import { expect, test, type Locator } from "@playwright/test";

const press = async (locator: Locator, isMobile: boolean) => {
  if (isMobile) await locator.tap();
  else await locator.click();
};

test("selecting the link shows its real address in the inspector", async ({
  page,
  isMobile,
}) => {
  await page.goto("./");
  await press(
    page.getByRole("button", { name: "vår säkra betalsida" }),
    isMobile,
  );

  const inspector = page.getByRole("complementary", { name: "Granskning" });
  await expect(
    inspector.getByText("https://fraktia.betala-tull.xyz/sv/29kr"),
  ).toBeVisible();
});

test("flagging clues and reporting phishing shows hits, misses and false flags", async ({
  page,
  isMobile,
}) => {
  await page.goto("./");
  const inspector = page.getByRole("complementary", { name: "Granskning" });
  const flag = inspector.getByRole("button", { name: "Flagga som misstänkt" });

  // One real clue (sender) and one false flag (a harmless sentence).
  await press(
    page.getByRole("button", { name: "Fraktia Kundtjänst" }),
    isMobile,
  );
  await press(flag, isMobile);
  await press(
    page.getByRole("button", { name: "Tack för att du väljer Fraktia." }),
    isMobile,
  );
  await press(flag, isMobile);

  await press(
    page.getByRole("button", { name: "Rapportera som phishing" }),
    isMobile,
  );

  await expect(inspector.getByText("Rätt, det var phishing!")).toBeVisible();
  // 100 (verdict) + 50 (one hit) - 25 (one false flag) = 125 of 300.
  await expect(inspector.getByText("Poäng: 125 av 300")).toBeVisible();
  await expect(inspector.getByText("Fel avsändardomän:")).toBeVisible();
  await expect(inspector.getByText("Falsk brådska:")).toBeVisible();
  await expect(
    inspector.getByText("”Tack för att du väljer Fraktia.” (−25)"),
  ).toBeVisible();
});

test("a sentence part can be selected with the keyboard", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "keyboard navigation is a desktop concern");
  await page.goto("./");
  const sentence = page.getByRole("button", {
    name: "Tack för att du väljer Fraktia.",
  });
  await sentence.focus();
  await page.keyboard.press("Enter");
  const inspector = page.getByRole("complementary", { name: "Granskning" });
  await expect(
    inspector.getByText("Tack för att du väljer Fraktia."),
  ).toBeVisible();
});
