---
title: "Bridging Static Site Generation with the Dynamic Web"
question: "Can one site description support both static publishing and browser editing?"
year: 2022
authors: "Juho Vepsäläinen and Petri Vuorimaa"
venue: "ICWE"
publisher: "https://doi.org/10.1007/978-3-031-09917-5_32"
pdf: "https://aaltodoc.aalto.fi/server/api/core/bitstreams/a0bbd5d2-410c-4199-9142-f94685cf3b4b/content"
abstractLabel: "Springer abstract"
topic: "Frameworks & tooling"
secondaryTopic: "Architecture & APIs"
website: "https://research.aalto.fi/en/publications/bridging-static-site-generation-withthedynamic-web/"
websiteLabel: "Read the paper at Aalto"
description: "The authors show how Gustwind generates static pages from a JSON site description. They propose giving a browser editor access to the same description."
order: 17
abstract: "Historically web sites have been developed using HTML for their markup either by authoring it directly or through abstraction to generate it. The currently available tools exist in a continuum of static, developer-oriented tools and dynamic services that cater to non-technical users. In this paper, we propose an approach that sits in the middle by using JSON for site definitions. The definition is leveraged on the client-side for editing, bridging the continuum’s ends."
relatedPapers: ["edge-computing-static-sites"]
---

## How does Gustwind build a page?

In Section 2.4, a JSON route tells Gustwind to read the project’s `README.md`, convert the Markdown to HTML and render it with the homepage layout. A second example shows how one route can generate a separate page for each blog post.

## Could an editor run on the published site?

The proposal depends on capturing everything an editor needs in the site description. That limits the use of separate stylesheets, for example. Section 3 leaves open whether serving the JSON alongside the generated HTML would let authors edit the site directly in the browser.
