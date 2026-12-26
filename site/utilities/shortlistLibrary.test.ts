import assert from "node:assert/strict";
import { readFile, readdir } from "node:fs/promises";
import test from "node:test";
import { readingId } from "./bibliography.ts";
import { archive, archiveBody, editions, feed, readingPath, topics, topicSlug } from "./shortlist.ts";
import { createLibrary, readCollections, type Collections } from "./shortlistLibrary.ts";
import { libraryPages } from "./shortlistPages.ts";

const read = (file: string) => readFile(file, "utf8");
const weeks = await Promise.all((await readdir("pages/shortlist")).filter(f => f.endsWith(".json")).map(async f => ({
  ...JSON.parse(await read("pages/shortlist/" + f)), slug: f.slice(0, -5),
})));
const issues = editions(weeks);
const data = await readCollections(read);
const library = createLibrary(issues, data);
const pages = libraryPages(library);

test("each work has a permanent page with bidirectional editorial links", () => {
  const index = archiveBody(issues, library.latest);
  for (const w of library.readings) {
    assert.ok(index.includes(w.path));
    const body = pages.get(w.path.slice(archive.length, -1))!.body;
    assert.ok(body.includes(w.id + ".bib") && body.includes(w.id + ".ris"));
    assert.ok(body.includes(archive + w.week + "/"));
    for (const ref of w.citedBy) assert.ok(body.includes(ref.path));
    for (const item of w.related) {
      assert.notEqual(w.id, item.id);
      assert.ok(body.includes(readingPath(item.id)));
      if (item.note) assert.ok(library.work(item.id).related.some(other => other.id === w.id && other.note === item.note));
    }
  }
  for (const t of library.threads) {
    assert.ok(pages.get("threads/" + t.slug)!.body.includes(t.summary));
    assert.ok(pages.get("teaching")!.body.includes(t.task));
    assert.ok(pages.get("questions")!.body.includes('id="' + t.slug + '"'));
    assert.ok(t.lesson.length >= 2);
    for (const w of t.evidence) assert.ok(w.citedBy.some(c => c.path === t.path));
  }
  for (const r of library.reviews) {
    assert.ok(pages.has("reviews/" + r.slug));
    for (const w of r.evidence) assert.ok(w.week <= r.through && w.citedBy.some(c => c.path === r.path));
  }
});

test("publish an update once against the original work and reject duplicate versions", () => {
  const item = library.work("arxiv-2610.32891");
  const revised = item.updates.find(u => u.link.endsWith("32891v2"))!;
  assert.ok(revised && pages.get("updates")!.body.includes(revised.link));
  assert.ok(pages.get(item.week)!.body.includes(item.path + "#updates"));
  const altered = structuredClone(weeks);
  const old = altered.find(week => week.slug === item.week);
  const original = old.items.find((row: {link: string}) => row.link === item.link);
  old.items = [original, { ...original, link: revised.link }];
  assert.throws(() => editions(altered), /Repeated shortlist/);
});

test("refuse missing readings, out-of-order weeks, future evidence and ambiguous publication links", () => {
  function reject(change: (d: Collections) => void, message: RegExp) {
    const changed = structuredClone(data);
    change(changed);
    assert.throws(() => createLibrary(issues, changed), message);
  }
  reject(d => d.threads[0].history.reverse(), /chronology/);
  reject(d => d.threads[0].summary = "[Paper][missing]", /Unresolved/);
  reject(d => d.threads[0].history[0].text = "[New][arxiv-2612.40537]", /later evidence/);
  reject(d => d.reviews[0].slug = "2024-q1", /quarter/);
  reject(d => d.publications[0].link = "https://arxiv.org/abs/1001.12345", /identity/);
  reject(d => d.publications[0].link = "javascript:alert(1)", /identity/);
  reject(d => d.publications.push(d.publications[0]), /duplicate/);
  reject(d => d.connections[0].to = "missing", /unknown reading/);
});

test("a topic feed contains only matching work and skips empty weeks", () => {
  for (const topic of topics) {
    const xml = feed(issues, "https://survivejs.com", topic);
    assert.ok(xml.includes("/topics/" + topicSlug(topic) + '/rss.xml" rel="self"'));
    const matches = library.readings.filter(w => w.topic === topic);
    assert.equal(xml.match(/<item>/g)?.length, new Set(matches.map(w => w.week)).size);
    assert.equal(xml.match(/&lt;li&gt;/g)?.length, matches.length);
    assert.ok(matches.every(w => xml.includes(w.link.split("?")[0])));
  }
});

test("a quiet Friday preserves the collections and a new reading gets an ID immediately", () => {
  const past = weeks.filter(i => i.slug < "2027-01-01");
  const first = past.flatMap(i => i.items)[0];
  const item = { ...first, title: "New reading", link: "https://example.org/new-reading" };
  const next = { slug: "2027-01-01", title: "New", intro: "New evidence", items: [item] };
  const quiet = { slug: "2027-01-08", title: "Quiet", intro: "Quiet week", items: [] };
  const original = { ...data, threads: [], reviews: data.reviews.filter(r => r.through < next.slug), connections: [], publications: [] };
  const baseline = createLibrary(editions(past), original);
  const result = createLibrary(editions([...past, next, quiet]), original);
  assert.deepEqual(result.reviews.map(r => r.path), baseline.reviews.map(r => r.path));
  assert.equal(result.work(readingId(item.link)).week, next.slug);
  assert.deepEqual(result.readings.slice(1).map(w => w.path), baseline.readings.map(w => w.path));
  assert.ok(libraryPages(result).has(quiet.slug));
});
