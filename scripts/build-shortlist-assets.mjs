import { mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import { dirname, join } from "node:path";
import { bibtex, readingId, ris } from "../site/utilities/bibliography.ts";
import { archive, editions, feed, topics, topicSlug } from "../site/utilities/shortlist.ts";
import { createLibrary, readCollections } from "../site/utilities/shortlistLibrary.ts";

const read = file => readFile(file, "utf8");

export async function writeShortlistAssets(output) {
  const { url } = JSON.parse(await read("site/meta.json"));
  const files = (await readdir("pages/shortlist")).filter(f => f.endsWith(".json"));
  const issues = editions(await Promise.all(files.map(async name => ({
    ...JSON.parse(await read("pages/shortlist/" + name)), slug: name.slice(0, -5),
  }))));
  const data = await readCollections(read);
  const { readings, threads, reviews, work } = createLibrary(issues, data);
  async function write(path, content) {
    const file = join(output, archive, path);
    await mkdir(dirname(file), { recursive: true });
    await writeFile(file, content);
  }

  // Serialize each work once. Filtered browser exports concatenate the same
  // records on demand, without shipping the build-time renderer.
  const records = Object.fromEntries(readings.map(w => [w.id, { bib: bibtex([w]), ris: ris([w]) }]));
  await write("exports/records.json", JSON.stringify(records));
  const sets = new Map([["all", readings]]);
  for (const w of readings) sets.set(w.id, [w]);
  for (const issue of issues) sets.set(issue.slug, issue.items.map(item => work(readingId(item.link))));
  for (const t of threads) {
    sets.set("thread-" + t.slug, t.evidence);
    sets.set("lesson-" + t.slug, t.lesson);
  }
  for (const r of reviews) sets.set(r.slug, r.evidence);
  const feeds = {};
  for (const topic of topics) {
    const slug = topicSlug(topic);
    const path = `topics/${slug}/rss.xml`;
    feeds[topic] = archive + path;
    await write(path, feed(issues, url, topic));
    sets.set("topic-" + slug, readings.filter(w => w.topic === topic));
  }
  for (const [key, items] of sets) {
    if (!items.length) continue;
    await Promise.all([
      write("exports/" + key + ".bib", items.map(w => records[w.id].bib).join("\n")),
      write("exports/" + key + ".ris", items.map(w => records[w.id].ris).join("\r\n")),
    ]);
  }
  await write("archive.json", JSON.stringify({
    version: 1, url: new URL(archive, url).href, rss: archive + "rss.xml", feeds,
    exports: { bibtex: archive + "exports/all.bib", ris: archive + "exports/all.ris" },
    editions: issues.map(({ slug, title, intro, url, items, trends }) => ({
      date: slug, title, intro, path: url, readings: items.map(r => readingId(r.link)),
      trends: trends?.map(({ title, summary, question, sources }) => ({ title, summary, question, sources })),
    })),
    readings, threads: data.threads.map(t => ({ ...t, path: archive + "threads/" + t.slug + "/" })),
    reviews: data.reviews.map(r => ({ ...r, path: archive + "reviews/" + r.slug + "/" })),
  }) + "\n");
}
