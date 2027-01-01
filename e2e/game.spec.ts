import { expect, test, type Locator, type Page } from "@playwright/test";
import world from "../src/content/world.json" with { type: "json" };

const press = async (locator: Locator, isMobile: boolean) => {
  if (isMobile) await locator.tap();
  else await locator.click();
};

const inbox = (page: Page) => page.getByRole("navigation", { name: "Inkorg" });
const inspector = (page: Page) =>
  page.getByRole("complementary", { name: "Granskning" });
const feedback = (page: Page) =>
  page.getByRole("region", { name: "Resultat för mejlet" });

const startGame = async (page: Page, isMobile: boolean) => {
  await page.goto("./");
  await press(page.getByRole("button", { name: "Börja spela" }), isMobile);
};

const openFraktia = async (page: Page, isMobile: boolean) => {
  await startGame(page, isMobile);
  await press(
    inbox(page).getByRole("button", { name: /Fraktia Kundtjänst/ }),
    isMobile,
  );
  await expect(page.getByRole("article", { name: "Mejl" })).toBeVisible();
};

test("selecting a link shows its real address and never navigates", async ({
  page,
  isMobile,
}) => {
  await openFraktia(page, isMobile);
  const url = page.url();
  const link = page.getByRole("button", { name: "vår säkra betalsida" });
  await press(link, isMobile);

  const address = inspector(page).getByText(
    "https://fraktia.betala-tull.xyz/sv/29kr",
  );
  await expect(address).toBeVisible();
  expect(page.url()).toBe(url);
  await expect(page.locator("a[href]")).toHaveCount(0);

  await press(link, isMobile);
  await expect(address).toBeHidden();
});

test("flags count towards the verdict, which locks the email", async ({
  page,
  isMobile,
}) => {
  await openFraktia(page, isMobile);
  const email = page.getByRole("article", { name: "Mejl" });
  const sender = email.getByRole("button", { name: "Fraktia Kundtjänst" });
  const harmless = email.getByRole("button", {
    name: "Tack för att du väljer Fraktia.",
  });
  const flag = inspector(page).getByRole("button", {
    name: "Flagga som misstänkt",
  });

  for (const part of [sender, harmless]) {
    await press(part, isMobile);
    await press(flag, isMobile);
    await expect(part).toHaveAttribute("aria-pressed", "true");
  }
  await press(
    email.getByRole("button", { name: "Rapportera som phishing" }),
    isMobile,
  );

  // 100 (verdict) + 50 (one hit) - 25 (one false flag) = 125 of 300.
  await expect(feedback(page).getByText("125 av 300 p")).toBeVisible();
  // Every clue is explained, and the exact phrase is marked in the email.
  await expect(feedback(page).getByText("Krokar du hittade (1)")).toBeVisible();
  await expect(feedback(page).getByText("Krokar du missade (3)")).toBeVisible();
  await expect(feedback(page).getByText("Falsklarm (1)")).toBeVisible();
  await expect(email.locator("mark")).toHaveText(/^Om avgiften inte betalas/);
  await expect(email.getByText("(krok du missade)")).toHaveCount(3);
  await expect(email.getByRole("button", { name: "Det är äkta" })).toBeHidden();

  await press(
    feedback(page).getByRole("button", { name: "Fortsätt" }),
    isMobile,
  );
  await expect(
    inbox(page).getByRole("button", { name: /Fraktia.*Rätt dom, 125 p/ }),
  ).toBeVisible();
});

