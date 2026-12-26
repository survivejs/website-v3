---
title: "Implications of Edge Computing for Static Site Generation"
question: "Which parts of a static site can change after the build?"
year: 2023
authors: "Juho Vepsäläinen, Arto Hellas and Petri Vuorimaa"
venue: "WEBIST"
publisher: "https://doi.org/10.5220/0012173900003584"
pdf: "https://www.scitepress.org/Papers/2023/121739/121739.pdf"
topic: "Cloud & edge"
secondaryTopic: "Rendering"
website: "https://www.researchgate.net/publication/375814983_Implications_of_Edge_Computing_for_Static_Site_Generation"
websiteLabel: "Read about edge computing and SSG"
description: "A static site can keep its prebuilt pages and serve changing resources from a location near the visitor."
order: 16
abstract: "Static site generation (SSG) is a common technique in the web development space to create performant websites that are easy to host. Numerous SSG tools exist, and the approach has been complemented by newer approaches, such as Jamstack, that extend its usability. Edge computing represents a new option to extend the usefulness of SSG further by allowing the creation of dynamic sites on top of a static backdrop, providing dynamic resources close to the user. In this paper, we explore the impact of the recent developments in the edge computing space and consider its implications for SSG."
relatedPapers: ["edge-powered-islands", "static-generation-dynamic-web"]
---

## What a site generator prepares

A static site generator creates pages ahead of time, making them straightforward to host and serve. The paper starts with this familiar publishing model and examines what edge computing adds when a page also needs information that can change between builds.

## Moving the changing part closer

An edge service can supply a dynamic resource near the person requesting it. That leaves the rest of the site available as static files. The paper explores how this division of work could extend the range of sites that can use static generation.
