import { createHash } from "node:crypto";
import { publicationCitationEntries } from "scholarmark";

export type Citation = {
  link: string; title: string; authors: string; type: string; date: string;
  doi?: string; arxiv?: string;
};

// Keep the cited URL (including a pinned revision) separate from the work's identity.
export function identifiers(link: string): { doi?: string; arxiv?: string } {
  const url = new URL(link);
  let path: string;
  try { path = decodeURIComponent(url.pathname).toLowerCase(); }
  catch { return {}; }
  if (/^(?:www\.|export\.)?arxiv\.org$/.test(url.hostname)) {
    const match = /^\/(?:abs|pdf|html|format|src)\/(\d{4}\.\d{4,5})(?:v\d+)?(?:\.pdf)?\/?$/.exec(path);
    if (match) return { arxiv: match[1] };
  }
  // DOI resolvers and publisher permalinks such as Springer and Frontiers.
  const match = /\/(10\.\d{4,9}\/\S+)$/.exec(path);
  if (!match) return {};
  let doi = match[1].replace(/\/$/, "");
  if (!/(^|\.)doi\.org$/.test(url.hostname)) doi = doi.replace(/\/(?:full|pdf|abstract)$/, "");
  if (path.startsWith("/content/pdf/")) doi = doi.replace(/\.pdf$/, "");
  const mirror = /^10\.48550\/arxiv\.(\d{4}\.\d{4,5})(?:v\d+)?$/.exec(doi);
  return mirror ? { doi, arxiv: mirror[1] } : { doi };
}

export function readingId(link: string): string {
  const { arxiv, doi } = identifiers(link);
  if (arxiv) return "arxiv-" + arxiv;
  const url = new URL(link);
  // Keep the order and encoding of significant parameters, including signed URLs.
  url.search = url.search.slice(1).split("&")
    .filter(pair => !/^(?:utm_[^=]*|fbclid|gclid|msclkid|mc_cid|mc_eid)(?:=|$)/i.test(pair)).join("&");
  const hash = createHash("sha256").update(doi ?? url.href).digest("hex").slice(0, 16);
  return (doi ? "doi-" : "web-") + hash;
}

const line = (text: string) => text.replace(/\s+/gu, " ").trim();
const escapes: Record<string, string> = {
  "\\": "\\textbackslash{}", "{": "\\textbraceleft{}", "}": "\\textbraceright{}",
  "~": "\\textasciitilde{}", "^": "\\textasciicircum{}",
};
const tex = (text: string) => line(text).replace(/[\\{}~^&%$#_]/g, c => escapes[c] ?? "\\" + c);

function credit(byline: string) {
  // The archive uses “Given Family and Given Family” or a single byline with
  // an affiliation after a comma. Keep institutions together and flag omissions.
  const text = line(byline);
  const abbreviated = / et al\.?$/i.test(text);
  const by = text.replace(/ et al\.?$/i, "");
  const [names, affiliation] = by.includes(" and ") ? [by] : by.split(", ");
  const authors = names.split(/, (?:and )?| and /).map(name => {
    const literal = !name.includes(" ") || / (?:Group|Foundation|Team|Labs|Engineering|Alignment|\(.+\))$/.test(name);
    return literal ? "{" + tex(name) + "}" : tex(name);
  });
  if (abbreviated) authors.push("others");
  return { authors: authors.join(" and "), affiliation, abbreviated };
}

function record(item: Citation) {
  const { authors, affiliation, abbreviated } = credit(item.authors);
  const ids = identifiers(item.link);
  const doi = item.doi ?? ids.doi;
  const arxiv = item.arxiv ?? ids.arxiv;
  const id = readingId(item.link);
  // The weekly records don't specify venues, so avoid inventing required
  // journal or proceedings fields. Preserve the source type in howpublished.
  const fields = {
    author: authors, title: "{" + tex(item.title) + "}", year: item.date.slice(0, 4),
    date: item.date, howpublished: tex(item.type),
    url: new URL(item.link).href.replace(/[{}\\]/g, encodeURIComponent),
    ...(affiliation && { organization: tex(affiliation) }),
    ...(doi && { doi: tex(doi) }),
    ...(arxiv && { archivePrefix: "arXiv", eprint: tex(arxiv) }),
  };
  const values = Object.entries(fields).map(([field, value]) => `  ${field} = {${value}}`);
  const bib = `@misc{${id},\n${values.join(",\n")}\n}\n`;
  return { id, bib, item, affiliation, abbreviated, doi, arxiv };
}

export function bibtex(items: readonly Citation[]) {
  return items.map(item => record(item).bib).join("\n");
}

const risTypes: Record<string, string> = {
  "Journal article": "JOUR", "Conference paper": "CPAPER", "Workshop paper": "CPAPER",
  Report: "RPRT", Standards: "STAND", Dataset: "DATA", Preprint: "UNPB",
  Analysis: "ELEC", "Release notes": "ELEC",
};

export function ris(items: readonly Citation[]) {
  const records = items.map(record);
  // Use ScholarMark’s BibTeX name handling for the individual RIS authors.
  const entries = publicationCitationEntries(records.map(r => r.bib).join("\n"));
  return records.map(({ id, item, affiliation, abbreviated, doi, arxiv }) => {
    const entry = entries.get(id);
    if (!entry?.authors.length) throw new Error("Cannot read exported citation " + id);
    const authors = abbreviated ? entry.authors.slice(0, -1) : entry.authors;
    const fields = [
      "TY  - " + (risTypes[item.type] ?? "GEN"),
      "ID  - " + id,
      "TI  - " + line(item.title),
      ...authors.map(a => "AU  - " + (a.literal ?? [a.family, a.given].filter(Boolean).join(", "))),
      affiliation && "AD  - " + affiliation,
      "PY  - " + entry.year,
      "DA  - " + item.date.replaceAll("-", "/"),
      "M3  - " + line(item.type),
      "UR  - " + new URL(item.link).href,
      doi && "DO  - " + line(doi),
      arxiv && "AN  - arXiv:" + line(arxiv),
      abbreviated && "N1  - Abbreviated author credit from the shortlist. Check the source for all authors.",
      "ER  -",
    ];
    return fields.filter(Boolean).join("\r\n") + "\r\n";
  }).join("\r\n");
}
