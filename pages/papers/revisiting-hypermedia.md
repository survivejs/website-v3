---
title: "Revisiting Hypermedia, The Forgotten Web Application Development Paradigm"
question: "What can links and forms do for a web application?"
year: 2026
authors: "Juho Vepsäläinen"
pdf: "https://www.researchgate.net/profile/Juho-Vepsaelaeinen/publication/400667895_Revisiting_Hypermedia_The_Forgotten_Web_Application_Development_Paradigm/links/698c2faaca66ef6ab99201c7/Revisiting-Hypermedia-The-Forgotten-Web-Application-Development-Paradigm.pdf"
topic: "Architecture & APIs"
status: "Preprint"
website: "https://www.researchgate.net/publication/400667895_Revisiting_Hypermedia_The_Forgotten_Web_Application_Development_Paradigm"
websiteLabel: "Read about hypermedia"
abstract: "World Wide Web, or just the web, is the largest application platform of our time, although it was never designed as such, but has evolved as one. This evolution resulted in development practices allowing the creation of complex web applications with little effort. Unfortunately, this evolutionary nature of the web led to a state where the size of web applications keeps growing steadily. For this reason, new approaches are needed, and in this article, I will revisit an old paradigm-hypermedia. Hypermedia was introduced to web developers by Fielding in his doctoral thesis in the early 2000s as the form of a hypermedia constraint (HATEOAS) for REST APIs, but unfortunately, this specific part of his work went overlooked until recently. Lately, hypermedia-oriented frameworks have begun to challenge the status quo by reintroducing hypermedia to the web through different strategies. Based on my findings, it seems plausible that the time is right for broader adoption of hypermedia for the web, as its ideas are timely since they address recent challenges related to the rising complexity of web applications and their agentic usage while allowing personalized user interfaces. It also seems there may be tangible benefits in terms of maintainability, conceptual simplicity, performance, and security over mainstream approaches. This article provides an initial indication of the usefulness of this old yet new paradigm for web development and highlights hypermedia-driven web development as an option to mainstream approaches."
description: "Links and forms can let a web application show people or software which actions are available at each step."
order: 6
relatedPapers: ["hypermedia-for-web-agents", "reactive-hypermedia-kotlin", "html-first-web-development"]
---

## How does a response guide the next step?

When a server returns a page, it can include the actions available to the person or program reading it. This idea is part of Roy Fielding’s account of REST. The paper traces how newer web frameworks put it into practice as developers contend with increasingly complex applications.

## Why revisit the idea now?

A server could offer controls suited to each user and make the available actions discoverable to software agents. The review identifies possible gains in maintenance, performance, and security. Those possibilities give developers specific questions to test when comparing implementations.
