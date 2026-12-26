import { escapeHtml as esc } from "./metadata.ts";
import { about, archive, displayDate, downloads, issuePage, navigation, rssLink, topics, topicSlug } from "./shortlist.ts";
import type { Library, Work } from "./shortlistLibrary.ts";

type Page = { title: string; description: string; body: string };
const credits = "Exports use the credits and dates in the weekly editions. Where a byline ends in “et al.”, check the original for the full list of authors before citing.";
const heading = (href: string, label: string) => `<h2><a href="${href}">${esc(label)} →</a></h2>`;
const tag = (text: string) => `<p class="fr-date">${esc(text)}</p>`;
const title = (w: Work) => `<a href="${w.path}">${esc(w.title)}</a>`;
const readingList = (works: Work[]) => `<ul class="fr-refs">${works.map(w =>
  `<li>${title(w)}<span class="fr-by">${esc(w.authors)} · ${displayDate(w.date)}</span></li>`).join("")}</ul>`;

function changes(updates: Library["updates"]) {
  return updates.map(u => `<section class="fr-change">${tag(u.status + " · " + displayDate(u.date))}
    <p><a rel="external" href="${esc(u.link)}">${esc(u.title)} ↗︎</a></p><p>${esc(u.note)}</p></section>`).join("");
}

function readingBody(w: Work, library: Library) {
  const update = w.updates.length ? `<section id="updates"><h2>Publication history</h2>${changes(w.updates)}</section>` : "";
  const backlinks = w.citedBy.length ? `<section><h2>Discussed in</h2>
    <ul class="fr-refs">${w.citedBy.map(c => `<li><a href="${c.path}">${esc(c.title)}</a></li>`).join("")}</ul></section>` : "";
  const related = w.related.map(r => `<li>${tag(r.reason)}${title(library.work(r.id))}
    ${r.note ? `<p>${esc(r.note)}</p>` : ""}</li>`).join("");
  return `<article class="fr-detail" itemscope itemtype="https://schema.org/CreativeWork">
    ${tag(w.topic + " · " + w.type)}
    <h1 itemprop="name">${esc(w.title)}</h1>
    <p class="fr-by">${esc(w.authors)} · <time itemprop="datePublished" datetime="${w.date}">${displayDate(w.date)}</time></p>
    <div class="fr-actions"><a itemprop="url" href="${esc(w.link)}" rel="external">Read the source ↗︎</a>${downloads(w.id)}</div>
    ${update}
    <section><h2>From the <a href="${archive}${w.week}/">${displayDate(w.week)} edition</a></h2>
      <p itemprop="description">${esc(w.summary)}</p>
      <p class="fr-why"><b>Why it matters</b> ${esc(w.why)}</p>
    </section>
    ${backlinks}
    ${related ? `<section><h2>Related readings</h2><ul class="fr-refs">${related}</ul></section>` : ""}
    <p class="fr-about">${credits}</p>
  </article>`;
}

const quarterLabel = (slug: string) => slug.slice(-2).toUpperCase() + " " + slug.slice(0, 4);

