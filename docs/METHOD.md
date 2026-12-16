# Method, Sources and Disclaimer

This is the same text as the **Method and sources** panel in the tool.

### Source

Every number comes from [OpenAlex](https://openalex.org), a free and open index of about 250 million scholarly works run by the non-profit OurResearch, released under [CC0](https://creativecommons.org/publicdomain/zero/1.0/). Retrieved from the OpenAlex API (api.openalex.org) on 16 December 2026.

Cite OpenAlex as: Priem, J., Piwowar, H., & Orr, R. (2022). OpenAlex: A fully-open index of scholarly works, authors, venues, institutions, and concepts. arXiv:2205.01833.

### What the data covers, and what it does not

- **Scope:** the social sciences and humanities as OpenAlex defines them: 1,523 topics and 58 subjects. The Universe view shows the rest of research at domain, field and subject level only.
- **Years:** paper counts run from 2000 to 2025. Journals, publishers, scholars, institutions, funders and lenses cover 2015 to 2025. The latest year can still be filling in.
- **Journals, scholars and institutions:** the 10 with the most papers in each topic and subject. These are short lists, not complete ones, so many active people and venues are not shown.
- **Publishers:** the publishers of the journals that carry the most papers in each topic (journal papers only, so book publishers are not counted). **Funders:** those named most often in each topic's papers, as recorded by OpenAlex.
- **Lenses:** author country, international collaboration, Global South, industry and government authors, single-author papers, authors per paper, papers not in English, books and chapters, top 10% and top 1% cited, diamond open access, UN goals, publishers and funders, all for 2015 to 2025.
- **Keywords:** the 420 most used are on the map, from 2,000 collected.
- **Known gaps:** OpenAlex records fewer papers in languages other than English, in books and in many Global South journals. Author profiles can merge or split people by mistake, and topics are assigned by a machine.
- **Not official rankings:** the atlas quartile is calculated here and is not the Scimago or Clarivate quartile. Lists show activity, not quality.
- **Freshness:** retrieved from OpenAlex on the date shown at the foot of the page and refreshed by hand, so it can lag the live index.

### How the categories are made (by OpenAlex)

- **Topics** were built by OpenAlex with CWTS at Leiden University by clustering papers on their citations; a language model named and described each cluster ([OpenAlex topic documentation](https://help.openalex.org/data/topics/)).
- **Subjects, fields and domains** follow Scopus's ASJC subject categories: 4 domains, 26 fields, 252 subjects and 4,516 topics.
- **Each paper's topics** are assigned by an OpenAlex classifier reading its title, abstract and journal; the most likely becomes its main topic. A new classifier replaced the old one in October 2026, so counts can shift slightly when OpenAlex updates.
- **Keywords** are also assigned to papers automatically by OpenAlex.

### How this atlas measures

- **Topics view:** the 1,523 topics with recorded papers in OpenAlex's Social Sciences domain (of 1,573; the 50 with none are left out), which also holds the humanities, economics, psychology and business.
- **Size:** papers whose main topic is that node, in the year on the slider (or all years, if chosen).
- **Links:** two topics are linked when papers about one are often also tagged with the other (2015–2025); each node keeps its strongest partners.
- **Position:** fields form clusters, subjects sit inside them, and linked topics are pulled together. The layout is computed once from these links; distance is a guide, not a measurement.
- **Growth:** average papers a year in 2022–25 against 2015–18. **Citations:** mean citations per paper, for the same papers as the counts (main topic, 2000–2025). **Open access:** share of 2020–25 papers free to read anywhere.
- **One-off bulk additions:** some years jump because a single source was added to OpenAlex at once, such as 282,897 "Oxford University Press eBooks" records in Lexicography and Language Studies in 2023. A year counts as a bulk addition when it is more than twice the usual level of the years around it and one source (or its three largest) accounts for most of the jump. Paper counts still show that year; growth, open access and Surprise me facts leave it out, and the card says so.
- **Keywords:** the 2,000 most used in the social sciences and humanities since 2015 (top 200 of each subject, merged); the map shows the top 420.
- **Surprise me:** 321 facts computed from the same data, each with a link to check it.

### Deeper layers

- **Journals, publishers, scholars, institutions and funders** for each subject and topic are the ten largest by number of papers, 2015–2025, counted with OpenAlex's group-by on the papers whose main topic it is. Publishers are counted on journal papers only and are the direct publisher of the journal (an imprint such as Routledge is counted under its own name). Sources that OpenAlex types as journals but are conference abstracts, encyclopedia entries, news outlets, review digests, working-paper series or repositories are left out of journal lists.
- **Journal profiles** (h-index, 2-year citations per paper, works, open-access status, DOAJ listing, APC) and **scholar profiles** (h-index, works, citations, last known institution, ORCID) come from OpenAlex's source and author records. Author profiles whose names are organisations, profiles of historical writers, profiles with 2,000 or more works but under 0.3 citations per work and no ORCID (likely merged records), and profiles with an h-index under 2 and fewer than 10 citations are left out as likely mis-matches. Two profiles with the same name in one list are combined when they share an institution or one has no ORCID.
- **Atlas quartile (calculated):** a journal's position among the leading journals of a subject in this atlas, ranked by OpenAlex 2-year citations per paper, split into four equal groups; journals with the same figure share a quartile. Journals with no 2-year figure (no recent papers or citations, often renamed or ceased titles) are not ranked. It is not an official ranking. Official quartiles come from [Scimago (SJR)](https://www.scimagojr.com) and Clarivate's Journal Citation Reports, which use other data and methods; every journal card links to its Scimago page.
- **Research profile and lenses:** shares of papers with an author in a given country, at a Global South institution, at a company or government body, in two or more countries; single-author share and authors per paper; language; books and chapters; open-access route (diamond, gold, hybrid, bronze, green, closed); top 10% and top 1% most cited (OpenAlex normalised citation percentile); links to UN Sustainable Development Goals (OpenAlex classifier); study designs; and papers disclosing AI use. Affiliation-based shares use only papers with a known affiliation.
- **Scholars** appear where they are among the ten most active authors of a topic or subject (papers, 2015 to 2025). ScholarSky shows no league table of people: lists carry no rank numbers, and cards describe where a scholar is active, not how they compare. Profiles can be claimed and corrected on OpenAlex, and anyone can ask to be left out (help@curios-stuff.org).
- **Funding** is recorded mainly when publishers deposit it with Crossref, so it is sparse in the social sciences and humanities; absence does not mean no funding.

### Check any number yourself

Every panel and fact has a "Check in OpenAlex" link that runs the same query. Counts change as OpenAlex adds and reclassifies papers, so small differences from the retrieval date are expected.

### Disclaimer

This atlas is for exploring and orienting, not for judging. It shows how much is published on what, as recorded by OpenAlex on the retrieval date. It says nothing about the quality, value or truth of any field, topic, scholar or institution. Errors or gaps in the source data carry through; some sharp rises and falls may reflect changes in what OpenAlex indexes rather than in research. Humanities research appears largely in books, which OpenAlex covers less fully than journal articles, and coverage leans towards English-language work. Topic names and descriptions are generated automatically. The latest year can still be filling in. A few topics and keywords jump in a single year because a whole archive or book series was added at once (for example about 100,000 Persepolis Fortification Archive records in 2021); those years are left out of trends. This atlas is independent and not affiliated with or endorsed by OpenAlex, OurResearch, CWTS or Elsevier (Scopus).
