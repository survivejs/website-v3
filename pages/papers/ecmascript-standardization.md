---
title: "ECMAScript - The journey of a programming language from an idea to a standard"
question: "How did standardization shape JavaScript?"
year: 2023
authors: "Juho Vepsäläinen"
venue: "EURAS & SIIT"
pdf: "https://arxiv.org/pdf/2305.01373"
topic: "Languages & standards"
website: "https://www.researchgate.net/publication/370469740_ECMAScript_-_The_journey_of_a_programming_language_from_an_idea_to_a_standard"
websiteLabel: "Read about ECMAScript"
description: "The ECMAScript standard gave rival browser makers a way to agree on how JavaScript should work. Existing websites still put limits on which changes they could make."
order: 13
abstract: "A significant portion of the web is powered by ECMAScript. As a web technology, it is ubiquitous and available on most platforms natively or through a web browser. ECMAScript is the dominant language of the web, but at the same time, it was not designed as such. The story of ECMAScript is a story of the impact of standardization on the popularity of technology. Simultaneously, the story shows how external pressures can shape a programming language and how politics can mar the evolution of a standard. In this article, we will go through the movements that led to the dominant position of ECMAScript, evaluate the factors leading to it, and consider its evolution using the Futures Triangle framework and the theory of standards wars."
relatedPapers: ["html-first-web-development"]
---

## How did browser makers settle disagreements?

Netscape’s JavaScript and Microsoft’s JScript predated a shared specification. The standards committee, TC39, wrote tests for ambiguous cases and ran them against existing implementations. When the results differed, the committee had to agree on which behavior the standard would require (Section 4.3).

## Why did a method name matter?

Section 8.3 recounts what happened when a Firefox nightly build added a proposed array method called `flatten`. The MooTools library already used that name, and the change broke an existing site. The method entered the standard as `flat`.

The paper uses the Futures Triangle and the theory of standards wars to interpret this history. Table 2 traces the shift from the abandoned ECMAScript 4 redesign to smaller proposals and annual releases.
