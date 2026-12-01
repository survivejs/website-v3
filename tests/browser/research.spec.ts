import { expect, test } from "@playwright/test";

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
