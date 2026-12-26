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
description: "The review examines how developers can reduce downloads, defer work and shorten the wait for a server response. Each change can affect a different measure of performance."
order: 11
abstract: "During its thirty years of existence, the World Wide Web has helped to transform the world and create digital economies. Although it started as a global information exchange, it has become the most significant available application platform on top of its initial target. One of the side effects of this evolution was perhaps suboptimal ways to deliver content over the web, leading to wasted resources and business through lost conversions. Technically speaking, there are many ways to improve the performance of web applications. In this article, we examine the currently available options and the latest trends related to improving web application performance."
relatedPapers: ["edge-powered-islands", "resumability"]
---

## What does a faster page mean?

Table 1 distinguishes the time it takes for the first byte to arrive from the time it takes for the browser to display the first content. A separate measure tracks how quickly the page responds to clicks, taps and keystrokes.

## What can the framework do?

The review describes how build tools remove unused JavaScript and how gzip or Brotli compress files for transfer. Developers can also defer loading interactive parts of a page until someone needs them.

Table 4 maps these techniques to framework features, including production minification in Next.js and partial loading in Astro and Qwik. The authors leave open how much each technique contributes to reducing page size.
