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

test("the profile links research and teaching to published work and the MSc thesis", async ({
  page,
}) => {
  await page.goto("/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    "Juho Vepsäläinen"
  );
  const profile = page.getByRole("navigation", { name: "Profile" });
  await expect(profile).toHaveCSS("display", "flex");
  await profile.getByRole("link", { name: "Research" }).click();
  await expect(page.locator("#research-directions")).toBeInViewport();
  await expect(page.locator(".home-directions li")).toHaveCount(3);
  await expect(page.locator(".home-lead .paper-credit")).toContainText(
    "ACM Transactions on the Web"
  );
  await expect(
    page.locator(".home-lead a[href='https://doi.org/10.1145/3836737']")
  ).toBeVisible();
  await expect(page.locator(".home-papers")).toContainText(
    "Journal of Web Engineering"
  );
  await expect(page.locator(".home-papers")).toContainText(
    "Software: Practice and Experience · 2026 · Accepted for publication"
  );
  await profile.getByRole("link", { name: "Teaching" }).click();
  await expect(page.locator("#teaching")).toBeInViewport();
  await page.getByRole("link", { name: "MSc thesis", exact: true }).click();
  await expect(page.locator(".thesis-entry[open]:target")).toContainText(
    "Pyry Pohjalainen"
  );
});

test("research directions use each linked paper’s question and summary", async ({
  page,
}) => {
  await page.goto("/");
  const directions = await page
    .locator(".home-directions li")
    .evaluateAll((cards) =>
      cards.map((card) => ({
        url: card.querySelector("a")!.href,
        question: card.querySelector("h3")!.innerText,
        summary: card.querySelector("p:not(.home-label)")!.textContent!,
      }))
    );
  expect(new Set(directions.map(({ url }) => url)).size).toBe(3);
  for (const { url, question, summary } of directions) {
    await page.goto(url);
    const header = page.locator("article header");
    await expect(header.locator("h1")).toHaveText(question);
    await expect(header.locator("p").last()).toHaveText(summary);
  }
});

test("the teaching section links to the coauthored journal article", async ({
  page,
}) => {
  await page.goto("/#teaching");
  await page.getByRole("link", { name: "AI Magazine" }).click();
  await expect(page).toHaveURL("/research/ai-in-web-development/");
  await expect(page.locator("article .paper-credit")).toContainText(
    "Pyry Pohjalainen and Juho Vepsäläinen"
  );
});

test("the profile links to the project timeline on About me", async ({
  page,
}) => {
  await page.goto("/");
  const profile = page.getByRole("navigation", { name: "Profile" });
  await profile.getByRole("link", { name: "About me" }).click();
  await expect(page.locator(".home-timeline li")).toHaveCount(4);
  await expect(page.locator("html")).toHaveJSProperty(
    "scrollWidth",
    viewport.width
  );
});
