import { identifiers, readingId } from "./bibliography.ts";
import {
  archive, fields, readingPath, renderParagraph, validDate,
  type Edition, type Reading,
} from "./shortlist.ts";

type History = { date: string; text: string };
type Thread = {
  slug: string; title: string; summary: string; history: History[]; limits: string;
  question: string; method: string; scope: string;
  lesson: { title: string; task: string; discussion: string };
};
type Review = {
  slug: string; title: string; intro: string; through: string;
  sections: { title: string; text: string }[];
};
type Connection = { from: string; to: string; relation: string; note: string };
type Update = { id: string; date: string; status: string; title: string; link: string; note: string };
export type Collections = {
  threads: Thread[]; reviews: Review[]; publications: Update[]; connections: Connection[];
};
export type Work = Reading & {
  id: string; path: string; week: string; doi?: string; arxiv?: string;
  updates: Update[]; citedBy: { title: string; path: string }[];
  related: { id: string; reason: string; note?: string }[];
};

export const collectionFiles = ["threads", "reviews", "publications", "connections"] as const;

export async function readCollections(read: (path: string) => Promise<string>): Promise<Collections> {
  const values = await Promise.all(collectionFiles.map(async key => {
    const data = JSON.parse(await read(`./pages/shortlist-library/${key}.json`));
    if (!Array.isArray(data)) throw new Error("Expected an array in " + key);
    return [key, data];
  }));
  return Object.fromEntries(values);
}

export const quarter = (date: string) =>
  date.slice(0, 4) + "-q" + Math.ceil(Number(date.slice(5, 7)) / 3);

function check(condition: unknown, detail: string): asserts condition {
  if (!condition) throw new Error("Invalid shortlist collection — " + detail);
}

