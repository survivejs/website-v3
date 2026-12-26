---
title: "Challenges related to approximating the energy consumption of a website"
question: "How well do online tools estimate a website’s energy use?"
year: 2025
authors: "Janne Kalliola and Juho Vepsäläinen"
venue: "IEEE Access"
publisher: "https://doi.org/10.1109/ACCESS.2025.3596459"
pdf: "https://www.researchgate.net/profile/Juho-Vepsaelaeinen/publication/394368055_Challenges_related_to_approximating_the_energy_consumption_of_a_website/links/689466a5c345306d43cbd001/Challenges-Related-to-Approximating-the-Energy-Consumption-of-a-Website.pdf"
topic: "Energy consumption"
website: "https://www.researchgate.net/publication/394368055_Challenges_related_to_approximating_the_energy_consumption_of_a_website"
websiteLabel: "Read about website energy consumption"
description: "On both test laptops, the Qwik version of Builder.io used less CPU energy than the Next.js version. Website Carbon estimated lower emissions for Next.js."
order: 9
abstract: "Based on a rough estimate, the ICT industry consumes 7 to 10% of the world’s energy, and around 70% of this is related to usage while the rest can be considered embodied due to manufacturing, logistics, and related activities. Simultaneously, the web has become an important channel for consuming ICT services as it is the largest available application platform globally. Especially energy consumption of mobile web applications has been studied in detail, but there is a clear research gap for web applications because suitable measurement tooling has not been available earlier.The purpose of this article is to review the current state of the art and understand how to approximate the energy consumption of web applications effectively by measuring an existing website that has been implemented with two different web frameworks—Qwik and Next.js. Our main findings indicate that although services that approximate energy consumption of web applications exist, they tend to overestimate consumption when compared to our measurements and they may even show contradictory results between different web frameworks. Further, we found that Firefox Profiler can be used to measure energy consumption with high precision. We also found that Website Carbon service fails to acknowledge techniques, such as lazy rendering, and there were open questions related to hosting detection (green or not) while the service was not transparent in calculating the results—not disclosing intermediary results or exposing the scope of the calculation. Our key recommendation is to use CPU-based measurement methods in estimating web energy consumption."
relatedPapers: ["front-end-web-energy", "resumability", "apple-silicon-web-energy"]
---

## One site, two frameworks

The researchers used Firefox Profiler to measure how much energy the processor used as they loaded and scrolled through Builder.io. Table 5 compares the two versions on a Mac and a Windows laptop. Figure 2 shows Website Carbon’s estimates of carbon emissions per page load for the same two pages.

## What an estimate can miss

Website Carbon missed the effect of lazy rendering, which defers some of the browser’s work. It also left the researchers unable to check how it classified the hosting or arrived at its final figure. The paper recommends using processor measurements when comparing the energy cost of running a site.
