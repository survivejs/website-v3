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
website: "https://research.aalto.fi/en/publications/resumability-a-new-primitive-for-developing-web-applications/"
websiteLabel: "Read the paper at Aalto"
description: "A resumable application records its state, component boundaries and event listeners in HTML. The browser can read that information without running the components again."
abstractLabel: "IEEE Access abstract"
order: 12
abstract: "World Wide Web was originally meant as a global information exchange but it has since then morphed into the largest available application platform. Especially during the past decade, mobile usage has been rising while the size of websites and applications has been steadily rising therefore making size an important target for optimization. In this article, we look into a new primitive called resumability. Resumability allows developers to avoid caveats of earlier approaches, such as hydration, by embedding some of the required data straight into HTML markup delivered to the client. Then the client resumes execution as an application becomes interactive. The technique allows frameworks to apply well-known techniques, such as code-splitting, automatically therefore reducing developer effort. By considering past developments and a couple of concrete examples, we propose resumability as a new primitive for web application development. Furthermore, we also discuss potential research directions for those wanting to understand the topic in greater detail."
relatedPapers: ["rise-of-disappearing-frameworks", "measuring-website-energy", "web-performance-optimization"]
---

## How does the browser recover the page’s state?

With hydration, a framework such as React runs component code in the browser to make a server-rendered page interactive. Section III-A shows how Sidewind skips that step for a to-do list. Its JavaScript runtime reads the tasks and their tags from the HTML already on the page.

## When does the browser need the code?

In Figure 2, the browser loads a runtime first and fetches the code for a carousel when someone tries to use it. The framework determines how finely it can split the code. Qwik can separate an individual click handler, while Sidewind leaves that choice to the developer.
