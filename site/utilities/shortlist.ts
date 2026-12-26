import { readingId } from "./bibliography.ts";
import { renderTreeSync, toHtml } from "scholarmark";
import { escapeHtml as esc } from "./metadata.ts";

export const archive = "/research/shortlist/";
const trendsUrl = archive + "trends/";
export const topics = ["Agents", "Hypermedia", "Software engineering", "Energy", "Teaching"];
export type Reading = {
  title: string; link: string; authors: string; date: string; type: string;
  topic: string; must: boolean; summary: string; why: string;
};
type Trend = {
  title: string; summary: string; question: string; sources: Record<string, string>;
};
type Issue = {
  slug: string; title: string; intro: string; items: Reading[]; trends?: Trend[];
};
type Link = { url: string; date: string };
type PublishedTrend = Trend & { summaryHtml: string };
export type Edition = Omit<Issue, "trends"> & {
  trends?: PublishedTrend[]; url: string; date: string; older?: Link; newer?: Link;
};

export function validDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString().slice(0, 10) === value;
}

export function displayDate(date: string) {
  return new Date(date.length === 7 ? date + "-01" : date).toLocaleDateString("en-GB", {
    timeZone: "UTC", day: date.length === 7 ? undefined : "numeric", month: "long", year: "numeric",
  });
}

export function fields(data: object, strings: string[], other: string[] = []) {
  const values = data as Record<string, unknown>;
  const keys = new Set([...strings, ...other]);
  return Object.keys(data).every((key) => keys.has(key)) &&
    strings.every((key) => typeof values[key] === "string" && values[key].trim());
}

// ScholarMark resolves Markdown reference links. Check the sanitized result against
// the edition's source list before sharing the same paragraph across HTML and RSS.
export function renderParagraph(summary: string, sources: Record<string, string>, title: string) {
  const definitions = Object.entries(sources).map(([key, url]) => `[${key}]: <${url}>`);
  const { tree, diagnostics } = renderTreeSync([summary, "", ...definitions].join("\n"), "");
  const error = diagnostics.find(item => item.severity === "error");
  if (error) throw new Error(`${title} — ${error.message}`);
  const [paragraph] = tree.children;
  if (tree.children.length !== 1 || paragraph.type !== "element" || paragraph.tagName !== "p") {
    throw new Error("Expected one paragraph in " + title);
  }
  paragraph.properties = {};
  const cited = new Set<string>();
  const urls = Object.values(sources);
  for (const node of paragraph.children) {
    if (node.type === "text") {
      // Markdown leaves unresolved references in the text.
      if (node.value.includes("[") || node.value.includes("]")) {
        throw new Error("Unresolved inline reference in " + title);
      }
      continue;
    }
    if (node.type !== "element" || node.tagName !== "a" ||
        typeof node.properties.href !== "string" || !urls.includes(node.properties.href) ||
        !node.children.every(child => child.type === "text") ||
        !node.children.some(child => child.type === "text" && child.value.trim())) {
      throw new Error("Expected plain text and links to listed readings in " + title);
    }
    cited.add(node.properties.href);
    node.properties = { href: node.properties.href, rel: ["external"] };
  }
  return { html: toHtml(tree), links: [...cited] };
}

function renderTrend(trend: Trend): PublishedTrend {
  const { summary, sources, title } = trend;
  const { html, links } = renderParagraph(summary, sources, title);
  if (links.length !== Object.keys(sources).length) throw new Error("Missing inline references in " + title);
  return { ...trend, summaryHtml: html };
}

export function editions(input: Issue[]): Edition[] {
  const seen = new Set<string>();
  const dates = new Map(input.flatMap(issue =>
    issue.items.map(item => [item.link, issue.slug] as const)
  ));
  const issues = [...input].sort((a, b) => b.slug.localeCompare(a.slug));
  const links = issues.map(({ slug }) => ({
    url: archive + slug + "/", date: validDate(slug) ? displayDate(slug) : "",
  }));
  return issues.map((issue, i) => {
    const { slug, items } = issue;
    if (!fields(issue, ["slug", "title", "intro"], ["items", "trends"]) || !validDate(slug)
      || new Date(slug).getUTCDay() !== 5 || slug === issues[i - 1]?.slug
      || !Array.isArray(items) || items.length > 10) {
      throw new Error("Invalid Friday shortlist edition " + slug);
    }
    for (const item of items) {
      if (!fields(item, ["title", "link", "authors", "date", "type", "topic", "summary", "why"], ["must"])
        || !validDate(item.date) || item.date > slug || typeof item.must !== "boolean"
        || !topics.includes(item.topic)) {
        throw new Error("Invalid reading in " + slug + ": " + item.title);
      }
      const url = new URL(item.link);
      if (url.protocol !== "https:" || url.username || url.password || /(^|\.)chatgpt\.com$/.test(url.hostname)) {
        throw new Error("Expected a public HTTPS source: " + item.title);
      }
      const id = readingId(item.link);
      if (seen.has(id)) throw new Error("Repeated shortlist source: " + item.link);
      seen.add(id);
    }
    const trends = issue.trends?.map(trend => {
      const sources = Object.values(trend.sources);
      const weeks = new Set(sources.map(link => dates.get(link)));
      if (!fields(trend, ["title", "summary", "question"], ["sources"])
        || weeks.size < 2 || [...weeks].some(date => !date || date > slug)) {
        throw new Error("Trends must cite readings from at least two editions through " + slug);
      }
      return renderTrend(trend);
    });
    return { ...issue, trends, ...links[i], newer: links[i - 1], older: links[i + 1] };
  });
}

