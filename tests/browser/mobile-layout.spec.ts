import { expect, test } from "@playwright/test";

test("the mobile footer has room below the final research section", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("/research/");

  const lastSection = await page.locator("main section").last().boundingBox();
  const footer = page.getByRole("contentinfo");
  const footerBox = await footer.boundingBox();
  const about = await footer
    .getByRole("heading", { name: "About" })
    .boundingBox();

  expect(
    footerBox!.y - (lastSection!.y + lastSection!.height)
  ).toBeGreaterThanOrEqual(24);
  expect(about!.x).toBe(lastSection!.x);
  expect(about!.width).toBe(lastSection!.width);
});

for (const path of [
  "/blog/motorcycle-interview/",
  "/books/react/implementing-kanban/drag-and-drop/",
]) {
  test(`the page fits a narrow phone on ${path}`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 844 });
    await page.goto(path);

    const width = await page.evaluate(
      () => document.documentElement.scrollWidth
    );
    expect(width).toBe(320);
  });
}
