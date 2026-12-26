---
title: "The Potential of Serverless Edge-powered Islands for Web Development"
question: "When do edge-powered islands reduce data transfer?"
year: 2025
authors: "Juho Vepsäläinen, Petri Vuorimaa and Arto Hellas"
venue: "Journal of Web Engineering"
publisher: "https://doi.org/10.13052/jwe1540-9589.2411"
pdf: "https://journals.riverpublishers.com/index.php/JWE/article/download/26299/21497/106545"
topic: "Cloud & edge"
secondaryTopic: "Rendering"
website: "https://www.researchgate.net/publication/389710018_The_Potential_of_Serverless_Edge-powered_Islands_for_Web_Development"
websiteLabel: "Read about edge-powered islands"
description: "In simulated mobile tests, updating just the search results saved data on a storefront. Loading a social network page in parts increased the total download."
order: 10
abstract: "Web developers face two significant challenges when developing their applications and websites: latency and payload size. Given that web services rely on servers, the related communication incurs a cost in terms of latency. In contrast, the payload passed to the client incurs a communication cost, not to mention the computational cost to the client. The concept of serverless edge computing, built on top of content delivery networks (CDNs), is an approach that has begun to gain the attention of web developers for its promise of lower latencies due to its efficiencies in communication thanks to globally distributed networks and replication. Islands architecture is a technical approach that addresses payload size by giving developers easy ways to defer and potentially even avoid the cost of loading content. Combined, these two approaches form edge-powered islands and, in this article, we examine how the combination can help to address these two notable costs web developers have to consider in their daily work. Our findings indicate that edge-powered islands can provide a way to introduce interactivity to otherwise static websites while wrapping dynamic portions of a page within islands to gain the benefits of static approaches in more dynamic contexts, such as storefronts. In addition, islands can provide loading benefits even for more application-like websites, such as social networks, and give web developers an additional control layer in their development work."
relatedPapers: ["edge-computing-static-sites", "rise-of-disappearing-frameworks", "web-performance-optimization"]
---

## What changed when a shopper searched?

The researchers built two versions of a product search page on Cloudflare Workers. One returned a full page for every search. The other treated the results as an island, a section the browser could refresh independently. Across ten runs with Lighthouse’s mobile profile, the search transferred an average of 3,384 bytes with full page loads and about 1,972 bytes with the island (Table 7).

## How much did the rest of the page matter?

The researchers added 1.4 kB of HTML to both versions. Section 7.1 explains that with only the markup needed for search, the extra code to run the island would have made that version larger.

In the social network prototype, the browser displayed the first content sooner with islands, but the page layout shifted as more content arrived. The browser downloaded roughly twice as much data in total (Table 8). The researchers tested these simplified examples from a single location.
