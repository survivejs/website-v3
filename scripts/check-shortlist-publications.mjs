// Read-only Friday review. A new DOI or an author comment is a lead to verify
// against the proceedings or journal, never a publication decision.
import { readFile, readdir } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { DomUtils, parseDocument } from "htmlparser2";
import { identifiers, readingId } from "../site/utilities/bibliography.ts";

const batchSize = 50;
const version = link => identifiers(link).arxiv
  ? Number(/v(\d+)(?:\.pdf)?\/?$/i.exec(new URL(link).pathname)?.[1] || 1)
  : 0;

function parseEntries(xml) {
  const root = parseDocument(xml, { xmlMode: true }).children.find(node => node.name === "feed");
  if (!root || !xml.trimEnd().endsWith("</feed>")) throw new Error("Missing or incomplete arXiv feed");
  return root.children.filter(node => node.name === "entry").map(entry => {
    function field(name) {
      const child = entry.children.find(node => node.name === name);
      return child ? DomUtils.textContent(child).trim().replace(/\s+/gu, " ") : "";
    }
    const source = field("id");
    const title = field("title");
    const updated = field("updated");
    if (title === "Error") throw new Error("arXiv API error: " + field("summary"));
    const match = /^https?:\/\/arxiv\.org\/abs\/(\d{4}\.\d{4,5})v(\d+)$/.exec(source);
    if (!match || !title || !Number.isFinite(Date.parse(updated))) {
      throw new Error("Incomplete arXiv record for " + source);
    }
    return {
      id: "arxiv-" + match[1], version: Number(match[2]),
      title, link: source.replace(/^http:/, "https:"), updated: updated.slice(0, 10),
      doi: field("arxiv:doi").replace(/^https?:\/\/(?:dx\.)?doi\.org\//i, ""),
      journal: field("arxiv:journal_ref"), comment: field("arxiv:comment"),
    };
  });
}

function candidate(entry, reading, events) {
  const reasons = [];
  const previous = events.filter(event => event.id === entry.id);
  const knownVersion = Math.max(version(reading.link), ...previous.map(event => version(event.link)));
  const published = previous.some(event => event.status === "Published");
  if (entry.version > knownVersion && entry.updated > reading.edition) reasons.push("revision");
  // A journal reference or DOI can be added without an arXiv version bump.
  if (entry.doi && !/^10\.48550\/arxiv\./i.test(entry.doi) &&
      !previous.some(event => identifiers(event.link).doi === entry.doi.toLowerCase())) {
    reasons.push("DOI");
  }
  if (entry.journal && !published) reasons.push("journal reference");
  if (reading.type === "Preprint" && !published && !previous.some(event => event.status === "Accepted") &&
      /\b(accepted|published|to appear|presented at)\b/i.test(entry.comment)) {
    reasons.push("author comment");
  }
  if (!reasons.length) return;
  return { ...entry, edition: reading.edition, originalTitle: reading.title, reasons };
}

export async function checkPublications(issues, events, { request = fetch, wait = sleep } = {}) {
  const readings = new Map();
  for (const { slug, items } of issues) {
    for (const item of items) {
      if (identifiers(item.link).arxiv) readings.set(readingId(item.link), { ...item, edition: slug });
    }
  }
  const ids = [...readings.keys()];
  const result = { total: ids.length, checked: 0, candidates: [], errors: [] };
  // arXiv requires one connection at a time and at least three seconds between calls.
  // https://info.arxiv.org/help/api/tou.html
  for (let i = 0; i < ids.length; i += batchSize) {
    const batch = ids.slice(i, i + batchSize);
    const list = batch.map(id => id.slice("arxiv-".length)).join(",");
    if (i) await wait(3200);
    try {
      const response = await request(`https://export.arxiv.org/api/query?id_list=${list}&max_results=${batch.length}`, {
        headers: { "User-Agent": "FridayResearchShortlist/1.0 (+https://survivejs.com/research/shortlist/)" },
        signal: AbortSignal.timeout(45000),
      });
      if (!response.ok) throw new Error(`arXiv HTTP ${response.status}`);
      const remaining = new Set(batch);
      for (const row of parseEntries(await response.text())) {
        if (!remaining.delete(row.id)) throw new Error("Unexpected or duplicate arXiv entry " + row.id);
        const change = candidate(row, readings.get(row.id), events);
        if (change) result.candidates.push(change);
        result.checked++;
      }
      if (remaining.size) result.errors.push("Missing entries: " + [...remaining].join(", "));
    } catch (error) {
      result.errors.push(`Batch starting at ${batch[0]}: ${error.message}`);
      break;
    }
  }
  return result;
}

if (import.meta.main) {
  const dir = new URL("../pages/shortlist/", import.meta.url);
  const json = async name => JSON.parse(await readFile(new URL(name, dir), "utf8"));
  const names = (await readdir(dir)).filter(name => name.endsWith(".json")).sort();
  const issues = await Promise.all(names.map(async name => ({ slug: name.slice(0, -5), ...await json(name) })));
  const report = await checkPublications(issues, await json("../shortlist-library/publications.json"));
  console.log(JSON.stringify(report, null, 2));
  if (report.errors.length) process.exitCode = 1;
}
