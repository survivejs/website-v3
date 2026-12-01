import { expect, test } from "@playwright/test";

test("filtered papers link to their summaries and original publications", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/research/#selected-papers");
  await page
    .getByRole("button", { name: "Energy consumption", exact: true })
    .click();
  const entry = page.locator("#paper-results details").filter({
    has: page.getByRole("link", { name: /^Evaluating Front-end/ }),
  });
  await entry.locator("summary").focus();
  await page.keyboard.press("Enter");
  await expect(
    entry.getByRole("link", { name: /^Read about energy/ })
  ).toHaveAttribute("href", /^https:/);
  await entry.getByRole("link", { name: /^Evaluating Front-end/ }).click();
  await expect(page).toHaveURL(/\/research\/front-end-web-energy\/$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "How much energy does a page load use?"
  );
});

test("a paper's direct URL includes its findings, abstract and source", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto("/research/front-end-web-energy/");
  await expect(page.locator("figure")).toContainText("3.5 mWh");
  await page.getByText("Original abstract", { exact: true }).click();
  await expect(page.locator("article details p")).toBeVisible();
  await expect(
    page.getByRole("link", { name: /^Read the paper/ })
  ).toHaveAttribute("href", /^https:/);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320
  );
  await page.getByRole("link", { name: "Selected papers" }).click();
  await expect(page).toHaveURL(/\/research\/#selected-papers$/);
});

test("research headings have shareable permalinks", async ({ page }) => {
  await page.goto("/research/");

  for (const heading of await page
    .locator(".research-page :is(h2, h3)")
    .all()) {
    const id = await heading.getAttribute("id");
    expect(id).toBeTruthy();
    await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    await expect(
      heading.getByRole("link", { name: /^Link to / })
    ).toHaveAttribute("href", `#${id}`);
  }

  const fragment = "#ontology-driven-development";
  await page
    .getByRole("link", { name: "Link to Ontology-driven development (MSc)" })
    .click();
  await expect(page).toHaveURL(`/research/${fragment}`);
  await page.goto("about:blank");
  await page.goto(`/research/${fragment}`);
  await expect(page.locator("h3:target")).toContainText(
    "Ontology-driven development"
  );
  await expect(page.locator("h3:target")).toBeInViewport();
});
