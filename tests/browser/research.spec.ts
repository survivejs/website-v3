import { expect, test } from "@playwright/test";

test("research feeds offer all updates or just papers or advised theses", async ({
  page,
  request,
}) => {
  await page.goto("/research/");
  const master = "/research/rss.xml";
  const alternate = page.locator(
    'head link[rel="alternate"]:is([type="application/rss+xml"], [type="application/atom+xml"])'
  );
  await expect(alternate.first()).toHaveAttribute("href", master);

  const listedItems = (selector: string) =>
    page.locator(selector).evaluateAll((links) =>
      links.map((link) => {
        const url = new URL(link.getAttribute("href")!, "https://survivejs.com")
          .href;
        return {
          title: link.textContent?.trim().replace(/\s+/g, " "),
          link: url,
          guid: url,
        };
      })
    );
  const papers = await listedItems("#paper-results summary a");
  const theses = await listedItems('#thesis-results summary a[href^="https:"]');
  expect(papers.length).toBeGreaterThan(0);
  expect(theses.length).toBeGreaterThan(0);

  for (const [path, items] of [
    [master, [...papers, ...theses]],
    ["/research/papers.xml", papers],
    ["/research/advisory.xml", theses],
  ] as const) {
    const subscription = page
      .locator(`.research-page a[href="${path}"]`)
      .first();
    await expect(subscription).toBeVisible();
    await expect(subscription).toHaveAccessibleName(/\S/);
    await expect(
      page.locator(
        `head link[rel="alternate"][type="application/rss+xml"][href="${path}"]`
      )
    ).toHaveCount(1);

    const response = await request.get(path);
    expect(response.status()).toBe(200);
    const feed = await page.evaluate(
      (source) => {
        const xml = new DOMParser().parseFromString(source, "application/xml");
        return {
          parseError: xml.querySelector("parsererror")?.textContent,
          version: xml.querySelector("rss")?.getAttribute("version"),
          items: Array.from(xml.querySelectorAll("channel > item"), (item) => ({
            title: item
              .querySelector("title")
              ?.textContent?.trim()
              .replace(/\s+/g, " "),
            link: item.querySelector("link")?.textContent,
            guid: item.querySelector("guid")?.textContent,
          })),
        };
      },
      await response.text()
    );
    expect(feed.parseError).toBeUndefined();
    expect(feed.version).toBe("2.0");
    expect(feed.items).toHaveLength(items.length);
    expect(feed.items).toEqual(expect.arrayContaining(items));
  }

  await page.locator("#paper-results summary a").first().click();
  await expect(page).toHaveURL(new URL(papers[0].link).pathname);
  await expect(alternate.first()).toHaveAttribute("href", master);
});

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

test("the catalog and paper pages show the same published abstracts", async ({
  page,
}) => {
  for (const [slug, label, opening] of [
    [
      "resumability",
      "IEEE Access abstract",
      /^World Wide Web was originally meant/,
    ],
    [
      "static-generation-dynamic-web",
      "Springer abstract",
      /^Historically web sites have been developed/,
    ],
    [
      "html-first-web-development",
      "Journal of Web Engineering abstract",
      /^Since its introduction, the web has become/,
    ],
  ] as const) {
    const url = `/research/${slug}/`;
    await page.goto("/research/");
    const entry = page.locator("#paper-results details").filter({
      has: page.locator(`summary a[href="${url}"]`),
    });
    await entry.locator("summary").focus();
    await page.keyboard.press("Enter");
    await expect(entry.getByText(label, { exact: true })).toBeVisible();
    const abstract = entry.getByText(opening);
    await expect(abstract).toBeVisible();
    const text = await abstract.innerText();
    await page.goto(url);
    await page.getByText(label, { exact: true }).click();
    await expect(page.locator(".paper-abstract")).toHaveText(text);
  }
});

