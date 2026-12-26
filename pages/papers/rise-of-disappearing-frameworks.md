---
title: "The Rise of Disappearing Frameworks in Web Development"
question: "Why did web developers start building frameworks that disappear?"
year: 2023
authors: "Juho Vepsäläinen, Arto Hellas and Petri Vuorimaa"
venue: "ICWE"
publisher: "https://doi.org/10.1007/978-3-031-34444-2_23"
pdf: "https://arxiv.org/pdf/2304.01947"
topic: "Frameworks & tooling"
secondaryTopic: "Rendering"
website: "https://www.researchgate.net/publication/371617502_The_Rise_of_Disappearing_Frameworks_in_Web_Development"
websiteLabel: "Read about disappearing frameworks"
description: "Disappearing frameworks grew out of an effort to recover some of the simplicity of static pages while building dynamic applications."
order: 14
abstract: "The evolution of the web can be characterized as an emergence of frameworks paving the way from static websites to dynamic web applications. As the scope of web applications has grown, new technical challenges have emerged, leading to the need for new solutions. The latest of these developments is the rise of so-called disappearing web frameworks that question the axioms of earlier generations of web frameworks, providing benefits of the early web and simple static sites."
relatedPapers: ["disappearing-frameworks-2023", "resumability", "edge-powered-islands"]
---

## How frameworks changed the page

The paper follows the shift from publishing static websites to building applications that respond to their users. Frameworks made those applications practical. As their scope grew, developers also faced new technical problems.

## What can disappear?

A developer can use a framework to build a site while sending little of the framework itself to a visitor’s browser. The authors describe two routes. Astro lets developers isolate interactive parts of a page as islands. Marko and Qwik use a compiler to find places where the browser can load smaller pieces of code. The [follow-up survey](/research/disappearing-frameworks-2023/) compares the tools available in mid-2023.
