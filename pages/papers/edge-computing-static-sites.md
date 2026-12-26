---
title: "Implications of Edge Computing for Static Site Generation"
question: "How does generating pages at the edge compare with building them in advance?"
year: 2023
authors: "Juho Vepsäläinen, Arto Hellas and Petri Vuorimaa"
venue: "WEBIST"
publisher: "https://doi.org/10.5220/0012173900003584"
pdf: "https://www.scitepress.org/Papers/2023/121739/121739.pdf"
topic: "Cloud & edge"
secondaryTopic: "Rendering"
website: "https://www.researchgate.net/publication/375814983_Implications_of_Edge_Computing_for_Static_Site_Generation"
websiteLabel: "Read about edge computing and SSG"
description: "On repeated requests, a test blog served its index about as quickly from an edge cache as from a prebuilt file."
order: 16
abstract: "Static site generation (SSG) is a common technique in the web development space to create performant websites that are easy to host. Numerous SSG tools exist, and the approach has been complemented by newer approaches, such as Jamstack, that extend its usability. Edge computing represents a new option to extend the usefulness of SSG further by allowing the creation of dynamic sites on top of a static backdrop, providing dynamic resources close to the user. In this paper, we explore the impact of the recent developments in the edge computing space and consider its implications for SSG."
relatedPapers: ["edge-powered-islands", "static-generation-dynamic-web"]
---

## When does the server build the page?

The researchers built three versions of a blog with 100 posts. One generated every page before deployment. Another rendered each page on request at a server near the visitor. The third generated a page on demand and cached it for later requests. This technique, called incremental static regeneration, saves work at build time but can leave readers with an outdated copy.

## What did the benchmark measure?

Figure 3 compares response times over 30 seconds of repeated requests to the blog index. The researchers added a 100 ms delay to simulate server work. Only the version that rendered every request incurred that delay each time. The authors expect little difference without the delay.

The tests ran from one location and excluded images and styling. Section 5.4 also considers how a static page could fetch individual sections from the edge. That proposal falls outside the blog benchmark.
