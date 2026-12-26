---
title: "The Potential of Serverless Edge-powered Islands for Web Development"
question: "Can a static page load its interactive parts closer to the reader?"
year: 2025
authors: "Juho Vepsäläinen, Petri Vuorimaa and Arto Hellas"
venue: "Journal of Web Engineering"
publisher: "https://doi.org/10.13052/jwe1540-9589.2411"
pdf: "https://journals.riverpublishers.com/index.php/JWE/article/download/26299/21497/106545"
topic: "Cloud & edge"
secondaryTopic: "Rendering"
website: "https://www.researchgate.net/publication/389710018_The_Potential_of_Serverless_Edge-powered_Islands_for_Web_Development"
websiteLabel: "Read about edge-powered islands"
description: "Edge-powered islands give developers control over where a page’s dynamic parts run and when the browser loads them."
order: 10
abstract: "Web developers face two significant challenges when developing their applications and websites: latency and payload size. Given that web services rely on servers, the related communication incurs a cost in terms of latency. In contrast, the payload passed to the client incurs a communication cost, not to mention the computational cost to the client. The concept of serverless edge computing, built on top of content delivery networks (CDNs), is an approach that has begun to gain the attention of web developers for its promise of lower latencies due to its efficiencies in communication thanks to globally distributed networks and replication. Islands architecture is a technical approach that addresses payload size by giving developers easy ways to defer and potentially even avoid the cost of loading content. Combined, these two approaches form edge-powered islands and, in this article, we examine how the combination can help to address these two notable costs web developers have to consider in their daily work. Our findings indicate that edge-powered islands can provide a way to introduce interactivity to otherwise static websites while wrapping dynamic portions of a page within islands to gain the benefits of static approaches in more dynamic contexts, such as storefronts. In addition, islands can provide loading benefits even for more application-like websites, such as social networks, and give web developers an additional control layer in their development work."
relatedPapers: ["edge-computing-static-sites", "rise-of-disappearing-frameworks", "web-performance-optimization"]
---

## Two costs in a storefront

A shopper can wait for a response from a distant server and then wait again while the browser downloads and runs code. The paper examines two ways to reduce that work. A distributed network can serve a request near the shopper. An island is a part of the page that can load separately, so the browser can defer it or skip it entirely.

## Which parts need to be dynamic?

A storefront can serve most of a page as static content and reserve islands for the parts that need to respond to the shopper. The authors also identify a use for islands in more interactive services such as social networks, where loading only the parts a visitor needs may still be worthwhile.
