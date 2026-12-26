---
title: "Hypermedia as a Substrate for the Agentic Web: From Documents to Affordances"
question: "How can a web app tell an agent what it can do next?"
year: 2026
authors: "Juho Vepsäläinen and Fernando Miguel Carvalho"
venue: "WEBIST"
publisher: "https://doi.org/10.5220/0015348100004983"
pdf: "https://www.researchgate.net/profile/Juho-Vepsaelaeinen/publication/417254635_Hypermedia_as_a_Substrate_for_the_Agentic_Web_From_Documents_to_Affordances/links/6ae9b2e4932f6e4d6a188452/Hypermedia-as-a-Substrate-for-the-Agentic-Web-From-Documents-to-Affordances.pdf"
topic: "Architecture & APIs"
secondaryTopic: "AI"
website: "https://www.researchgate.net/publication/417254635_Hypermedia_as_a_Substrate_for_the_Agentic_Web_From_Documents_to_Affordances"
websiteLabel: "Read about hypermedia and the agentic web"
abstract: "Websites and applications are increasingly used by software agents operating in behalf of their human users. The problem is that often it can be challenging for agents to understand available actions and meaning exposed by contemporary web applications. We argue that web applications intended for agentic usage should expose their valid, state-dependent actions through hypermedia controls. The aim is to allow agents to discover and execute transitions based on represented application state that is served both for human and machine users through a single interface. We connect this position to the Semantic Web, REST/HATEOAS, Hypermedia-Driven Applications, and contemporary agent interfaces to show the value of this viewpoint. The resulting synthesis establishes a research direction for evaluating agent interaction while considering maintenance related tradeoffs in hypermedia-oriented web applications."
description: "In the paper’s example, an HTML form tells an agent it can cancel a paid order. After cancellation, the server returns the order without that form."
order: 2
relatedPapers: ["revisiting-hypermedia", "html-first-web-development"]
---

## How would an agent choose its next action?

The authors propose that each response show the actions available to the user at that moment. Figure 2 shows how an agent could read the order’s status and identify the cancellation form through RDFa annotations in the HTML. A hidden field carries the order’s revision number so the server can detect whether the order has changed since the agent saw it.

## What would be worth testing?

The paper draws on the Semantic Web, the design of REST interfaces, and current approaches to building for agents. It poses two practical questions. How reliably can agents use the controls to complete a task? How much work does it take to keep those controls useful as the application changes?
