import assert from "node:assert/strict";
import { readdirSync, readFileSync } from "node:fs";
import test from "node:test";
import { parseBibTeX } from "scholarmark";
import { bibtex, identifiers, readingId, ris, type Citation } from "./bibliography.ts";

const sample: Citation = {
  authors: "Jérôme Maquoi et al.", title: "AI & the web at 90%", date: "2026-09-10",
  type: "Preprint", link: "https://arxiv.org/abs/2609.12345v2",
};

test("revisions and resolver links identify a single work without altering the cited URL", () => {
  for (const link of [
    sample.link, "https://arxiv.org/pdf/2609.12345.pdf", "https://arxiv.org/html/2609.12345v1#sec1",
    "https://doi.org/10.48550/arXiv.2609.12345",
  ]) {
    assert.equal(readingId(link), "arxiv-2609.12345");
    assert.equal(identifiers(link).arxiv, "2609.12345");
  }
  const doi = "https://doi.org/10.1234/Article.57";
  assert.match(readingId(doi), /^doi-[a-f0-9]{16}$/);
  assert.equal(readingId(doi), readingId("https://publisher.example/articles/10.1234/article.57/full"));
  assert.equal(readingId(doi), readingId("https://link.springer.com/content/pdf/10.1234/article.57.pdf"));
  assert.deepEqual(identifiers("https://dx.doi.org/10.1234%2Farticle.57"), { doi: "10.1234/article.57" });
  const web = "https://example.org/issue?name=E%20R&n=42";
  assert.match(readingId(web), /^web-[a-f0-9]{16}$/);
  assert.equal(readingId(web), readingId(web + "&utm_campaign=test&fbclid=1"));
  assert.notEqual(readingId(web), readingId(web + "#comment-18"));
  assert.notEqual(readingId(web), readingId("https://example.org/issue?n=43"));
});

test("preserve incomplete credits, multiple authors, organizations and publication identifiers", () => {
  const item = { ...sample, doi: "10.1234/published" };
  const bib = bibtex([item]);
  assert.ok(bib.includes("author = {Jérôme Maquoi and others}"));
  assert.ok(bib.includes("title = {{AI \\& the web at 90\\%}}"));
  assert.ok(bib.includes("eprint = {2609.12345}"));
  assert.ok(bib.includes("doi = {10.1234/published}"));
  const exportText = ris([item]);
  assert.ok(exportText.includes("DO  - 10.1234/published"));
  assert.ok(exportText.includes("AN  - arXiv:2609.12345"));
  assert.ok(exportText.includes("DA  - 2026/09/10"));
  assert.ok(exportText.includes("N1  - Abbreviated author credit"));
  assert.deepEqual(exportText.match(/^AU  - .+/gm), ["AU  - Maquoi, Jérôme"]);
  const names = (authors: string) => ris([{ ...sample, authors }]).match(/^AU  - .+/gm);
  assert.deepEqual(names("Alek Yu, Ada Lee, and Saïd He"), ["AU  - Yu, Alek", "AU  - Lee, Ada", "AU  - He, Saïd"]);
  assert.deepEqual(names("W3C Sustainable Web Interest Group"), ["AU  - W3C Sustainable Web Interest Group"]);
  assert.deepEqual(names("Ian Jacobs, W3C"), ["AU  - Jacobs, Ian"]);
  const noisy = { ...sample, title: "Unusual {title}\r\nTY  - JOUR", link: "https://example.org/?q=}" };
  assert.equal(ris([noisy]).match(/^TY  - /gm)?.length, 1);
  assert.equal(parseBibTeX(bibtex([noisy])).length, 1);
});

test("the archive has distinct IDs, one ScholarMark-readable BibTeX entry and one RIS record per reading", () => {
  const items: Citation[] = readdirSync("pages/shortlist").filter(name => name.endsWith(".json"))
    .flatMap(name => JSON.parse(readFileSync("pages/shortlist/" + name, "utf8")).items);
  const ids = items.map(item => readingId(item.link));
  assert.equal(new Set(ids).size, items.length);
  const entries = parseBibTeX(bibtex(items));
  assert.deepEqual(entries.map(entry => entry.id), ids);
  const records = ris(items).trim().split("\r\n\r\n");
  assert.equal(records.length, items.length);
  for (const [i, item] of items.entries()) {
    assert.ok(entries[i].author?.length);
    assert.equal(entries[i].issued?.["date-parts"]?.[0][0], Number(item.date.slice(0, 4)));
    assert.ok(records[i].startsWith("TY  - "));
    assert.ok(records[i].includes("ID  - " + ids[i]));
    assert.ok(records[i].includes("UR  - " + new URL(item.link).href));
    assert.ok(records[i].endsWith("ER  -"));
  }
});