test("a finished level is saved and shown after a reload", async ({
  page,
  isMobile,
}) => {
  await startGame(page, isMobile);
  const items = inbox(page).getByRole("button");
  await expect(items).toHaveCount(6);
  for (let index = 0; index < 6; index += 1) {
    await press(items.nth(index), isMobile);
    await press(page.getByRole("button", { name: "Det är äkta" }), isMobile);
    await press(
      feedback(page).getByRole("button", { name: "Fortsätt" }),
      isMobile,
    );
  }
  await expect(
    page.getByRole("heading", { name: "Inga stjärnor den här gången" }),
  ).toBeVisible();
  await page.reload();
  await press(page.getByRole("button", { name: "Fortsätt spela" }), isMobile);
  // Two of the six emails are legitimate: 2 x 100 points.
  const level = page.getByRole("button", { name: /Nivå 1:.*Bästa: 200 p/ });
  await expect(level).toBeVisible();
  await press(level, isMobile);
  await expect(inbox(page).getByText("Oläst")).toHaveCount(6);
});

test("every part can be reached with Tab and selected with Enter", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "keyboard navigation is a desktop concern");
  await openFraktia(page, isMobile);
  const parts = page.locator("[data-part-id]");
  const count = await parts.count();
  expect(count).toBeGreaterThan(5);
  for (let index = 0; index < count; index += 1) {
    await page.keyboard.press("Tab");
    await expect(parts.nth(index)).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(
      inspector(page).getByRole("button", { name: "Flagga som misstänkt" }),
    ).toBeVisible();
    await page.keyboard.press("Enter");
    await expect(inspector(page).getByText(/^Välj något/)).toBeVisible();
  }
});

test("the status bar shows a link's address on hover and keyboard focus", async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, "touch devices have no hover");
  await openFraktia(page, isMobile);
  const link = page.getByRole("button", { name: "vår säkra betalsida" });
  const status = page.getByRole("status", { name: "Länkadress" });

  await link.hover();
  await expect(status).toHaveText("https://fraktia.betala-tull.xyz/sv/29kr");
  await page.mouse.move(0, 0);
  await expect(status).toBeHidden();

  for (let i = 0; i < 20; i += 1) {
    await page.keyboard.press("Tab");
    if (await link.and(page.locator(":focus")).count()) break;
  }
  await expect(status).toBeVisible();
});

test("the bottom sheet never covers the selected part, and nothing overflows at 360 px", async ({
  page,
  isMobile,
}) => {
  test.skip(!isMobile, "the bottom sheet only exists on small screens");
  await page.setViewportSize({ width: 360, height: 640 });
  await openFraktia(page, isMobile);
  for (const part of await page.locator("[data-part-id]").all()) {
    await part.tap();
    await expect(part).toBeInViewport();
    const sheetTop = (await inspector(page).boundingBox())?.y ?? 0;
    const box = await part.boundingBox();
    expect((box?.y ?? 0) + (box?.height ?? 0)).toBeLessThanOrEqual(sheetTop);
    await inspector(page).getByRole("button", { name: "Stäng" }).tap();
  }
  // A string, because e2e/ is type-checked without the DOM types.
  const overflow = await page.evaluate<number>(
    "document.documentElement.scrollWidth - document.documentElement.clientWidth",
  );
  expect(overflow).toBe(0);
});

test("known senders lists the whole game world, also while reading an email", async ({
  page,
  isMobile,
}) => {
  await startGame(page, isMobile);
  await expect(
    page.getByText(world.player.name, { exact: true }),
  ).toBeVisible();
  const trigger = page.getByRole("button", { name: "Kända avsändare" });
  const dialog = page.getByRole("dialog", { name: "Kända avsändare" });

  await press(trigger, isMobile);
  for (const { name, domain } of world.companies) {
    await expect(
      dialog.getByRole("listitem").filter({ hasText: name }).getByText(domain),
    ).toBeVisible();
  }
  for (const { address } of world.contacts) {
    await expect(dialog.getByText(address)).toBeVisible();
  }
  await press(dialog.getByRole("button", { name: "Stäng" }), isMobile);
  await expect(dialog).toBeHidden();

  await press(
    inbox(page).getByRole("button", { name: /Fraktia Kundtjänst/ }),
    isMobile,
  );
  await press(trigger, isMobile);
  await expect(dialog.getByText("fraktia.se", { exact: true })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(page.getByRole("article", { name: "Mejl" })).toBeVisible();
});
