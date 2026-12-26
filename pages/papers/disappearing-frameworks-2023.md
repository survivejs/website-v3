---
title: "The State of Disappearing Frameworks in 2023"
question: "How did disappearing frameworks differ in 2023?"
year: 2023
authors: "Juho Vepsäläinen, Arto Hellas and Petri Vuorimaa"
venue: "WEBIST"
publisher: "https://doi.org/10.5220/0012174000003584"
pdf: "https://www.scitepress.org/Papers/2023/121740/121740.pdf"
topic: "Frameworks & tooling"
secondaryTopic: "Rendering"
website: "https://www.researchgate.net/publication/373822413_The_State_of_Disappearing_Frameworks_in_2023"
websiteLabel: "Read about disappearing frameworks"
description: "The five frameworks in the review aimed to send as little JavaScript as possible to the browser. They differed in how they loaded interactive features and which UI libraries developers could use."
order: 15
abstract: "Disappearing frameworks represent a new type of thinking for web development. In the current mainstream JavaScript frameworks, the focus has been on developer experience at the cost of user experience. Disappearing frameworks shift the focus by aiming to deliver as little, even zero, JavaScript to the client. In this paper, we look at the options available in the ecosystem in mid-2023 and characterize them in terms of functionality and features to provide a state-of-the-art view of the trend. We found that the frameworks rely heavily on compilers, often support progressive enhancement, and most of the time support static output. While solutions like Astro are UI library agnostic, others, such as Marko, are more opinionated."
relatedPapers: ["rise-of-disappearing-frameworks", "resumability"]
---

## When did the browser load JavaScript?

Section 3 describes how Astro and Fresh let developers add interactivity to individual parts of a page, called islands. Qwik used a compiler to split code into pieces the browser could load on demand.

## Which choices did developers have?

Table 2 shows that Astro and Qwik supported static output, as did Svelte through SvelteKit. Astro could use React and other UI libraries, Fresh relied on Preact, and Marko used its own template language. The authors left performance comparisons between the frameworks for future work.
