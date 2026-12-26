---
title: "The Case for HTML First Web Development"
question: "What changes when a web application starts with HTML?"
year: 2026
authors: "Juho Vepsäläinen"
venue: "Journal of Web Engineering"
publisher: "https://doi.org/10.13052/jwe1540-9589.2553"
pdf: "https://journals.riverpublishers.com/index.php/JWE/article/download/31381/24000"
topic: "Architecture & APIs"
website: "https://www.researchgate.net/publication/408524506_Case_for_HTML_First_Web_Development"
websiteLabel: "Read about HTML First"
abstract: "Since its introduction in the early 90s, the web has become the largest application platform available globally. HyperText Markup Language (HTML) has been an essential part of the web since the beginning, as it allows defining webpages in a tree-like manner, including semantics and content. Although the web was never meant to be an application platform, it evolved as such, especially since the early 2000s, as web application frameworks became available. While the emergence of frameworks made it easier than ever to develop complex applications, it also put HTML on the back burner. As web standards caught up, especially with milestones such as HTML5, the gap between the web platform and frameworks was reduced. HTML First development emphasizes this shift and puts focus on literally using HTML first when possible, while encouraging minimalism familiar from the early days of the web. It seems HTML-oriented web development can provide clear benefits to developers, especially when it is combined with complementary approaches, such as embracing hypermedia and moving a large part of application logic to the server side. In the context of the htmx project, it was observed that moving towards HTML can reduce the size of a codebase greatly while leading to maintenance and development benefits due to the increased conceptual simplicity. Holotype-based comparisons for content-oriented websites show performance benefits, and the same observation was confirmed by a small case study where the Yle website was converted to follow HTML First principles. In short, the HTML First approach seems to have clear advantages for web developers, while there are open questions related to the magnitude of the benefits and the alignment with the recent trend of AI-driven web development."
description: "Examples from htmx and a small rebuild of a Yle website suggest that starting with HTML can simplify code and improve page performance."
order: 5
relatedPapers: ["revisiting-hypermedia", "reactive-hypermedia-kotlin", "ecmascript-standardization"]
---

## What does it mean to start with HTML?

The paper asks what developers can build with the elements, semantics, and interactions that browsers already understand. An application can use links and forms to communicate with a server, and the server can take responsibility for much of the application logic.

## Where did the benefits appear?

The htmx example connects a smaller codebase with simpler development and maintenance. Comparisons of content-oriented sites and a small conversion of a Yle website also showed performance gains. The size of those gains in other applications, and how the approach fits with AI-assisted development, remain open questions.
