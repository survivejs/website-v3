import test from "node:test";
import assert from "node:assert/strict";
import { checkPublications } from "./check-shortlist-publications.mjs";

const reading = (id = "2608.12345") => ({
  link: "https://arxiv.org/abs/" + id, type: "Preprint", title: "Initial title",
});
const entry = (id, fields = "") => `<entry>
  <id>http://arxiv.org/abs/${id}</id><title>Results &amp; limits</title>
  <updated>2026-09-11T12:36:47Z</updated>${fields}</entry>`;
const feed = body => new Response(`<feed xmlns="http://www.w3.org/2005/Atom"
  xmlns:arxiv="http://arxiv.org/schemas/atom">${body}</feed>`);
const issues = [{ slug: "2026-08-21", items: [reading(), { link: "https://example.org/report" }] }];

test("query the latest version in spaced batches, using stable IDs and ignoring other sites", async () => {
  const calls = [];
  const items = Array.from({ length: 51 }, (_, i) => reading("2608." + (10000 + i) + "v2"));
  const result = await checkPublications([{ ...issues[0], items }], [], {
    request: async url => {
      const { searchParams } = new URL(url);
      const ids = searchParams.get("id_list").split(",");
      assert.equal(Number(searchParams.get("max_results")), ids.length);
      calls.push(ids.length);
      return feed(ids.map(id => entry(id + "v2")).join(""));
    },
    wait: async delay => calls.push(delay),
  });
  assert.deepEqual(calls, [50, 3200, 1]);
  assert.deepEqual(result, { checked: 51, total: 51, candidates: [], errors: [] });
});

test("suggest independent leads without labelling an unverified DOI as published", async () => {
  const request = async () => feed(entry("2608.12345v2", `
    <arxiv:doi>https://doi.org/10.1234/Article</arxiv:doi>
    <arxiv:journal_ref>Proceedings of a conference</arxiv:journal_ref>
    <arxiv:comment>Accepted at Example</arxiv:comment>`));
  const result = await checkPublications(issues, [], { request });
  assert.equal(result.checked, 1);
  const [lead] = result.candidates;
  assert.equal(lead.title, "Results & limits");
  assert.equal(lead.id, "arxiv-2608.12345");
  assert.equal(lead.link, "https://arxiv.org/abs/2608.12345v2");
  assert.deepEqual(lead.reasons, ["revision", "DOI", "journal reference", "author comment"]);
  assert.equal(lead.status, undefined);
  const logged = [
    { id: lead.id, status: "Revision", link: lead.link },
    { id: lead.id, status: "Published", link: "https://doi.org/10.1234/article" },
  ];
  assert.deepEqual((await checkPublications(issues, logged, { request })).candidates, []);
});

test("ignore revisions already available that Friday and distinguish journal DOIs from arXiv mirrors", async () => {
  const archived = [{ ...issues[0], slug: "2026-09-11" }];
  const query = doi => checkPublications(archived, [], {
    request: async () => feed(entry("2608.12345v2", `<arxiv:doi>${doi}</arxiv:doi>`)),
  });
  assert.deepEqual((await query("10.48550/arXiv.2608.12345")).candidates, []);
  assert.deepEqual((await query("10.1234/article")).candidates[0].reasons, ["DOI"]);
});

test("surface failed requests, malformed responses, API errors and partial coverage", async () => {
  for (const [request, expected] of [
    [async () => new Response("", { status: 429 }), /HTTP 429/],
    [async () => new Response("<feed><entry>"), /incomplete arXiv feed/],
    [async () => feed("<entry><title>Error</title><summary>Bad query</summary></entry>"), /Bad query/],
    [async () => feed(""), /Missing entries: arxiv-2608.12345/],
    [async () => feed(entry("2608.11111v3")), /Unexpected or duplicate/],
  ]) {
    const report = await checkPublications(issues, [], { request });
    assert.equal(report.checked, 0);
    assert.equal(report.total, 1);
    assert.match(report.errors[0], expected);
  }
});
