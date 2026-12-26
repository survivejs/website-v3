# SurviveJS - Site

This is the source of [https://survivejs.com/](https://survivejs.com/).

## Development

First, clone this repository:

```bash
git clone https://github.com/survivejs/website-v3
```

Set up a `.dev.vars` file:

```bash
GET_IMAGES_ENDPOINT=TODO
GET_IMAGES_TOKEN=TODO
IMAGES_API_URL=TODO
IMAGES_ROOT=TODO
```

Bootstrap the project:

```bash
npm run bootstrap
```

Start the development server:

```bash
npm run start
```

Now you can open the local Wrangler URL.

## Building

Build using the following command:

```bash
npm run build
```

Validate the Cloudflare Worker bundle:

```bash
npm run worker:dry-run
```

## Book source dates

Book overviews show the latest commit affecting the book repository’s
`manuscript` directory. Chapters show the latest commit affecting their own
source file, following renames. Dates use the Git committer date and link to
the exact commit; they do not indicate a technical review of the material.

These dates come from the checked-out repositories under `books/`. Run
`npm run fetch:book-repositories` before building to refresh those checkouts.
Keep their full Git history: builds from source archives or shallow clones
show “Git history unavailable” instead of a guessed date.

## PageSpeed debugging

Run local Lighthouse audits for mobile and desktop:

```bash
npm run lighthouse:local
```

The command builds the site, serves `./build` locally, and writes HTML/JSON
reports to `reports/lighthouse/`.

If Chromium is missing, install the pinned browser first:

```bash
npm run playwright:install
```

For local Agent CI and more Lighthouse options, see
[`docs/development.md`](./docs/development.md).

## Disqus URL migration

When book routes move, generate a Disqus URL Mapper CSV from a Disqus export:

```bash
node utils/generate-disqus-rewrites.js \
  ../site-disqus/survivejs-2026-05-16T09_44_20.025877-all.xml \
  /tmp/disqus-url-map.csv
```

Upload the generated CSV in Disqus under Discussions > Tools > Migrate Threads
> Upload URL Map. Disqus documents this as the required path when a thread URL
changes by more than the base domain.

## License

The site content is available under [CC BY-NC-ND license](https://creativecommons.org/licenses/by-nc-nd/4.0/legalcode). So, as long as there's a proper attribution, you can reuse the content. Ideally, you would contribute your improvements back, but that's not necessary.

The site source is available under [MIT license](./LICENSE).

### Content metadata

Page metadata is rendered centrally by `site/utilities/metadata.ts`. Every content
page must have a title and description; a missing value fails the build. Book
chapters derive these from the manuscript, and topic archives get a description
from their topic name. Canonical and Open Graph URLs use the production site URL
and match sitemap paths. The error page is `noindex`; the feeds and verification
file are excluded from the sitemap.

JSON-LD describes pages, blog posts, the site, and the author profile. Blog dates
come from frontmatter; book modification dates come from Git, with no build-date
fallback. Atom entries use the same canonical URLs, authors, and source dates.
The [combined research RSS feed](https://survivejs.com/research/rss.xml) draws
papers from `pages/papers/` and completed advised theses from `pages/theses.json`.
The research page also links to separate feeds for each collection.
The shared 1200×630 social preview is bundled at `/images/social.png`; regenerate
it with `npm run generate:social-image` (requires Playwright Chromium).

Run `npm test`, `npm run build:site:validate`, then `npm run check:metadata` to
check the rendered metadata and sitemap together.

### Paper abstracts

For papers in `pages/papers/`, use the abstract from the version of record
whenever available. Check the DOI and wording against the published paper.
If only a preprint or accepted manuscript is available, identify it with
`abstractLabel`. Keep the plain-language summary in `description` and the page
body, and draw examples from the paper itself.

### Friday Research Shortlist

The [reading archive](https://survivejs.com/research/shortlist/) is separate from
the author's papers and thesis feeds. Add one public edition by copying the
structure of an existing `pages/shortlist/YYYY-MM-DD.json` file. Use the Friday
date in Helsinki for the filename. The index, dated pages, adjacent-edition
links, [research trends](https://survivejs.com/research/shortlist/trends/) and
[full-text RSS feed](https://survivejs.com/research/shortlist/rss.xml)
are generated at build time. Keep each edition’s URL stable so its RSS identifier
stays the same when correcting the text.

Use the [editorial guidelines for Elements of Scalable Web Development](https://github.com/bebraw/scalability_book/blob/main/docs/editorial-guidelines.md)
when writing or reviewing the shortlist. Keep the limits of each study beside
the result and give readers a way to check the implication for themselves.

Write a headline, a short introduction and up to ten readings. For each,
supply a primary HTTPS link, exact title, author credit, ISO publication date,
source type, one topic, a boolean `must`, a concise summary with limitations,
and a concrete research or teaching implication in `why`. For arXiv items,
use the relevant posting date. Check for previous coverage, including alternate
versions. For a quiet week, explain it in the introduction and use an empty
items array.

For each theme in a cross-week synthesis, add a `trends` entry with a
`title`, `summary`, a testable `question`, and `sources` mapping short labels to
exact reading URLs from at least two editions up to that Friday. In the
summary, link each study where you discuss it. Write
`[September’s Affora study][Control study]` to use the URL stored under
`Control study` in that theme’s `sources`. Keep the summary to one paragraph
of plain text and reference links. Cite every source in the paragraph.

At build time, ScholarMark resolves these Markdown links using the definitions
in `sources`. The build checks that every link points to a listed reading and
uses the same HTML for the archive, dated edition, trends page and RSS feed.
Only the summary supports this markup. See the 25 December 2026 edition for
an example.

The trends page automatically displays the newest synthesis first and keeps
earlier ones under their dates. When an edition has no synthesis, the previous
one stays at the top. Link to a specific version using the edition’s `#trends`
anchor. Do not copy private notes into the repository or PR description.
Run `node --test site/utilities/shortlist.test.ts` before sending a change.

#### The shared bibliography

The dated files own the reading notes. Keep the original URL stable. The
build derives one ID per work from its arXiv identifier, DOI or source URL.
The ID survives a change in position within an edition. Check the
[archive JSON](https://survivejs.com/research/shortlist/archive.json) for
existing IDs, links, related readings and citations. To get an ID for a
new source, run this from the repository root with its URL.

```sh
node --input-type=module -e 'import {readingId} from "./site/utilities/bibliography.ts"; console.log(readingId(process.argv[1]))' https://arxiv.org/abs/2609.19125
```

Readings have permanent pages under `readings/`. The [bibliography](https://survivejs.com/research/shortlist/readings/)
links to the five topic feeds. Individual readings, topics, editions, threads,
exercises and reviews have BibTeX and RIS downloads. In the archive, filter
the readings and choose a format to export just the matches. ScholarMark
resolves the reference links, validates BibTeX in tests and supplies author
names for RIS. Some archived bylines are abbreviated. Check the original
source before using an export in a publication.

#### Friday editorial work

Review the four arrays in `pages/shortlist-library/` alongside each new
edition. Only edit a collection when the evidence warrants a change.
Use a single paragraph with inline references such as
`[the Affora control study][arxiv-2609.19125]` in the fields described
below. ScholarMark links the text directly to the source. Keep all other
fields plain. Preserve slugs so that links from earlier editions still work.

- **threads.json** follows one question across weeks. Revise `summary` and
  `limits` as new evidence changes the answer. Append one dated `history`
  entry per relevant edition in chronological order. Each `text` cites
  work already available that Friday. Keep a proposed `question`, `method`
  and `scope` alongside it. Each `lesson.task` pairs at least two readings.
  Give students something to try and a way to check their reasoning in
  `lesson.discussion`. These entries also supply the research questions and
  teaching collections.
- **connections.json** links a newer reading (`from`) with an earlier one
  (`to`). Choose `Extends`, `Qualifies`, `Contrasts with` or `Supports` and
  justify that comparison in `note`. The site adds the reverse link.
  Other suggestions name a shared discussion or topic.
- **reviews.json** covers each calendar quarter through its last Friday.
  On that Friday, add the quarter's review once. On a delayed run, check
  the preceding quarter for a missing review. Use `YYYY-qN` as the slug
  and the last covered Friday as `through`. Compare evidence across weeks
  in two or more sections. Each section's `text` cites at least two studies.
  State the actual coverage dates and explain gaps in the selected material.
  Preserve earlier reviews.
- **publications.json** records later versions without changing old notes.
  Run `npm run --silent shortlist:check-publications` and inspect the
  JSON report. It checks arXiv in batches and exits nonzero when coverage
  is incomplete. Treat comments, DOIs and version numbers as leads. Check
  the publisher and proceedings by title and authors as well. Compare
  versions and record only verified material changes, acceptances or
  publications. Supply the original `id`, source `date` (YYYY-MM-DD or
  YYYY-MM when only the month is known), `status` (`Revision`, `Accepted`,
  `Published`), `link` to the version or publisher, exact `title` and
  a short `note` explaining what changed. A preprint DOI alone does not
  establish peer review.

Run `npm test`, `npm run build`, `npm run check:metadata` and
`npm run test:browser`. Check the latest reading and its exports, the
affected topic feed, new inline citations and any updated collection on
the preview. Keep generated files under `build/` out of the commit.


### Unlisted typing games

Gustwind copies `assets/games/` into the static build. Open `/games/` locally
to choose Nachtwache (German), Sampo (Finnish) or Fables en fuite (French).
All three run in the browser, share keyboard and speech modules, and save progress under
separate local storage keys. Append `?debug=voice` to a game URL for the
optional microphone diagnostics.

Keep these pages out of navigation, Pagefind and the sitemap. Anyone with
the URL can play. The robots directives discourage indexing and provide no
access control. The local Three.js 0.160.1 module and Lilita One and Nunito
fonts have their licenses in `assets/games/vendor/`.

The site build writes the games' CSS, modules, scripts, fonts and illustrations
to `build/games/static/` with the first 16 hex digits of SHA-256 in each
filename. Each hash includes the rewritten paths of its dependencies.
Use quoted file paths and explicit relative imports in the games, including
for lazy modules and images used by scripts. Only hashed assets receive the
one-year immutable cache policy. The HTML pages keep their shareable URLs.
