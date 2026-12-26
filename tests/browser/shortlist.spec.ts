import { readFile } from "node:fs/promises";
import { expect, test } from "@playwright/test";

const path = "/research/shortlist/";
const rss = path + "rss.xml";
const trends = path + "trends/";

test("filter the archive and read a dated synthesis on mobile", async ({ page }) => {
  // The filters work offline. Ignore shared third-party scripts and styles.
  await page.route("https://cdn.jsdelivr.net/**", route => route.abort());
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/research/");
  const link = page.getByRole("link", { name: "Friday Research Shortlist" }).first();
  await expect(link).toHaveAttribute("href", path);
  await expect(page.getByRole("link", { name: "Research trends" })).toHaveAttribute("href", trends);
  const subscribe = page.getByRole("link", { name: "Shortlist RSS", exact: true });
  await expect(subscribe).toBeVisible();
  await expect(subscribe).toHaveAttribute("href", rss);
  const alternates = page.locator('head link[rel="alternate"][type="application/rss+xml"]');
  expect(await alternates.evaluateAll(links => links.map(link => link.getAttribute("href"))))
    .toEqual(["/research/rss.xml", "/research/papers.xml", "/research/advisory.xml", rss]);
  await page.goto(path, { waitUntil: "domcontentloaded" });
  await expect(page).toHaveURL(path);
  await expect(page.getByRole("link", { name: "Read the latest synthesis" })).toHaveAttribute("href", trends);
  await expect(page.getByRole("link", { name: "Subscribe via RSS" })).toHaveAttribute("href", rss);
  await expect(page.locator(`head link[rel="alternate"][href="${rss}"]`)).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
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
  await expect(page.locator(".fr-rss")).toHaveAttribute("href", rss);
  await expect(page.locator(`head link[rel="alternate"][href="${rss}"]`)).toHaveCount(1);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

test("without JavaScript the archive still links to readings, issues and RSS", async ({browser}) => {
  const page = await browser.newPage({ javaScriptEnabled: false });
  await page.goto(path);
  await expect(page.locator(".fr-filters")).toBeHidden();
  await page.locator(".fr-week li summary").first().click();
  await expect(page.locator("li .fr-source").first()).toBeVisible();
  await expect(page.locator(".fr-rss")).toHaveAttribute("href", rss);
  await page.locator(".fr-permalink").first().click();
  await expect(page.locator(".fr-issue h1")).toBeVisible();
  await page.close();
});

test("research trends link studies in context and preserve earlier syntheses without JavaScript", async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 800 } });
  await page.route("https://cdn.jsdelivr.net/**", route => route.abort());
  await page.goto(trends);
  await expect(page).toHaveURL(trends);
  await expect(page.getByRole("heading", { name: "Research trends", level: 1 })).toBeVisible();
  await expect(page.locator(`head link[rel="alternate"][href="${rss}"]`)).toHaveCount(1);
  await expect(page.locator(".fr-latest h3").first()).toBeVisible();
  await expect(page.locator('head link[href^="/shortlist/archive.css"]'))
    .toHaveAttribute("href", /^\/shortlist\/archive\.css\?v=[a-f0-9]{16}$/);
  await expect(page.locator(".fr-contents ul li > a")).toHaveCount(await page.locator(".fr-latest h3").count());
  const rows = await page.locator(".fr-contents a").evaluateAll(links => links.map(link => {
    const { top, bottom, height } = link.getBoundingClientRect();
    return { top, bottom, height };
  }));
  for (const [i, row] of rows.entries()) {
    expect(row.height).toBeGreaterThanOrEqual(44);
    if (i) expect(row.top).toBeGreaterThan(rows[i - 1].bottom);
  }
  await page.locator(".fr-contents a").first().click();
  await expect(page.locator(".fr-latest [id^='theme-']").first()).toBeInViewport();
  const snapshot = page.locator("#trends-2026-12-25");
  if (await snapshot.locator("summary").count()) await snapshot.locator("summary").click();
  const study = snapshot.getByRole("link", {name: "September’s Affora study"});
  await expect(study).toBeVisible();
  await expect(study).toHaveAttribute("href", "https://arxiv.org/abs/2609.19125");
  const august = page.locator("#trends-2026-08-28");
  await august.locator("summary").click();
  await expect(august.locator("h3").first()).toBeVisible();
  await expect(august.locator("p a").first()).toHaveAttribute("href", /^https:/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await august.locator(".fr-source").click();
  await expect(page).toHaveURL(path + "2026-08-28/#trends");
  await expect(page.locator("#trends a.fr-source")).toHaveAttribute("href", trends);
  await page.close();
});

test("export only the filtered reading and follow its permanent link", async ({ page }) => {
  await page.route("https://cdn.jsdelivr.net/**", route => route.abort());
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(path);
  await expect(page.locator("#content")).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await page.getByRole("searchbox", { name: "Search readings" }).fill("Spec Decay in OpenSpec");
  await expect(page.locator(".fr-week li:visible")).toHaveCount(1);
  for (const format of ["BibTeX", "RIS"]) {
    const promise = page.waitForEvent("download");
    await page.getByRole("button", { name: format }).click();
    const file = await promise;
    const content = await readFile(await file.path(), "utf8");
    expect(content.match(/^(?:@misc\{|TY  - )/gm)).toHaveLength(1);
    expect(content).toContain("arxiv-2612.40537");
  }
  const reading = page.locator(".fr-week li:visible");
  await reading.locator("summary").click();
  await reading.getByText("Cite & explore").click();
  await expect(page).toHaveURL(path + "readings/arxiv-2612-40537/");
  await expect(page.locator("h1")).toContainText("Spec Decay in OpenSpec");
  await expect(page.getByRole("link", { name: "RIS", exact: true })).toHaveAttribute("href", /40537\.ris$/);
});

test("follow a thread by keyboard to its study design and lesson without scripting", async ({ browser }) => {
  const page = await browser.newPage({ javaScriptEnabled: false, viewport: { width: 320, height: 800 } });
  await page.route("https://cdn.jsdelivr.net/**", route => route.abort());
  await page.goto(path);
  const thread = path + "threads/agent-interfaces/";
  await page.getByRole("link", { name: "Threads", exact: true }).click();
  await expect(page).toHaveURL(path + "threads/");
  await page.locator(`.fr-library h2 a[href="${thread}"]`).press("Enter");
  await expect(page).toHaveURL(thread);
  await expect(page.locator(".fr-step p a").first()).toHaveAttribute("href", /^https:/);
  await page.getByText("Study design →").press("Enter");
  await expect(page).toHaveURL(path + "questions/#agent-interfaces");
  // Check that the fragment lands below the sticky site navigation.
  await expect.poll(() => page.locator("#agent-interfaces h2").evaluate(heading => {
    const box = heading.getBoundingClientRect();
    const masthead = document.querySelector(".site-masthead")!.getBoundingClientRect();
    return box.top >= masthead.bottom && box.top < window.innerHeight;
  })).toBe(true);
  await page.locator(`#agent-interfaces a[href="${thread}"]`).press("Enter");
  await expect(page).toHaveURL(thread);
  await page.getByText("Teaching exercise →").press("Enter");
  await expect(page).toHaveURL(path + "teaching/#agent-interfaces");
  await expect(page.locator("#agent-interfaces .fr-prompt")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.close();
});
