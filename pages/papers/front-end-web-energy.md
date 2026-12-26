---
title: "Evaluating Front-end Web Energy Consumption: Quantifying the Role of Caching, Cookies, Scrolling Behavior, and Data Volume"
question: "How much energy does a page load use?"
year: 2026
authors: "Janne Kalliola and Juho Vepsäläinen"
venue: "ACM Transactions on the Web"
publisher: "https://doi.org/10.1145/3836737"
pdf: "https://www.researchgate.net/profile/Juho-Vepsaelaeinen/publication/410945060_Evaluating_Front-end_Web_Energy_Consumption_Quantifying_the_Role_of_Caching_Cookies_Scrolling_Behavior_and_Data_Volume/links/6a704df6b0f5ac1f8eca7ae8/Evaluating-Front-end-Web-Energy-Consumption-Quantifying-the-Role-of-Caching-Cookies-Scrolling-Behavior-and-Data-Volume.pdf"
topic: "Energy consumption"
secondaryTopic: "Performance"
website: "https://www.researchgate.net/publication/410945060_Evaluating_Front-end_Web_Energy_Consumption_Quantifying_the_Role_of_Caching_Cookies_Scrolling_Behavior_and_Data_Volume"
websiteLabel: "Read about energy consumption of the front-end"
abstract: "Approximately half of the energy consumption related to the client-server model, such as the web, has been estimated to occur on the client side. The remaining half of the consumption happens at the network and back-end level, and these two portions have been studied in detail earlier. In this article, we survey the less understood portion, the front-end, and establish a baseline for several countries, including the United States, Finland, Sweden, the United Kingdom, and Germany, while evaluating the energy consumption of a hundred websites across four industries (mass media, retail, government and public organisations, and sports). Through this examination, we found that the baseline front-end energy consumption for a freshly loaded website front page is approximately 5 mWh for a modern Apple M-series CPU. In our benchmarks, the cached version consumed approximately 3.5 mWh, a reduction of 30% compared to the uncached version. Declining cookies and staying above the fold instead of scrolling down seem to have a positive impact between 10% and 40% when both actions are performed within the same test. These reductions are cumulative, and it can be concluded that front-end energy consumption has only a moderate correlation with data volumes or the number of requests. These results gave us an early idea of the magnitude of front-end energy consumption, and this contribution helps to guide subsequent efforts in improving development practices that integrate these kinds of measurements into the process while also indicating possible regulation in the space."
description: "In Firefox on an Apple M3 Pro, average CPU energy per homepage load ranged from 1.85 to 5.03 mWh depending on caching, cookie choices and scrolling."
order: 4
hasEnergyFigure: true
homeIntro: "We tested 100 homepages. With cookies accepted, caching cut average CPU energy use by about 30% when we scrolled to the bottom and 18% when we stayed at the top."
relatedPapers: ["measuring-website-energy", "apple-silicon-web-energy"]
---

## What did the tests measure?

The researchers measured how much CPU energy Firefox used to load 100 homepages from media, retail, government and sports sites in five countries. The figures cover browser activity on one MacBook Pro. They exclude the energy used by the network and servers.

Tables 1 and 2 compare eight combinations of caching, cookie consent and scrolling. With cookies accepted and pages scrolled to the bottom, the average fell from 5.03 mWh for a fresh load to 3.48 mWh for a cached load. With optional cookies declined and no scrolling, the corresponding averages were 2.83 and 1.85 mWh.

Table 5 shows how much the cache saved under each condition. With cookies accepted, caching reduced average CPU energy use by 30.8% when scrolling to the bottom and by 18.2% without scrolling.

## How much can page size tell us?

Across all sites, energy use correlated more closely with the number of requests (0.64) than with the amount of data transferred (0.38). The authors caution that neither measure reliably predicts CPU energy use on its own (Table 9 and Section 6.2).
