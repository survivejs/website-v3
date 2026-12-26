import { escapeHtml as esc } from "./metadata.ts";

export const archive = "/research/shortlist/";
const topics = ["Agents", "Hypermedia", "Software engineering", "Energy", "Teaching"];
type Reading = {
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
type Edition = Issue & { url: string; date: string; older?: Link; newer?: Link };

function validDate(value: string) {
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value))
    && new Date(value).toISOString().slice(0, 10) === value;
}

function displayDate(date: string) {
  return new Date(date).toLocaleDateString("en-GB", {
    timeZone: "UTC", day: "numeric", month: "long", year: "numeric",
  });
}

function fields(data: object, strings: string[], other: string[]) {
  const values = data as Record<string, unknown>;
  const keys = new Set([...strings, ...other]);
  return Object.keys(data).every((key) => keys.has(key)) &&
    strings.every((key) => typeof values[key] === "string" && values[key].trim());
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
      if (seen.has(url.href)) throw new Error("Repeated shortlist source: " + item.link);
      seen.add(url.href);
    }
    for (const trend of issue.trends ?? []) {
      const sources = Object.values(trend.sources);
      const weeks = new Set(sources.map(link => dates.get(link)));
      if (!fields(trend, ["title", "summary", "question"], ["sources"])
        || weeks.size < 2 || [...weeks].some(date => !date || date > slug)) {
        throw new Error("Trends must cite readings from at least two editions through " + slug);
      }
    }
    return { ...issue, ...links[i], newer: links[i - 1], older: links[i + 1] };
  });
}

function notes(item: Reading) {
  return `<p>${esc(item.summary)}</p><p class="fr-why"><b>Why it matters</b> ${esc(item.why)}</p>`;
}

function reading(item: Reading, index: number, full: boolean) {
  const title = esc(item.title);
  const badge = item.must ? '<strong class="fr-pick">Must read</strong>' : "";
  const number = String(index + 1).padStart(2, "0");
  const source = `<a href="${esc(item.link)}" rel="external">${title} <span aria-hidden="true">↗</span></a>`;
  const meta = `<span class="fr-tag">${badge}${esc(item.topic)} · ${esc(item.type)}</span>`;
  const by = `<span class="fr-by">${esc(item.authors)} · <time datetime="${item.date}">${displayDate(item.date)}</time></span>`;
  const note = notes(item);
  const content = full
    ? `${meta}<h2>${source}</h2>${by}${note}`
    : `<details><summary>${meta}<span class="fr-name">${title}</span>${by}</summary>
        ${note}<a class="fr-source" href="${esc(item.link)}" rel="external">Read the source <span aria-hidden="true">↗</span></a></details>`;
  return `<li data-topic="${esc(item.topic)}" data-pick="${item.must}" ${full ? `id="reading-${index + 1}"` : ""}>
    <span class="fr-number" aria-hidden="true">${number}</span><div>${content}</div></li>`;
}

function list(issue: Edition, full: boolean) {
  if (!issue.items.length) return "";
  return `<ol>${issue.items.map((item, index) => reading(item, index, full)).join("")}</ol>`;
}

const rssLink = (label: string) => `<a class="fr-rss" href="${archive}rss.xml">
  <svg width="16" height="16" viewBox="0 0 16 16" fill="none" aria-hidden="true">
    <circle cx="3" cy="13" r="1.7" fill="currentColor"/><path d="M1.5 7A7.5 7.5 0 0 1 9 14.5M1.5 2A12.5 12.5 0 0 1 14 14.5" stroke="currentColor" stroke-width="2"/>
  </svg>${esc(label)}</a>`;

const about = `<p class="fr-about">AI-assisted selection and summaries. Dates refer to the linked publication or preprint. Conference acceptance follows the authors’ reports. Each reading links to the original source.</p>`;

function trendContent(trends: Trend[]) {
  const themes = trends.map(t => {
    const links = Object.entries(t.sources).map(([label, url]) =>
      `<a href="${esc(url)}" rel="external">${esc(label)}</a>`).join(" · ");
    return `<div><h3>${esc(t.title)}</h3><p>${esc(t.summary)}</p>
      <p class="fr-question">${esc(t.question)}</p><p class="fr-refs">${links}</p></div>`;
  }).join("");
  return `<p>These comparisons draw on the weekly selections. They cannot tell us how common a practice is across the field.</p>${themes}`;
}

function synthesis(issue: Edition, full: boolean) {
  if (!issue.trends?.length) return "";
  const heading = "Trends across editions";
  const label = `<span class="fr-date">${heading}</span>`;
  const content = trendContent(issue.trends);
  if (full) return `<section class="fr-trends" id="trends"><h2>${heading}</h2>${content}</section>`;
  return `<details class="fr-trends"><summary>${label}<span>${esc(issue.trends[0].title)}</span></summary>
    ${content}<a class="fr-source" href="${issue.url}#trends">Link to this synthesis →</a></details>`;
}

