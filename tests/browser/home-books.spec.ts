import { expect, test, type Locator } from "@playwright/test";

const books = ["webpack", "maintenance", "react"];
const viewport = { width: 320, height: 844 };
test.use({ viewport });

async function expectCoverToLoad(image: Locator) {
  await image.scrollIntoViewIfNeeded();
  await expect
    .poll(() => image.evaluate((img: HTMLImageElement) => img.naturalWidth))
    .toBeGreaterThan(0);
}

test("the homepage energy comparison links to the study summary", async ({
  page,
}) => {
  await page.goto("/");
  const comparison = page.getByRole("figure", {
    name: /energy per homepage load/i,
  });
  await expect(comparison).toContainText("Fresh load");
  await expect(comparison).toContainText("Cached load");
  await expect(page.locator("html")).toHaveJSProperty(
    "scrollWidth",
    viewport.width
  );
  await page.getByRole("link", { name: "Read the study" }).click();
  await expect(page).toHaveURL("/research/front-end-web-energy/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "How much energy does a page load use?"
  );
});

test("each catalog cover loads and links to the corresponding book", async ({
  page,
}) => {
  await page.goto("/books/");
  const catalog = page.getByRole("main");
  await expect(page.locator("html")).toHaveJSProperty(
    "scrollWidth",
    viewport.width
  );
  for (const book of books) {
    const coverLink = catalog.getByRole("link").filter({
      has: page.getByRole("img", { name: new RegExp(book, "i") }),
    });
    await expect(coverLink).toHaveAttribute("href", `/books/${book}/`);
    await expectCoverToLoad(coverLink.getByRole("img"));
  }
});

for (const book of books) {
  test(`the ${book} overview offers a working reading link in the mobile viewport`, async ({
    page,
  }) => {
    await page.goto(`/books/${book}/`);
    const overview = page.getByRole("main");
    const read = overview.getByRole("link", {
      name: "Read the book",
      exact: true,
    });
    await expect(read).toBeInViewport({ ratio: 1 });
    await expect(page.locator("html")).toHaveJSProperty(
      "scrollWidth",
      viewport.width
    );
    await expectCoverToLoad(
      overview.getByRole("img", { name: new RegExp(book, "i") })
    );
    await read.click();
    await expect(page).toHaveURL(`/books/${book}/introduction/`);
    await expect(
      page.getByRole("heading", { name: /introduction/i, level: 1 })
    ).toBeVisible();
  });
}