function notes(item: Reading) {
  return `<p>${esc(item.summary)}</p><p class="fr-why"><b>Why it matters</b> ${esc(item.why)}</p>`;
}

export const readingPath = (id: string) => `${archive}readings/${id.replace(".", "-")}/`;
export const topicSlug = (topic: string) => topic.toLowerCase().replaceAll(" ", "-");
export type Updates = ReadonlyMap<string, {status: string; date: string}>;

export function downloads(key: string) {
  return `<span class="fr-downloads"><a download href="${archive}exports/${key}.bib">BibTeX</a>
    <a download href="${archive}exports/${key}.ris">RIS</a></span>`;
}

export function navigation(active: string) {
  const pages = [["trends", "Trends"], ["threads", "Threads"], ["questions", "Research questions"],
    ["teaching", "Teaching"], ["reviews", "Quarterly reviews"], ["readings", "Bibliography"], ["updates", "Updates"]];
  return `<nav class="fr-nav" aria-label="Explore the shortlist">${pages.map(([slug, name]) =>
    `<a href="${archive}${slug}/"${slug === active ? ' aria-current="location"' : ""}>${name}</a>`).join("\n")}</nav>`;
}

function reading(item: Reading, index: number, full: boolean, updates?: Updates) {
  const id = readingId(item.link);
  const updated = updates?.get(id);
  const detail = `<a href="${readingPath(id)}">Cite &amp; explore</a>`;
  const update = updated ? `<a class="fr-update" href="${readingPath(id)}#updates">${esc(updated.status)} · ${displayDate(updated.date)}</a>` : "";
  const title = esc(item.title);
  const badge = item.must ? '<strong class="fr-pick">Must read</strong>' : "";
  const number = String(index + 1).padStart(2, "0");
  const source = `<a href="${esc(item.link)}" rel="external">${title} <span aria-hidden="true">↗</span></a>`;
  const meta = `<span class="fr-tag">${badge}${esc(item.topic)} · ${esc(item.type)}</span>`;
  const by = `<span class="fr-by">${esc(item.authors)} · <time datetime="${item.date}">${displayDate(item.date)}</time></span>`;
  const note = notes(item);
  const content = full
    ? `${meta}<h2>${source}</h2>${by}${note}<div class="fr-actions">${detail}${update}</div>`
    : `<details><summary>${meta}<span class="fr-name">${title}</span>${by}</summary>
        ${note}<div class="fr-actions"><a class="fr-source" href="${esc(item.link)}" rel="external">Read the source <span aria-hidden="true">↗</span></a>${detail}</div></details>${update}`;
  return `<li data-id="${id}" data-topic="${esc(item.topic)}" data-pick="${item.must}" ${full ? `id="reading-${index + 1}"` : ""}>
    <span class="fr-number" aria-hidden="true">${number}</span><div>${content}</div></li>`;
}

function list(issue: Edition, full: boolean, updates?: Updates) {
  if (!issue.items.length) return "";
  return `<ol>${issue.items.map((item, index) => reading(item, index, full, updates)).join("")}</ol>`;
}

export const rssLink = (label: string) => `<a class="fr-rss" href="${archive}rss.xml">
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <circle cx="3" cy="13" r="1.7" fill="currentColor"/><path d="M1.5 7A7.5 7.5 0 0 1 9 14.5M1.5 2A12.5 12.5 0 0 1 14 14.5" stroke="currentColor" stroke-width="2"/>
  </svg>${esc(label)}</a>`;

export const about = `<p class="fr-about">AI-assisted selection and summaries. Dates refer to the linked publication or preprint. Conference acceptance follows the authors’ reports. Each reading links to the original source.</p>`;