test("previous and next follow the paper catalog and stop at either end", async ({
  page,
}) => {
  await page.goto("/research/");
  const paths = await page
    .locator("#paper-results summary a")
    .evaluateAll((links) =>
      links.map((link) => (link as HTMLAnchorElement).pathname)
    );
  expect(paths.length).toBeGreaterThan(2);
  const browse = page.getByRole("navigation", { name: "Browse papers" });
  const previous = browse.getByRole("link", { name: /^Previous paper/ });
  const next = browse.getByRole("link", { name: /^Next paper/ });

  await page.goto(paths[0]);
  const heading = page.getByRole("heading", { level: 1 });
  const firstQuestion = await heading.innerText();
  await expect(previous).toHaveCount(0);
  await expect(next).toHaveAttribute("href", paths[1]);
  const label = await next.innerText();
  await next.click();
  await expect(page).toHaveURL(paths[1]);
  expect(label).toContain(await heading.innerText());
  await expect(previous).toHaveAttribute("href", paths[0]);
  await expect(previous).toContainText(firstQuestion);
  await expect(next).toHaveAttribute("href", paths[2]);

  await page.goto(paths[paths.length - 1]);
  await expect(next).toHaveCount(0);
  await expect(previous).toHaveAttribute("href", paths[paths.length - 2]);
});

test("related papers link to distinct local studies on the same topic on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 844 });
  const current = "/research/front-end-web-energy/";
  await page.goto(current);
  const related = page.getByRole("navigation", { name: "Related papers" });
  const hrefs = await related
    .getByRole("link")
    .evaluateAll((links) => links.map((link) => link.getAttribute("href")));
  expect(hrefs).toEqual(
    expect.arrayContaining([
      "/research/apple-silicon-web-energy/",
      "/research/measuring-website-energy/",
    ])
  );
  expect(new Set(hrefs).size).toBe(hrefs.length);
  expect(hrefs).not.toContain(current);
  for (const href of hrefs) expect(href).toMatch(/^\/research\/[a-z0-9-]+\/$/);
  await expect(page.locator("html")).toHaveJSProperty("scrollWidth", 320);

  await related
    .locator('a[href="/research/apple-silicon-web-energy/"]')
    .click();
  await expect(page).toHaveURL("/research/apple-silicon-web-energy/");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(
    /Apple chips/
  );
});

test("thesis permalinks reveal the abstract and preserve PDF links", async ({ page }) => {
  await page.goto("/research/");
  const entries = page.locator(".thesis-entry");
  for (const entry of await entries.all()) {
    const id = await entry.getAttribute("id");
    expect(id).toMatch(/^thesis-[a-z0-9-]+$/);
    await expect(page.locator(`[id="${id}"]`)).toHaveCount(1);
    await expect(entry.getByRole("link", { name: /^Link to / })).toHaveAttribute(
      "href", `#${id}`
    );
  }

  const entry = entries.filter({ hasText: "Joar Svanberg" });
  const url = "/research/#thesis-defining-cognitive-complexity-in-software-engineering-a-literature-review";
  await entry.getByRole("link", { name: /^Link to / }).click();
  await expect(page).toHaveURL(url);
  await expect(entry.locator("p").first()).toBeVisible();
  await page.goto("about:blank");
  await page.goto(url);
  await expect(entry.locator("summary")).toBeInViewport();
  await expect(entry.locator("p").first()).toBeVisible();
  await expect(entry.locator("summary a").first()).toHaveAttribute("href", /^https:/);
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

test("papers are searchable by contributor and venue with consistent credits and sources", async ({
  page,
}) => {
  await page.goto("/research/#selected-papers");
  const papers = page.locator("#paper-results details");
  const count = await papers.count();
  expect(count).toBeGreaterThan(0);
  await expect(papers.locator("summary .paper-credit")).toHaveCount(count);
  await page.getByText("Search papers", { exact: true }).click();
  await page
    .getByRole("searchbox", { name: "Search papers" })
    .fill("Kalliola ACM");
  const result = page.locator("#paper-results details:visible");
  await expect(result).toHaveCount(1);
  const credit = await result.locator(".paper-credit").innerText();
  expect(credit).toContain("Janne Kalliola and Juho Vepsäläinen");
  expect(credit).toContain("ACM Transactions on the Web");
  await result.locator("summary").focus();
  await page.keyboard.press("Enter");
  const pdf = await result
    .getByRole("link", { name: /^PDF of / })
    .getAttribute("href");
  expect(pdf).toMatch(/^https:/);
  await result.locator("summary a").click();
  await expect(page.locator("article .paper-credit")).toHaveText(credit, {
    useInnerText: true,
  });
  await expect(page.getByRole("link", { name: /^PDF of / })).toHaveAttribute(
    "href",
    pdf!
  );
  await expect(
    page.getByRole("link", { name: /^Publisher page for / })
  ).toHaveAttribute("href", "https://doi.org/10.1145/3836737");
});
