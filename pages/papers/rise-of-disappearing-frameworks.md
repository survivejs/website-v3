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
description: "The authors argue that developers can keep the reusable components of single-page applications while sending little or no JavaScript for the static parts of a page."
order: 14
abstract: "The evolution of the web can be characterized as an emergence of frameworks paving the way from static websites to dynamic web applications. As the scope of web applications has grown, new technical challenges have emerged, leading to the need for new solutions. The latest of these developments is the rise of so-called disappearing web frameworks that question the axioms of earlier generations of web frameworks, providing benefits of the early web and simple static sites."
relatedPapers: ["disappearing-frameworks-2023", "resumability", "edge-powered-islands"]
---

## Which parts of a page need JavaScript?

In Astro, developers can mark interactive parts of a page as islands. Each island can load independently, so the browser can skip work the user never needs. The authors note in Section 3.1 that making features work together across island boundaries can be difficult.

## What can a compiler do?

Section 3.2 describes how the Marko and Qwik compilers identify pieces of code that can load later. Qwik can split out an individual event handler. The paper leaves open how well these techniques scale as applications grow. The [follow-up survey](/research/disappearing-frameworks-2023/) compares the tools available in 2023.