export function libraryPages(library: Library) {
  const { readings, threads, reviews, updates, latest, issues } = library;
  const pages = new Map<string, Page>();
  for (const issue of issues) pages.set(issue.slug, issuePage(issue, latest));

  function page(slug: string, title: string, description: string, content: string, individual = false) {
    const header = `<div class="fr-top"><a href="${archive}">← Friday Research Shortlist</a>${rssLink("RSS feed")}</div>`;
    const mast = `<header class="fr-mast"><h1>${esc(title)}</h1><p>${esc(description)}</p></header>`;
    pages.set(slug, {
      title: `${title} · Friday Research Shortlist`, description,
      body: header + (individual ? "" : mast) + navigation(slug.split("/")[0])
        + `<div class="fr-library">${content}</div>` + about,
    });
  }

  page("readings", "Bibliography", `Download all ${readings.length} readings, choose a topic or open a reading to see its sources and related work.`,
    `<div class="fr-actions">${downloads("all")}<a href="${archive}archive.json">Archive JSON</a></div>
    <p class="fr-about">${credits}</p>
    <nav class="fr-actions" aria-label="Jump to topic">${topics.map(topic =>
      `<a href="#${topicSlug(topic)}">${esc(topic)}</a>`).join("")}</nav>`
    + topics.map(topic => {
      const slug = topicSlug(topic);
      const group = readings.filter(w => w.topic === topic);
      return `<section id="${slug}"><h2>${esc(topic)} (${group.length})</h2>
        <div class="fr-actions"><a href="${archive}topics/${slug}/rss.xml">${esc(topic)} RSS</a>
        ${group.length ? downloads("topic-" + slug) : ""}</div>${readingList(group)}</section>`;
    }).join(""));
  for (const w of readings) {
    page(w.path.slice(archive.length, -1), w.title + " · " + displayDate(w.date), w.summary, readingBody(w, library), true);
  }

  page("threads", "Research threads", "Follow a question across Friday editions. Each thread traces the evidence, what remains uncertain and a way to test it.",
    threads.map(t => `<section>${tag(t.evidence.length + " readings")}${heading(t.path, t.title)}${t.summary}</section>`).join(""));

  for (const t of threads) {
    page("threads/" + t.slug, t.title, t.question,
      `<article class="fr-detail"><a href="${archive}threads/">← All research threads</a>
      <h1>${esc(t.title)}</h1>${t.summary}
      <section><h2>How the evidence changed</h2>
      ${t.history.map(h => `<div class="fr-step"><a class="fr-date" href="${archive}${h.date}/">${displayDate(h.date)}</a>${h.html}</div>`).join("")}</section>
      <section><h2>What remains uncertain</h2>${t.limits}</section>
      <section><h2>A question to test</h2><p>${esc(t.question)}</p>
        <div class="fr-actions"><a href="${archive}questions/#${t.slug}">Study design →</a>
        <a href="${archive}teaching/#${t.slug}">Teaching exercise →</a></div></section>
      <section><h2>Readings in order of selection</h2>${downloads("thread-" + t.slug)}${readingList(t.evidence)}</section>
      </article>`, true);
  }

  page("questions", "Open research questions", "These proposed projects start from gaps in the selected studies. Each includes a comparison you could run and a link back to the evidence.",
    threads.map(t => `<section id="${t.slug}">${tag(t.scope)}<h2>${esc(t.question)}</h2>
      <p>${esc(t.method)}</p><div class="fr-actions"><a href="${t.path}">Follow the evidence →</a>
      <a href="#${t.slug}">Link to this question</a></div></section>`).join(""));

  page("teaching", "Teaching collections", "Pair two readings, ask students for a prediction and change one condition. Each exercise includes a discussion prompt and a reading list.",
    threads.map(t => `<section id="${t.slug}">${tag(t.lesson.length + " readings")}<h2>${esc(t.lessonTitle)}</h2>${t.task}
      <p class="fr-prompt"><b>Discuss</b> ${esc(t.discussion)}</p>
      <div class="fr-actions"><a href="${t.path}">Research thread →</a>
      <a href="#${t.slug}">Link to this exercise</a>${downloads("lesson-" + t.slug)}</div></section>`).join(""));

  page("reviews", "Quarterly reviews", "What changed over three months? Each review returns to the original studies and considers what their findings mean together. Coverage begins on 21 August 2026.",
    reviews.map(r => `<section>${tag(quarterLabel(r.slug) + " · through " + displayDate(r.through))}
      ${heading(r.path, r.title)}<p>${esc(r.intro)}</p></section>`).join(""));
  for (const r of reviews) {
    page("reviews/" + r.slug, r.title + " · " + quarterLabel(r.slug), r.intro,
      `<article class="fr-detail"><a href="${archive}reviews/">← All quarterly reviews</a>
      ${tag(quarterLabel(r.slug) + " · through " + displayDate(r.through))}<h1>${esc(r.title)}</h1>
      <p class="fr-intro">${esc(r.intro)}</p>
      ${r.sections.map(s => `<section><h2>${esc(s.title)}</h2>${s.html}</section>`).join("")}
      <section><h2>Readings in this review</h2>${downloads(r.slug)}${readingList(r.evidence)}</section>
      </article>`, true);
  }
  page("updates", "Publication updates", "Selected changes since the original edition. Follow each link to the revised work or the published paper. The original reading notes stay dated.",
    updates.map(u => `<section>${changes([u])}<a href="${library.work(u.id).path}">Original notes and related work →</a></section>`).join("")
      || "<p>No verified updates yet.</p>");
  return pages;
}
