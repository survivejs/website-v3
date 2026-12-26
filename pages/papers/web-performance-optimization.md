---
title: "Overview of Web Application Performance Optimization Techniques"
question: "How can developers improve the way a web application delivers content?"
year: 2025
authors: "Juho Vepsäläinen, Arto Hellas and Petri Vuorimaa"
venue: "WEBIST Revised Selected Papers (LNBIP)"
publisher: "https://doi.org/10.1007/978-3-031-89621-7_3"
pdf: "https://arxiv.org/pdf/2412.07892"
topic: "Performance"
website: "https://www.researchgate.net/publication/386876899_Overview_of_Web_Application_Performance_Optimization_Techniques"
websiteLabel: "Read about web performance"
description: "Some optimizations reduce the bytes a browser receives. Others change when the browser needs them or where the work happens."
order: 11
abstract: "During its thirty years of existence, the World Wide Web has helped to transform the world and create digital economies. Although it started as a global information exchange, it has become the most significant available application platform on top of its initial target. One of the side effects of this evolution was perhaps suboptimal ways to deliver content over the web, leading to wasted resources and business through lost conversions. Technically speaking, there are many ways to improve the performance of web applications. In this article, we examine the currently available options and the latest trends related to improving web application performance."
relatedPapers: ["edge-powered-islands", "resumability"]
---

## What can a site send less of?

The review follows a page from build to browser. A build tool can remove unused JavaScript before it reaches the server. The server can then compress the remaining files with gzip or Brotli. Both steps shrink a download, but only the first removes code the browser would otherwise have to process.

## What can wait until later?

Partial loading lets a browser get what it needs for the first screen and request other parts later. The authors compare how web frameworks support this and other techniques. Their comparison gives developers a way to distinguish work the framework does during a production build from choices they still control, such as when a part of the page should load.
