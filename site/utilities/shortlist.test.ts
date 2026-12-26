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
    assert.ok(xml.includes('<guid isPermaLink="true">https://survivejs.com' + issue.url + '</guid>'));
    assert.equal(issue.older?.url, issues[i + 1]?.url);
    assert.equal(issue.newer?.url, issues[i - 1]?.url);
    const { body } = issuePage(issue);
    assert.equal((body.match(/<h2><a href=/g) ?? []).length, issue.items.length);
  }
});

test("RSS includes complete readings, linked trends and HTML-safe source text", () => {
  const first = issues.find(issue => issue.items.length)!.items[0];
  const item = {
    ...first, title: 'Forms & "tools"', authors: "Lee & Cao", date: "2026-12-10",
    link: "https://example.org/study?a=1&b=2", topic: "Hypermedia", type: "Report",
    summary: "Check <form> & </description>.", why: "Try a second request.", must: true,
  };
  const other = { ...item, link: "https://example.org/other", title: "Other", must: false };
  const earlier = { ...item, link: "https://example.org/prior", date: "2026-12-01" };
  const weeks = editions([
    { slug: "2026-12-04", title: "First", intro: "Prior issue", items: [earlier] },
    { slug: "2026-12-11", title: "Next", intro: "A & B", items: [item, other],
      trends: [{ title: "Action types", summary: "Across two weeks.", question: "What changed?",
        sources: { "Old & new": earlier.link, "New": item.link } }] },
  ]);
  const xml = feed(weeks, "https://example.com");
  const entry = xml.match(/<item>([\s\S]*?)<\/item>/)![1];
  assert.ok(entry.includes("&lt;p&gt;A &amp;amp; B&lt;/p&gt;"));
  assert.ok(entry.includes("Forms &amp;amp; &amp;quot;tools&amp;quot;"));
  assert.ok(entry.includes("https://example.org/study?a=1&amp;amp;b=2"));
  assert.ok(entry.includes("Lee &amp;amp; Cao · 10 December 2026"));
  assert.ok(entry.includes("Hypermedia · Report"));
  assert.equal(entry.match(/Must read/g)?.length, 1);
  assert.ok(entry.includes("Check &amp;lt;form&amp;gt; &amp;amp; &amp;lt;/description&amp;gt;."));
  assert.ok(entry.includes("Try a second request."));
  assert.ok(entry.includes("https://example.com/research/shortlist/2026-12-11/#trends"));
  for (const text of ["Action types", "Across two weeks.", "What changed?", earlier.link, "Old &amp;amp; new"]) {
    assert.ok(entry.includes(text));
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
  const issue = { ...current, items: [], trends: [], title: "<a> &", intro: "No qualifying items." };
  assert.ok(archiveBody([issue]).includes("&lt;a&gt; &amp;"));
  assert.ok(issuePage(issue).body.includes(issue.intro));
  const xml = feed([issue], "https://survivejs.com");
  assert.ok(xml.includes("&lt;a&gt; &amp;"));
  assert.ok(xml.includes(issue.intro));
  assert.doesNotMatch(xml, /&lt;ol&gt;|#trends/);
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
