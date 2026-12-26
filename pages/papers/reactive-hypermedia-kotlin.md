---
title: "BRHC: Backend-driven Reactive Hypermedia Controls with a Statically Typed Kotlin DSL"
question: "Can developers build an interactive web interface in Kotlin?"
year: 2026
authors: "Fernando Miguel Carvalho, Paulo Carvalho, Leonel Correia, Ricardo Gomes and Juho Vepsäläinen"
venue: "Software: Practice and Experience"
pdf: "https://www.researchgate.net/profile/Juho-Vepsaelaeinen/publication/411138520_BRHC_Backend-driven_Reactive_Hypermedia_Controls_with_a_Statically_Typed_Kotlin_DSL/links/6a70385eef3d29097999aae5/BRHC-Backend-driven-Reactive-Hypermedia-Controls-with-a-Statically-Typed-Kotlin-DSL.pdf"
topic: "Architecture & APIs"
secondaryTopic: "Languages & standards"
status: "Accepted for publication"
website: "https://www.researchgate.net/publication/411138520_BRHC_Backend-driven_Reactive_Hypermedia_Controls_with_a_Statically_Typed_Kotlin_DSL"
websiteLabel: "Read about reactive hypermedia controls and DSLs"
abstract: "AI-assisted coding tools (e.g., Copilot, Cursor, Claude) are increasingly ubiquitous and enable rapid generation of web applications. However, this raises concerns regarding complexity, longevity and the long-term maintainability of generated systems. A key source of complexity is the heterogeneity between backend and frontend programming models, where multiple languages and paradigms are combined within a single application, often leading to duplicated logic and fragmented state management. To address this issue, recent approaches (e.g., HTMX, Turbo Hotwire, Datastar, etc.) follow the Hypermedia-Driven Application (HDA) model, positioning HTML as the primary communication medium between client and server. Unlike SPA-centric architectures, HDA systems shift the application state and interaction logic to the server, where backend-driven reactive signals synchronize with the client user interface. However, these approaches still introduce complexity through custom attributes and do not fully eliminate JavaScript, particularly in computed expressions. In this work, we propose a statically typed approach using a Kotlin-based HTML DSL (Domain-Specific Language) for backend-driven reactive web applications. We extend the HtmlFlow Kotlin DSL with typed custom HTML attributes (i.e., Datastar data-* attributes) and signal-based bindings using statically typed builders. We demonstrate the approach through a catalog of reactive interaction patterns and a Petclinic Spring MVC case study. The results indicate that the proposed approach can nearly eliminate the need for JavaScript while improving type safety and preserving a homogeneous programming model across frontend and backend, bridged through a backend-driven reactive, signal-centric architecture."
description: "In Spring PetClinic, the authors wrote interactive controls in Kotlin. The browser still ran the Datastar JavaScript library to apply updates from the server."
order: 3
relatedPapers: ["revisiting-hypermedia", "html-first-web-development"]
---

## What can the Kotlin compiler check?

The authors extended HtmlFlow, a library for writing HTML in Kotlin, to support Datastar controls. Developers can refer to values and server functions directly in Kotlin. The compiler can then check those references before the application runs.

## How did the owner search change?

In the original PetClinic, users entered a last name and submitted a form to load a new page. In the revised version, typing triggers a search and the server sends back just the matching rows. Listings 26 and 27 show both versions.

In 250 automated runs per implementation, the owner search averaged 166 ms with HtmlFlow and Datastar, 595 ms with Thymeleaf and 695 ms with React (Table 5). The benchmark covered a single user in a controlled environment. The study did not measure maintenance costs or developer productivity.
