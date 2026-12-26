---
title: "Bridging Static Site Generation with the Dynamic Web"
question: "Can one site description support both static publishing and browser editing?"
year: 2022
authors: "Juho Vepsäläinen and Petri Vuorimaa"
venue: "ICWE"
publisher: "https://doi.org/10.1007/978-3-031-09917-5_32"
pdf: "https://aaltodoc.aalto.fi/server/api/core/bitstreams/a0bbd5d2-410c-4199-9142-f94685cf3b4b/content"
abstractLabel: "Author’s note"
topic: "Frameworks & tooling"
secondaryTopic: "Architecture & APIs"
website: "https://research.aalto.fi/en/publications/bridging-static-site-generation-withthedynamic-web/"
websiteLabel: "Read the paper at Aalto"
description: "The authors propose a shared JSON description so that a site built from static files can also be edited in a browser."
order: 17
abstract: "Petri Vuorimaa and I explored how a JSON site definition could support both static site generation and editing in the browser. The paper draws on my work on Gustwind, the site generator I use for SurviveJS."
relatedPapers: ["edge-computing-static-sites"]
---

## A site described in JSON

Juho Vepsäläinen and Petri Vuorimaa explored a publishing question through Gustwind, the generator used for SurviveJS. They considered how to describe a site in JSON so that a generator could turn that description into static pages.

## Editing the same description

An author could make a change in a browser editor, and the generator could use that change when it next prepares the site. The common description would let developers keep their static publishing workflow while giving other contributors a way to edit pages in the browser.
