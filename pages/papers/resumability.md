---
title: "Resumability — A New Primitive for Developing Web Applications"
question: "Can a browser make a page interactive without repeating the server’s work?"
year: 2024
authors: "Juho Vepsäläinen, Miško Hevery and Petri Vuorimaa"
venue: "IEEE Access"
publisher: "https://doi.org/10.1109/ACCESS.2024.3352891"
pdf: "https://acris.aalto.fi/ws/portalfiles/portal/136667936/Resumability_-_a_New_Primitive_for_Developing_Web_Applications.pdf"
topic: "Rendering"
secondaryTopic: "Performance"
website: "https://www.researchgate.net/publication/377351753_Resumability_-_a_New_Primitive_for_Developing_Web_Applications"
websiteLabel: "Read about resumability"
description: "A resumable application records its state, component boundaries and event listeners in HTML. The browser can read that information without running the components again."
abstractLabel: "ResearchGate abstract"
order: 12
abstract: "Hydration is a common technique employed by current JavaScript-based frontend frameworks, such as React. In hydration, the application code is re-executed on the client to recover component boundaries, application state, and event listeners. In this article, we look into a new primitive called resumability that avoids the work as the necessary information is serialized into HTML. The idea has been adopted by Asta (2023), Google Wiz, Marko (planned for version 6 [1]), Sidewind (since 2022), and Qwik (2021) as a main building block. Resumability gives these solutions unique advantages by avoiding the cost of hydration. Furthermore, resumability can allow developers to leverage code-splitting out of the box, depending on the implementation. The shift has implications for both developer and user experience. This article aims to understand why resumability matters and why it is a good option for replacing earlier hydration-based approaches. We also consider challenges related to adopting resumability on a framework level and briefly highlight the first resumable solutions for developing web applications."
relatedPapers: ["rise-of-disappearing-frameworks", "measuring-website-energy", "web-performance-optimization"]
---

## How does the browser recover the page’s state?

With hydration, a framework such as React runs component code in the browser to make a server-rendered page interactive. Section III-A shows how Sidewind skips that step for a to-do list. Its JavaScript runtime reads the tasks and their tags from the HTML already on the page.

## When does the browser need the code?

In Figure 2, the browser loads a runtime first and fetches the code for a carousel when someone tries to use it. The framework determines how finely it can split the code. Qwik can separate an individual click handler, while Sidewind leaves that choice to the developer.
