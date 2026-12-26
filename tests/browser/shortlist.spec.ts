import { expect, test } from "@playwright/test";

const path = "/research/shortlist/";
test("filter the archive and read a dated synthesis on mobile", async ({ page }) => {
  // The filters work offline. Ignore shared third-party scripts and styles.
  await page.route("https://cdn.jsdelivr.net/**", route => route.abort());
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/research/");
  const link = page.getByRole("link", { name: "Friday Research Shortlist" }).first();
  await expect(link).toHaveAttribute("href", path);
  await page.goto(path, { waitUntil: "domcontentloaded" });
  await expect(page).toHaveURL(path);
  const search = page.getByRole("searchbox", { name: "Search readings" });
  await search.fill("Spec Decay in OpenSpec");
  const matches = page.locator(".fr-week li:visible");
  await expect(matches.first()).toContainText("Spec Decay in OpenSpec");
  await page.getByLabel("Filter by topic").selectOption("Energy");
  await expect(matches).toHaveCount(0);
  await page.getByRole("button", { name: "Clear filters" }).click();
  await expect(search).toHaveValue("");
  await expect(search).toBeFocused();
  const week = page.locator("#week-2026-12-25");
  await expect(week.locator("li:visible")).toHaveCount(7);
  await week.locator("li summary").first().click();
  await expect(week.locator("li .fr-source").first()).toHaveAttribute("href", /^https:/);
  await week.locator(".fr-trends summary").click();
  await week.getByText("Link to this synthesis").click();
  await expect(page).toHaveURL(path + "2026-12-25/#trends");
  await expect(page.locator("#trends h3")).toHaveCount(4);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("without JavaScript the archive still links to readings, issues and RSS", async ({browser}) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(path);
  await expect(page.locator(".fr-filters")).toBeHidden();
  await page.locator(".fr-week li summary").first().click();
  await expect(page.locator("li .fr-source").first()).toBeVisible();
  await expect(page.locator(".fr-rss")).toHaveAttribute("href", path + "rss.xml");
  await page.locator(".fr-permalink").first().click();
  await expect(page.locator(".fr-issue h1")).toBeVisible();
  await page.close();
});