// Weekly selections remain the source of truth. References, later versions and
// editorial links point to the original work regardless of its position that week.
export function createLibrary(issues: Edition[], data: Collections) {
  const works = new Map<string, Work>();
  const weeks = new Set(issues.map(issue => issue.slug));
  const sources: Record<string, string> = {};
  for (const issue of issues) {
    for (const item of issue.items) {
      const id = readingId(item.link);
      check(!works.has(id), "duplicate work " + id);
      sources[id] = item.link;
      works.set(id, { ...item, id, ...identifiers(item.link), week: issue.slug, path: readingPath(id),
        updates: [], citedBy: [], related: [] });
    }
  }

  function work(id: string) {
    const item = works.get(id);
    check(item, "unknown reading " + id);
    return item;
  }

  const readings = [...works.values()];
  const used = new Set<string>();
  function unique(key: string) {
    check(!used.has(key), "duplicate " + key);
    used.add(key);
  }

  const updates = [...data.publications].sort((a, b) => b.date.localeCompare(a.date));
  const aliases = new Map<string, string>();
  for (const update of updates) {
    check(fields(update, ["id", "date", "status", "link", "title", "note"]), "publication fields");
    const { id, date, status, link } = update;
    const item = work(id);
    const url = new URL(link);
    const alias = readingId(link);
    check(["Accepted", "Published", "Revision"].includes(status)
      && validDate(date.length === 7 ? date + "-01" : date)
      && date >= item.week.slice(0, date.length), "update date or status " + id);
    check(url.protocol === "https:" && !url.username && !url.password && !/(^|\.)chatgpt\.com$/.test(url.hostname)
      && (!works.has(alias) || alias === id) && (!aliases.has(alias) || aliases.get(alias) === id)
      && (!identifiers(link).arxiv || alias === id), "publication identity " + link);
    unique([id, date, status, link].join("/"));
    aliases.set(alias, id);
    item.updates.push(update);
    if (status === "Published" && !item.doi) item.doi = identifiers(link).doi;
  }

  const latest = new Map(readings.filter(r => r.updates.length).map(r => [r.id, r.updates[0]]));
  const groups = new Map<string, Set<string>>();
  function cite(ids: string[], title: string, path: string) {
    const group = new Set(ids);
    groups.set(path, group);
    for (const id of group) work(id).citedBy.push({ title, path });
    return [...group].map(work).sort((a, b) => a.week.localeCompare(b.week));
  }
  for (const issue of issues) {
    issue.trends?.forEach((trend, i) => cite(Object.values(trend.sources).map(readingId),
      trend.title, `${archive}trends/#theme-${issue.slug}-${i + 1}`));
  }

  // ScholarMark resolves the same reference-style links as the weekly summaries.
  // Limit the definition list to candidate IDs so compilation stays small.
  function prose(text: string, title: string, through: string, min = 1) {
    const definitions = Object.fromEntries(Object.entries(sources).filter(([id]) => text.includes(id)));
    const { html, links } = renderParagraph(text, definitions, title);
    const ids = links.map(readingId);
    check(ids.length >= min && ids.every(id => work(id).week <= through), "missing or later evidence in " + title);
    return { html, ids };
  }

  const threads = data.threads.map(t => {
    check(fields(t, ["slug", "title", "summary", "limits", "question", "method", "scope"], ["history", "lesson"])
      && /^[a-z0-9]+(-[a-z0-9]+)*$/.test(t.slug) && fields(t.lesson, ["title", "task", "discussion"])
      && Array.isArray(t.history) && t.history.length >= 2, "thread " + t.slug);
    unique("threads/" + t.slug);
    const path = archive + "threads/" + t.slug + "/";
    const history = t.history.map((entry, i) => {
      check(fields(entry, ["date", "text"]) && weeks.has(entry.date)
        && (!i || entry.date > t.history[i - 1].date), "thread chronology " + t.slug);
      return { date: entry.date, ...prose(entry.text, t.title, entry.date) };
    });
    const summary = prose(t.summary, t.title, issues[0].slug);
    const limits = prose(t.limits, t.title, issues[0].slug, 0);
    const task = prose(t.lesson.task, t.lesson.title, issues[0].slug, 2);
    const evidence = cite([...summary.ids, ...history.flatMap(h => h.ids), ...limits.ids], t.title, path);
    check(new Set(evidence.map(w => w.week)).size >= 2, "cross-week evidence " + t.slug);
    const lesson = cite(task.ids, t.lesson.title, archive + "teaching/#" + t.slug);
    return { ...t, path, history, summary: summary.html, limits: limits.html, evidence, lesson, task: task.html,
      discussion: t.lesson.discussion, lessonTitle: t.lesson.title };
  });

  const reviews = data.reviews.map(r => {
    check(fields(r, ["slug", "title", "through", "intro"], ["sections"]) && weeks.has(r.through)
      && r.slug === quarter(r.through) && Array.isArray(r.sections) && r.sections.length >= 2, "quarter " + r.slug);
    unique("reviews/" + r.slug);
    const path = archive + "reviews/" + r.slug + "/";
    const sections = r.sections.map(section => {
      check(fields(section, ["title", "text"]), "section " + r.slug);
      return { title: section.title, ...prose(section.text, section.title, r.through, 2) };
    });
    const evidence = cite(sections.flatMap(s => s.ids), r.title, path);
    check(new Set(evidence.filter(w => quarter(w.week) === r.slug).map(w => w.week)).size >= 2,
      "insufficient evidence from " + r.slug);
    return { ...r, sections, evidence, path };
  }).sort((a, b) => b.through.localeCompare(a.through));

  for (const c of data.connections) {
    check(fields(c, ["from", "to", "relation", "note"]) && c.from !== c.to
      && ["Extends", "Qualifies", "Contrasts with", "Supports"].includes(c.relation), "comparison " + c.from);
    unique([c.from, c.to].sort().join("/"));
    const from = work(c.from), to = work(c.to);
    from.related.push({ id: to.id, reason: c.relation, note: c.note });
    const reverse = { Extends: "Extended by", Qualifies: "Qualified by", Supports: "Supported by" };
    to.related.push({ id: from.id, reason: reverse[c.relation as keyof typeof reverse] || c.relation, note: c.note });
  }

  // Prefer an editorial comparison, then co-citation, then another reading in
  // the same topic. Never infer agreement from a shared topic.
  for (const item of readings) {
    function suggest(id: string, reason: string) {
      if (item.related.length < 3 && id !== item.id && !item.related.some(other => other.id === id)) {
        item.related.push({ id, reason });
      }
    }
    for (const { path, title } of item.citedBy) {
      for (const id of groups.get(path)!) suggest(id, "Also cited in “" + title + "”");
    }
    for (const candidate of readings) {
      if (item.related.length >= 3) break;
      if (candidate.topic === item.topic) suggest(candidate.id, "More on " + item.topic.toLowerCase());
    }
  }
  return { readings, work, issues, latest, threads, reviews, updates, data };
}

export type Library = ReturnType<typeof createLibrary>;
