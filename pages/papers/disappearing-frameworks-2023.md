---
title: "The State of Disappearing Frameworks in 2023"
question: "How did disappearing frameworks reduce the JavaScript sent to browsers in 2023?"
year: 2023
authors: "Juho Vepsäläinen, Arto Hellas and Petri Vuorimaa"
venue: "WEBIST"
publisher: "https://doi.org/10.5220/0012174000003584"
pdf: "https://www.scitepress.org/Papers/2023/121740/121740.pdf"
topic: "Frameworks & tooling"
secondaryTopic: "Rendering"
website: "https://www.researchgate.net/publication/373822413_The_State_of_Disappearing_Frameworks_in_2023"
websiteLabel: "Read about disappearing frameworks"
description: "In mid-2023, disappearing frameworks commonly relied on compilers, but they gave developers different degrees of freedom in choosing a UI library."
order: 15
abstract: "Disappearing frameworks represent a new type of thinking for web development. In the current mainstream JavaScript frameworks, the focus has been on developer experience at the cost of user experience. Disappearing frameworks shift the focus by aiming to deliver as little, even zero, JavaScript to the client. In this paper, we look at the options available in the ecosystem in mid-2023 and characterize them in terms of functionality and features to provide a state-of-the-art view of the trend. We found that the frameworks rely heavily on compilers, often support progressive enhancement, and most of the time support static output. While solutions like Astro are UI library agnostic, others, such as Marko, are more opinionated."
relatedPapers: ["rise-of-disappearing-frameworks", "resumability"]
---

## Comparing the available frameworks

The survey examines frameworks that aimed to send little or no JavaScript to the browser. It compares their features, including whether they could produce static pages and whether a page could work before JavaScript added more advanced behavior.

## What the tools had in common

Compilers played a large role across the tools surveyed. Most could produce static output, and many supported progressive enhancement. Their approach to UI code varied. For example, Astro let developers choose a UI library, while Marko made more of those choices as part of the framework.
