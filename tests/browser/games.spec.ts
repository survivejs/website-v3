import { expect, test } from "@playwright/test";

for (const [slug, language, firstWord] of [
  ["nachtwache", "German", "hallo"],
  ["sampo", "Finnish", "hei"],
  ["fables", "French", "le renard"],
]) {
  test(`the ${language} menu waits for the game module`, async ({ page }) => {
    const { promise, resolve } = Promise.withResolvers<void>();
    await page.route(/\/game(?:\.[a-f0-9]{16})?\.js$/, async (route) => {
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
    await expect(
      page.getByRole("button", { name: "Start game" })
    ).toBeVisible();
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

test("the first fable rewards a complete chapter with a bilingual story", async ({
  page,
}) => {
  await page.setViewportSize({ width: 1194, height: 725 });
  await page.goto("/games/fables/");
  await page.getByRole("button", { name: "Start game" }).click();
  for (const word of [
    "le renard",
    "le corbeau",
    "le fromage",
    "le bec",
    "la branche",
  ]) {
    const prompt = page.locator('#tags [lang="fr"]');
    await expect(prompt).toHaveText(word);
    await page.keyboard.type(word);
  }
  await expect(
    page.getByRole("heading", { name: "Le Corbeau et le Renard" })
  ).toBeVisible();
  await page.getByText("English", { exact: true }).click();
  await expect(page.locator(".fable details")).toContainText(
    "the fox catches the cheese"
  );
  await page.getByRole("button", { name: "Next chapter" }).click();
  await expect(page.locator("#count")).toHaveText("0 / 7");
});

test("French phone keyboard spells an elision with the accent layer", async ({
  page,
}) => {
  await page.setViewportSize({ width: 844, height: 320 });
  await page.goto("/games/fables/");
  await page.getByRole("button", { name: "Settings" }).click();
  await page.getByLabel("Accent help").uncheck();
  await page.getByRole("button", { name: "Done" }).click();
  await page.getByRole("button", { name: "Wordbook" }).click();
  await page.getByRole("searchbox").fill("ecole");
  await page
    .getByRole("button", { name: "Practise 1 word", exact: true })
    .click();
  for (const name of ["l", "'", "Accents", "é", "c", "o", "l", "e"]) {
    await page
      .locator("#keypad")
      .getByRole("button", { name, exact: true })
      .click();
  }
  await expect(
    page.getByRole("heading", { name: "Practice complete" })
  ).toBeVisible();
  await expect(page.locator("#content .wordrow")).toContainText("l’école");
  await expect(
    page.getByRole("button", { name: "Practise again" })
  ).toBeInViewport();
});

test("Dictée speaks the target in French and waits for the spelling", async ({
  page,
}) => {
  // CI has no installed French voice. Capture what the game requests.
  await page.addInitScript(() => {
    Object.defineProperty(window, "speechSynthesis", {
      value: {
        getVoices: () => [],
        cancel() {},
        speak(utterance: SpeechSynthesisUtterance) {
          document.body.dataset.spoken = utterance.lang + " " + utterance.text;
        },
      },
    });
    Object.defineProperty(window, "SpeechSynthesisUtterance", {
      value: class {
        text: string;
        constructor(text: string) {
          this.text = text;
        }
      },
    });
  });
  await page.goto("/games/fables/");
  await page.getByRole("button", { name: "Learn mode" }).click();
  await page.getByRole("button", { name: /Dictée/ }).click();
  await page.getByRole("button", { name: "Start game" }).click();
  await expect(page.locator("body")).toHaveAttribute(
    "data-spoken",
    "fr-FR le renard"
  );
  await expect(page.locator("#tags")).not.toContainText("le renard");
  await expect(page.locator("#tags .timer")).toHaveCount(0);
  await page.keyboard.type("le renard");
  await expect(page.locator("body")).toHaveAttribute(
    "data-spoken",
    "fr-FR le corbeau"
  );
});

test("returning visitors get the French flag and keyboard with old files cached", async ({
  page,
}) => {
  // A pre-Fables browser can serve a two-card stylesheet and a keyboard
  // without French support until those unversioned URLs expire.
  await page.route("**/games/chooser.css", (route) =>
    route.fulfill({
      contentType: "text/css",
      body: ".fr { background: none; }",
    })
  );
  await page.route("**/games/shared/touch.js", (route) => route.abort());
  await page.setViewportSize({ width: 844, height: 320 });
  await page.goto("/games/");
  const flag = page.locator(".fr");
  await expect(flag).toBeVisible();
  await expect(flag).toHaveCSS("background-image", /linear-gradient/);
  await page.getByRole("link", { name: /French/ }).click();
  await page.getByRole("button", { name: "Start game" }).click();
  await expect(
    page.getByRole("group", { name: "French keyboard" })
  ).toBeVisible();
  await expect(page.getByRole("button", { name: "Accents" })).toBeVisible();
});
