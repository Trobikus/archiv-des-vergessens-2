import { expect, test } from "@playwright/test";

test("client smoke: intro → character select", async ({ page }) => {
  const pageErrors: string[] = [];
  page.on("pageerror", (error) => {
    pageErrors.push(error.message);
  });

  await page.goto("/");

  await expect(page).toHaveTitle("Archiv des Vergessens");
  await expect(page.getByTestId("intro-view")).toBeVisible();

  const skip = page.getByTestId("intro-skip");
  const charSelect = page.getByTestId("character-select");
  const patchNotes = page.getByTestId("patchnotes");

  // Boot may finish before the full intro: skip appears. Or intro auto-exits
  // to the character select — the game boots straight into local play.
  await Promise.race([
    skip.waitFor({ state: "visible", timeout: 60_000 }).then(async () => {
      await skip.click();
    }),
    patchNotes.waitFor({ state: "visible", timeout: 60_000 }),
  ]);

  // Patchnotes erscheinen einmal nach einem Update, vor der Charakterauswahl.
  await expect(patchNotes).toBeVisible({ timeout: 30_000 });
  await page.getByTestId("patchnotes-ok").click();
  await expect(patchNotes).toBeHidden();

  await expect(charSelect).toBeVisible({ timeout: 30_000 });
  expect(pageErrors).toEqual([]);
});
