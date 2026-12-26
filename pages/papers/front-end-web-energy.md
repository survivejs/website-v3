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
description: "Across the sites tested, loading a homepage from cache used about 30% less energy on the test processor than a fresh load."
order: 4
hasEnergyFigure: true
homeIntro: "We tested 100 websites. Loading a homepage from cache used about 30% less energy on the test processor than loading it for the first time."
relatedPapers: ["measuring-website-energy", "apple-silicon-web-energy"]
---

## What did the benchmarks measure?

The researchers measured the energy used on a visitor’s device when opening 100 homepages for news outlets, retailers, public bodies, and sports organizations. They compared fresh and cached visits and examined what happened when a visitor declined cookies and stayed at the top of the page.

## How much can page size tell us?

Declining cookies and avoiding scrolling together reduced energy use by about 10–40% in the tests. Both the amount of data transferred and the number of requests had only a moderate correlation with energy use, which gives developers a reason to measure on the device as well as counting bytes.