export function archiveBody(issues: Edition[]) {
  const count = issues.reduce((sum, issue) => sum + issue.items.length, 0);
  const latest = issues.find(issue => issue.trends?.length);
  return `<div class="fr-top"><a href="/research/">← Research</a>${rssLink("Subscribe via RSS")}</div>
    <header class="fr-mast">
      <h1>Friday Research <em>Shortlist</em></h1>
      <p>Weekly readings on web agents, hypermedia, AI in software development and the energy cost of the web.
        ${latest ? `<a href="${latest.url}#trends">Read the latest synthesis →</a>` : ""}</p>
    </header>
    <form class="fr-filters" role="search" aria-label="Filter the reading archive" hidden>
      <label class="fr-search">
        <svg aria-hidden="true" width="21" height="21" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8"><circle cx="10" cy="10" r="7"/><path d="M15 15l6 6"/></svg>
        <input aria-label="Search readings" name="q" type="search" placeholder="Search ${count} readings">
      </label>
      <select aria-label="Filter by topic" name="topic"><option value="">All topics</option>${topics.map(t => `<option>${esc(t)}</option>`).join("")}</select>
      <label class="fr-only"><input type="checkbox" name="must"> Must reads only</label>
    </form>
    <div class="fr-status" hidden><span role="status"></span> <button type="reset">Clear filters</button></div>
    <div class="fr-columns">
      <nav class="fr-dates" aria-label="Jump to edition">
        <p>Weekly editions</p>
        <div>${issues.map(issue => `<a href="#week-${issue.slug}"><time datetime="${issue.slug}">${issue.date}</time><span aria-label="${issue.items.length} readings">${issue.items.length}</span></a>`).join("")}</div>
      </nav>
      <div>${issues.map((issue,i) => `<section class="fr-week" id="week-${issue.slug}">
          <div class="fr-top"><p class="fr-date">${i ? "" : "Latest · "}<time datetime="${issue.slug}">${issue.date}</time></p>
          <a class="fr-permalink" aria-label="Full edition for ${issue.date}" href="${issue.url}">Full edition →</a></div>
          <h2>${esc(issue.title)}</h2><p class="fr-intro">${esc(issue.intro)}</p>${synthesis(issue, false)}${list(issue, false)}
        </section>`).join("")}</div>
    </div>
    <p class="fr-about">The August–December 2026 editions draw on the original weekly selections. The month-end syntheses were written in December using sources available by each edition’s date.</p>${about}`;
}

export function issuePage(issue: Edition) {
  const { date, slug, title, intro, older, newer } = issue;
  const body = `<div class="fr-top"><a href="${archive}#week-${slug}">← Friday Research Shortlist</a>${rssLink("RSS feed")}</div>
    <article class="fr-issue">
      <p class="fr-date"><time datetime="${slug}">${date}</time> · ${issue.items.length} readings</p>
      <h1>${esc(title)}</h1><p class="fr-intro">${esc(intro)}</p>
      ${issue.trends?.length ? '<a class="fr-source" href="#trends">Read trends across editions ↓</a>' : ""}
      ${list(issue, true)}${synthesis(issue, true)}
      <nav class="fr-top" aria-label="Adjacent editions">
        ${older ? `<a href="${older.url}">← ${older.date}</a>` : ""}
        ${newer ? `<a href="${newer.url}">${newer.date} →</a>` : ""}
      </nav>
    </article>${about}`;
  return { title: `${title} · Friday Research Shortlist · ${date}`, description: intro, body };
}

export function feed(issues: Edition[], origin: string) {
  const home = esc(new URL(archive, origin).href);
  const entries = issues.map(issue => {
    const link = esc(new URL(issue.url, origin).href);
    const readings = issue.items.map(item => `<li>
      <h2><a href="${esc(item.link)}">${esc(item.title)}</a></h2>
      <p>${item.must ? "<strong>Must read</strong> · " : ""}${esc(item.topic)} · ${esc(item.type)}</p>
      <p>${esc(item.authors)} · ${displayDate(item.date)}</p>
      ${notes(item)}</li>`).join("");
    const trends = issue.trends?.length
      ? `<h2><a href="${link}#trends">Trends across editions</a></h2>${trendContent(issue.trends)}`
      : "";
    // Escape the reading text for HTML first, then the whole HTML fragment for XML.
    const html = `<p>${esc(issue.intro)}</p>${readings ? `<ol>${readings}</ol>` : ""}${trends}${about}`;
    return `<item><title>${esc(issue.title)} · ${issue.date}</title>
      <link>${link}</link><guid isPermaLink="true">${link}</guid>
      <pubDate>${new Date(issue.slug).toUTCString()}</pubDate>
      <description>${esc(html)}</description></item>`;
  });
  return `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom"><channel>
  <title>Friday Research Shortlist · SurviveJS</title><link>${home}</link>
  <atom:link href="${home}rss.xml" rel="self" type="application/rss+xml"/>
  <description>Weekly research on web agents, hypermedia, software engineering and energy.</description>
  <language>en</language>
  ${entries.join("\n")}
</channel></rss>`;
}
