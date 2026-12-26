import test from "node:test";
import assert from "node:assert/strict";
import { readFileSync, readdirSync } from "node:fs";
import { escapeHtml } from "./metadata.ts";
import { archiveBody, editions, feed, issuePage, trendsBody } from "./shortlist.ts";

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
      trends: [{ title: "Action types", summary: "Compare [the first <test>][Old & new] with [today’s results][New].", question: "What changed?",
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
  const paragraph = weeks[0].trends![0].summaryHtml;
  assert.ok(paragraph.includes('<a href="https://example.org/prior" rel="external">the first &#x3C;test></a>'));
  assert.ok(paragraph.includes('<a href="https://example.org/study?a=1&#x26;b=2" rel="external">today’s results</a>'));
  for (const text of ["Action types", "What changed?", escapeHtml(paragraph)]) assert.ok(entry.includes(text));
  assert.ok(entry.includes("https://example.com/research/shortlist/trends/"));
  for (const surface of [archiveBody(weeks), issuePage(weeks[0]).body, trendsBody(weeks)]) {
    assert.ok(surface.includes(paragraph));
    assert.doesNotMatch(surface, /\[New\]|<test>/);
  }
});

test("the newest synthesis leads, earlier ones remain and a quiet week keeps the last comparison", () => {
  const baseline = input.filter(issue => issue.slug < "2027-01-01");
  const [a, b] = editions(baseline).filter(week => week.items.length);
  const trend = { title: "New comparison", summary: "[Now][a] and [then][b].", question: "What changed?",
    sources: { a: a.items[0].link, b: b.items[0].link } };
  const next = { slug: "2027-01-01", title: "Next", intro: "New evidence", items: [], trends: [trend] };
  const quiet = { slug: "2027-01-08", title: "Quiet", intro: "No new readings.", items: [] };
  const all = editions([quiet, ...baseline, next]);
  const page = trendsBody(all);
  assert.ok(archiveBody(all).includes('href="/research/shortlist/trends/"'));
  assert.ok(page.includes('id="trends-2027-01-01" class="fr-latest"'));
  assert.ok(page.indexOf("New comparison") < page.indexOf('id="trends-2026-12-25"'));
  assert.ok(page.includes('href="/research/shortlist/2026-12-25/#trends"'));
  assert.equal(page, trendsBody(editions([...baseline, next])));
  assert.ok(trendsBody(editions([quiet])).includes("No syntheses"));
});

test("every source must appear in the prose and match a reading available that Friday", () => {
  const [later, week, older] = issues.filter(issue => issue.items.length);
  const a = week.items[0].link;
  const b = older.items[0].link;
  const example = (summary: string, second = b) => editions(input.map(issue =>
    issue.slug === week.slug
      ? { ...issue, trends: [{ title: "Case", summary, question: "Test?", sources: { a, b: second } }] }
      : issue));
  assert.throws(() => example("[Current][a] only."), /Missing inline/);
  assert.doesNotThrow(() => example("[Current][A] and [earlier][B]."));
  assert.throws(() => example("[Current][a] and [earlier][missing]."), /Unresolved inline/);
  assert.throws(() => example("[Current][a] [earlier][b] [typo]."), /Unresolved inline/);
  assert.throws(() => example("[Current][a] [earlier][b] [other](https://example.org/unknown)"), /links to listed readings/);
  assert.throws(() => example("[Current][a] [earlier][b] :ref[missing]"), /Missing label/);
  assert.throws(() => example("[Current][a]\n\n[Earlier][b]"), /one paragraph/);
  assert.throws(() => example("[Current][a] and [future][b].", later.items[0].link), /Trends must cite/);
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
