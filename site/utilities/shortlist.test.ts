import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { archiveBody, editions, feed, issuePage } from "./shortlist.ts";

const directory = "pages/shortlist";
const input = readdirSync(directory).filter(name => name.endsWith(".json")).map(name => ({
  ...JSON.parse(readFileSync(directory + "/" + name, "utf8")),
  slug: name.slice(0, -5),
}));
const issues = editions(input);
const current = issues[0];

test("all Friday editions have working links and distinct feed entries", () => {
  const index = archiveBody(issues);
  const xml = feed(issues, "https://survivejs.com");
  assert.ok(issues.length);
  assert.equal(xml.match(/<item>/g)?.length, issues.length);
  for (const [i, issue] of issues.entries()) {
    assert.ok(index.includes('href="' + issue.url + '"'));
    assert.ok(xml.includes('<link>https://survivejs.com' + issue.url + '</link>'));
    assert.equal(issue.older?.url, issues[i + 1]?.url);
    assert.equal(issue.newer?.url, issues[i - 1]?.url);
    const { body } = issuePage(issue);
    assert.equal((body.match(/<h2><a href=/g) ?? []).length, issue.items.length);
  }
});

test("reject duplicates, invalid dates, unknown fields, and non-public sources", () => {
  const week = issues.find(issue => issue.items.length)!;
  const item = week.items[0];
  const sample = { slug: week.slug, title: week.title, intro: week.intro, items: [item] };
  assert.throws(() => editions([{ ...sample, items: [item, item] }]));
  assert.throws(() => editions([{ ...sample, slug: "2026-12-24" }]));
  for (const bad of [{link: "javascript:alert(1)"}, {link: "https://chatgpt.com/space/foo"},
    {date: "2026-02-31"}, {authors: ""}, {must: "yes"}, {notes: "extra"}]) {
    assert.throws(() => editions([{ ...sample, items: [{ ...item, ...bad }] }]));
  }
});

test("titles are escaped, and a quiet week retains its dated introduction", () => {
  const issue = { ...current, items: [], title: "<a> &", intro: "No qualifying items." };
  assert.ok(archiveBody([issue]).includes("&lt;a&gt; &amp;"));
  assert.ok(issuePage(issue).body.includes(issue.intro));
  assert.ok(feed([issue], "https://survivejs.com").includes("&lt;a&gt; &amp;"));
});

test("synthesis requires archived evidence across weeks", () => {
  const reading = issues.find(issue => issue.items.length)!.items[0];
  const trend = { title: "Test", summary: "Evidence", question: "Next?",
    sources: { first: reading.link, second: "https://example.com/unlisted" } };
  const altered = input.map(issue => issue.slug === current.slug
    ? { ...issue, trends: [trend] } : issue);
  assert.throws(() => editions(altered), /Trends must cite/);
  trend.sources.second = reading.link;
  assert.throws(() => editions(altered), /Trends must cite/);
});