const scope = "These comparisons draw on the weekly selections. They cannot tell us how common a practice is across the field.";
const historyNote = "The August–December 2026 editions draw on the original weekly selections. The month-end syntheses were written in December using sources available by each edition’s date.";

function themes(trends: PublishedTrend[], slug?: string) {
  return trends.map((trend, i) => {
    const id = slug ? ` id="theme-${slug}-${i + 1}"` : "";
    return `<div${id}><h3>${esc(trend.title)}</h3>${trend.summaryHtml}
      <p class="fr-question">${esc(trend.question)}</p></div>`;
  }).join("");
}

function trendContent(trends: PublishedTrend[]) {
  return `<p>${scope}</p>${themes(trends)}`;
}

function synthesis(issue: Edition, full: boolean) {
  if (!issue.trends?.length) return "";
  const heading = "Trends across editions";
  const label = `<span class="fr-date">${heading}</span>`;
  const content = trendContent(issue.trends);
  if (full) return `<section class="fr-trends" id="trends"><h2>${heading}</h2>${content}
      <a class="fr-source" href="${trendsUrl}">All research trends →</a></section>`;
  return `<details class="fr-trends"><summary>${label}<span>${esc(issue.trends[0].title)}</span></summary>
    ${content}<a class="fr-source" href="${issue.url}#trends">Link to this synthesis →</a></details>`;
}

export function trendsBody(issues: Edition[]) {
  const [latest, ...earlier] = issues.filter((issue): issue is Edition & { trends: PublishedTrend[] } =>
    Boolean(issue.trends?.length)
  );
  const header = `<div class="fr-top"><a href="${archive}">← Friday Research Shortlist</a>${rssLink("RSS feed")}</div>
    <header class="fr-mast">
      <h1>Research <em>trends</em></h1>
      <p>Follow the evidence across weeks of research on web agents, hypermedia, AI in software development and energy. Each comparison ends with a question you can test.</p>
    </header>`;
  if (!latest) return header + "<p>No syntheses have been published yet.</p>";
  const history = earlier.map(issue => `
    <details id="trends-${issue.slug}" class="fr-history">
      <summary><time class="fr-date" datetime="${issue.slug}">${issue.date}</time>
        <span>${issue.trends.map(t => esc(t.title)).join(" · ")}</span></summary>
      ${themes(issue.trends, issue.slug)}
      <a class="fr-source" href="${issue.url}#trends">View in the ${issue.date} edition →</a>
    </details>`).join("");
  return `${header}${navigation("trends")}
    <div class="fr-columns fr-overview">
      <nav class="fr-contents" aria-label="On this page">
        <p class="fr-date">In this synthesis</p>
        <ul>
          ${latest.trends.map((t, i) => `<li><a href="#theme-${latest.slug}-${i + 1}">${esc(t.title)}</a></li>`).join("\n")}
        </ul>
        ${history ? '<p class="fr-previous"><a href="#earlier">Earlier syntheses ↓</a></p>' : ""}
      </nav>
      <div>
        <section id="trends-${latest.slug}" class="fr-latest">
          <div class="fr-top">
            <h2 class="fr-date">Latest · <time datetime="${latest.slug}">${latest.date}</time></h2>
            <a href="${latest.url}#trends">Dated edition →</a>
          </div>
          ${themes(latest.trends, latest.slug)}
        </section>
        ${history ? `<section id="earlier"><h2>Earlier syntheses</h2>${history}</section>` : ""}
        <p class="fr-about">${scope} ${historyNote}</p>
      </div>
    </div>${about}`;
}

