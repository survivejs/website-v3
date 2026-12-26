import { canonicalUrl, escapeHtml } from "../utilities/metadata.ts";

type CatalogEntry = {
  title: string;
  year: number;
  topic: string;
  secondaryTopic?: string;
};

type ResearchFeedContext = {
  url: string;
  meta: { url: string; title: string; description: string; language: string };
  papers?: (CatalogEntry & {
    authors: string;
    publication: string;
    description: string;
    status?: string;
    url: string;
  })[];
  theses?: (CatalogEntry & {
    author: string;
    degree: string;
    abstract: string;
    website: string;
  })[];
};

function renderResearchFeed({
  url,
  meta,
  papers = [],
  theses = [],
}: ResearchFeedContext) {
  const paperItems = papers.map((paper) => ({
    ...paper,
    category: paper.status || "Research paper",
    url: canonicalUrl(meta.url, paper.url),
    description: `${paper.publication} — ${paper.description}`,
    author: paper.authors,
  }));
  const thesisItems = theses.map((thesis) => ({
    ...thesis,
    category: `${thesis.degree} thesis`,
    url: thesis.website,
    description: `${thesis.author}, ${thesis.degree} thesis (${thesis.year}) — ${thesis.abstract}`,
  }));
  const items = [...paperItems, ...thesisItems]
    .sort((a, b) => b.year - a.year)
    .map((item) => {
      const link = escapeHtml(item.url);
      const categories = [item.category, item.topic, item.secondaryTopic]
        .filter(Boolean)
        .map((category) => `<category>${escapeHtml(category)}</category>`)
        .join("\n      ");

      return `<item>
      <title>${escapeHtml(item.title)}</title>
      <link>${link}</link>
      <guid isPermaLink="true">${link}</guid>
      <description>${escapeHtml(item.description)}</description>
      ${item.author ? `<dc:creator>${escapeHtml(item.author)}</dc:creator>` : ""}
      ${categories}
    </item>`;
    });

  return `<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:dc="http://purl.org/dc/elements/1.1/">
  <channel>
    <title>${escapeHtml(meta.title)}</title>
    <link>${escapeHtml(canonicalUrl(meta.url, "/research/"))}</link>
    <description>${escapeHtml(meta.description)}</description>
    <language>${escapeHtml(meta.language)}</language>
    <atom:link href="${escapeHtml(canonicalUrl(meta.url, url))}" rel="self" type="application/rss+xml"/>
    ${items.join("\n    ")}
  </channel>
</rss>`;
}

export function init() {
  return {
    researchFeed(this: { context: ResearchFeedContext }) {
      return renderResearchFeed(this.context);
    },
  };
}
