---
title: "Setting the Horizon for Front-End Performance: The Impact of Apple Silicon Generation on the Power Consumption of Web Clients"
question: "Do newer Apple chips use less energy for web browsing?"
year: 2026
authors: "Janne Kalliola, Vesa Hirvisalo and Juho Vepsäläinen"
venue: "WEBIST"
publisher: "https://doi.org/10.5220/0015323700004983"
pdf: "https://www.researchgate.net/profile/Janne-Kalliola/publication/417256079_Setting_the_Horizon_for_Front-End_Performance_The_Impact_of_Apple_Silicon_Generation_on_the_Power_Consumption_of_Web_Clients/links/6ae731a4932f6e4d6a183f9e/Setting-the-Horizon-for-Front-End-Performance-The-Impact-of-Apple-Silicon-Generation-on-the-Power-Consumption-of-Web-Clients.pdf"
topic: "Energy consumption"
secondaryTopic: "Performance"
website: "https://www.researchgate.net/publication/417256079_Setting_the_Horizon_for_Front-End_Performance_The_Impact_of_Apple_Silicon_Generation_on_the_Power_Consumption_of_Web_Clients"
websiteLabel: "Read about Apple Silicon and web energy consumption"
abstract: "It is well acknowledged that the ICT industry will consume more energy in the future due to increasing usage of related services. A significant share of this increasing energy demand is contributed by web technologies that are widely used as they already reach the majority of people on the globe. Although it is well understood how and where this energy is consumed, there are still open questions related to specific use cases, such as web browsing, and the impact of hardware. We investigated the theme in detail as we benchmarked Apple Silicon (M1, M3, M4) against a variety of tasks to find out if there are notable differences between the generations of this relatively new processor family. We found out that newer versions of the processor yield higher performance, although this does not seem to translate to clear gains in energy consumption for web browsing. Therefore, it can be stated that while the performance of these processors improved, energy efficiency under low loads, such as web browsing, has not improved at all, posing a problem since devices using these processors are used mainly with low loads in regular usage. There are still open questions related to different types of websites and processor architectures to see if these observations generalize."
description: "The M1 used less CPU energy on average than the M3 and M4 on fresh homepage loads. With cached pages, the ranking depended on scrolling and cookie choices."
order: 1
relatedPapers: ["front-end-web-energy", "measuring-website-energy"]
---

## What did the researchers compare?

Published benchmarks showed that newer Apple chips could do more work per watt under heavy loads (Table 1). To see whether that advantage carried over to browsing, the researchers tested the same 100 homepages in Firefox on three MacBook Pro laptops. They varied caching, scrolling and cookie consent.

## How did caching change the results?

With cookies accepted and pages scrolled to the bottom, the M1 used the least CPU energy on fresh loads. On cached loads it used the most. Table 2 reports the averages in milliwatt-hours.

| Homepage load | M1 | M3 | M4 |
| --- | ---: | ---: | ---: |
| Fresh | 4.71 | 5.03 | 4.89 |
| Cached | 3.96 | 3.48 | 3.49 |

The study covered homepage visits in one browser. It leaves open how the results carry over to longer sessions, other browsers and other processor families (Section 6.4).