export function archiveBody(issues: Edition[], updates?: Updates) {
  const count = issues.reduce((sum, issue) => sum + issue.items.length, 0);
  const latest = issues.find(issue => issue.trends?.length);
  return `<div class="fr-top"><a href="/research/">← Research</a>${rssLink("Subscribe via RSS")}</div>
    <header class="fr-mast">
      <h1>Friday Research <em>Shortlist</em></h1>
      <p>Weekly readings on web agents, hypermedia, AI in software development and the energy cost of the web.
        ${latest ? `<a href="${trendsUrl}">Read the latest synthesis →</a>` : ""}</p>
    </header>
    ${navigation("")}
    <form class="fr-filters" role="search" aria-label="Filter the reading archive" hidden>
      <label class="fr-search">
        <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>
        <input aria-label="Search readings" name="q" type="search" placeholder="Search ${count} readings">
      </label>
      <select aria-label="Filter by topic" name="topic"><option value="">All topics</option>${topics.map(t => `<option>${esc(t)}</option>`).join("")}</select>
      <label class="fr-only"><input type="checkbox" name="must"> Must reads only</label>
    </form>
    <div class="fr-status" hidden><span role="status"></span>
      <span class="fr-downloads" hidden><button type="button" value="bib">BibTeX</button><button type="button" value="ris">RIS</button></span>
      <button type="reset">Clear filters</button></div>
    <div class="fr-columns">
      <nav class="fr-dates" aria-label="Jump to edition">
        <p>Weekly editions</p>
        <div>${issues.map(issue => `<a href="#week-${issue.slug}"><time datetime="${issue.slug}">${issue.date}</time><span aria-label="${issue.items.length} readings">${issue.items.length}</span></a>`).join("")}</div>
      </nav>
      <div>${issues.map((issue,i) => `<section class="fr-week" id="week-${issue.slug}">
          <div class="fr-top"><p class="fr-date">${i ? "" : "Latest · "}<time datetime="${issue.slug}">${issue.date}</time></p>
          <a class="fr-permalink" aria-label="Full edition for ${issue.date}" href="${issue.url}">Full edition →</a></div>
          <h2>${esc(issue.title)}</h2><p class="fr-intro">${esc(issue.intro)}</p>${synthesis(issue, false)}${list(issue, false, updates)}
        </section>`).join("")}</div>
    </div>
    <p class="fr-about">${historyNote}</p>${about}`;
}

export function issuePage(issue: Edition, updates?: Updates) {
  const { date, slug, title, intro, older, newer } = issue;
  const body = `<div class="fr-top"><a href="${archive}#week-${slug}">← Friday Research Shortlist</a>${rssLink("RSS feed")}</div>
    <article class="fr-issue">
      <p class="fr-date"><time datetime="${slug}">${date}</time> · ${issue.items.length} readings</p>
      <h1>${esc(title)}</h1><p class="fr-intro">${esc(intro)}</p>
      ${issue.trends?.length ? '<a class="fr-source" href="#trends">Read trends across editions ↓</a>'
        : `<a class="fr-source" href="${trendsUrl}">Research trends →</a>`}
      ${issue.items.length ? downloads(slug) : ""}
      ${list(issue, true, updates)}${synthesis(issue, true)}
      <nav class="fr-top" aria-label="Adjacent editions">
        ${older ? `<a href="${older.url}">← ${older.date}</a>` : ""}
        ${newer ? `<a href="${newer.url}">${newer.date} →</a>` : ""}
      </nav>
    </article>${about}`;
  return { title: `${title} · Friday Research Shortlist · ${date}`, description: intro, body };
}

export function feed(issues: Edition[], origin: string, topic?: string) {
  const home = esc(new URL(archive, origin).href);
  const selected = topic ? issues.map(issue => ({
    ...issue, items: issue.items.filter(item => item.topic === topic),
  })).filter(issue => issue.items.length) : issues;
  const self = topic ? home + "topics/" + topicSlug(topic) + "/rss.xml" : home + "rss.xml";
  const entries = selected.map(issue => {
    const link = esc(new URL(issue.url, origin).href);
    const readings = issue.items.map(item => `<li>
      <h2><a href="${esc(item.link)}">${esc(item.title)}</a></h2>
      <p>${item.must ? "<strong>Must read</strong> · " : ""}${esc(item.topic)} · ${esc(item.type)}</p>
      <p>${esc(item.authors)} · ${displayDate(item.date)}</p>
      ${notes(item)}</li>`).join("");
    const trends = !topic && issue.trends?.length
      ? `<h2><a href="${link}#trends">Trends across editions</a></h2>${trendContent(issue.trends)}
        <p><a href="${home}trends/">All research trends</a></p>`
      : "";
    // Escape the reading text for HTML first, then the whole HTML fragment for XML.
    const html = `<p>${topic ? esc(topic) + " · " + issue.date : esc(issue.intro)}</p>${readings ? `<ol>${readings}</ol>` : ""}${trends}${about}`;
    return `<item><title>${esc(topic ? issue.items[0].title : issue.title)} · ${issue.date}</title>
      <link>${link}</link><guid isPermaLink="true">${link}</guid>
      <pubDate>${new Date(issue.slug).toUTCString()}</pubDate>
      <description>${esc(html)}</description></item>`;
  });
  return `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
  <title>Friday Research Shortlist · ${topic ? esc(topic) + " · " : ""}SurviveJS</title><link>${home}</link>
  <atom:link href="${self}" rel="self" type="application/rss+xml"/>
  <description>Weekly research on web agents, hypermedia, software engineering and energy.</description>
  <language>en</language>
  ${entries.join("\n")}
</channel></rss>`;
}
