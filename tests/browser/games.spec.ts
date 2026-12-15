import { expect, test } from "@playwright/test";

for (const [slug, language, firstWord] of [
  ["nachtwache", "German", "hallo"],
  ["sampo", "Finnish", "hei"],
]) {
  test(`the ${language} menu waits for the game module`, async ({ page }) => {
    const { promise, resolve } = Promise.withResolvers<void>();
    await page.route("**/game.js", async (route) => {
      await promise;
      await route.continue();
    });
    await page.goto(`/games/${slug}/`, { waitUntil: "commit" });
    try {
      await expect(page.getByRole("status")).toHaveText("Loading game…");
      await expect(page.locator("#start")).toBeHidden();
    } finally {
      resolve();
    }
    await expect(page.getByRole("button", { name: "Start game" })).toBeVisible();
    await expect(page.locator("#startup")).toBeHidden();
  });

  test(`play the first ${language} word from the unlisted game picker`, async ({
    page,
  }) => {
    await page.setViewportSize({ width: 1194, height: 700 });
    await page.goto("/games/");
    await page.getByRole("link", { name: new RegExp(language) }).click();
    await expect(page).toHaveURL(`/games/${slug}/`);
    await page.getByRole("button", { name: "Start game" }).click();
    await expect(page.locator("#message")).toContainText("Type or tap");
    await page.keyboard.type(firstWord);
    await expect(page.locator("#count")).toHaveText("1 / 5");
  });
}

test("the games are absent from the homepage and sitemap", async ({
  page,
  request,
}) => {
  await page.goto("/");
  await expect(page.locator('a[href*="/games/"]')).toHaveCount(0);
  const sitemap = await request.get("/sitemap.xml");
  expect(sitemap.ok()).toBe(true);
  expect(await sitemap.text()).not.toContain("survivejs.com/games/");
});
