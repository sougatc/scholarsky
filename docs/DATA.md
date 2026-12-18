# What the Data Covers

ScholarSky shows a deliberate slice of [OpenAlex](https://openalex.org). This page lists what is in it, what is not, and the files that carry it. The same list is in the tool under **Data coverage**.

## Coverage

- **Scope:** the social sciences and humanities as OpenAlex defines them: 1,523 topics and 58 subjects. The Universe view shows the rest of research at domain, field and subject level only.
- **Years:** paper counts run from 2000 to 2025. Journals, publishers, scholars, institutions, funders and lenses cover 2015 to 2025. The latest year can still be filling in.
- **Journals, scholars and institutions:** the 10 with the most papers in each topic and subject. These are short lists, not complete ones, so many active people and venues are not shown.
- **Publishers:** the publishers of the journals that carry the most papers in each topic (journal papers only, so book publishers are not counted). **Funders:** those named most often in each topic's papers, as recorded by OpenAlex.
- **Lenses:** author country, international collaboration, Global South, industry and government authors, single-author papers, authors per paper, papers not in English, books and chapters, top 10% and top 1% cited, diamond open access, UN goals, publishers and funders, all for 2015 to 2025.
- **Keywords:** the 420 most used are on the map, from 2,000 collected.
- **One-off bulk additions:** 62 topics and 13 subjects have a year in which one source was added to OpenAlex at once (for example 282,897 "Oxford University Press eBooks" records in Lexicography and Language Studies in 2023). Paper counts keep those years; growth, open access and Surprise me facts leave them out. Each such node carries a `bulk` list in `data/map.json`.
- **Known gaps:** OpenAlex records fewer papers in languages other than English, in books and in many Global South journals. Author profiles can merge or split people by mistake, and topics are assigned by a machine.
- **Not official rankings:** the atlas quartile is calculated here and is not the Scimago or Clarivate quartile. Lists show activity, not quality.
- **Freshness:** retrieved from OpenAlex on the date shown at the foot of the page and refreshed by hand, so it can lag the live index.

## Totals (retrieved 16 December 2026)

| Layer | Count |
|---|---|
| Topics with recorded papers | 1,523 (of 1,573) |
| Subjects | 58 |
| Journals | 8,603 |
| Scholars | 14,067 |
| Institutions | 2,777 |
| Publishers | 1,752 (journal publishers) |
| Funders shown in lists | 1,410 |
| Countries in the author-country lens | 239 |
| Keywords on the map | 420 (of 2,000 collected) |
| Surprise me facts | 321 |

## Files

| File | Loaded | Contents |
|---|---|---|
| `data/map.json` | at start | Domains, fields, subjects, topics and keywords; yearly paper counts 2000 to 2025; links between topics; 3D positions for every view; growth, citations (2000 to 2025, main topic) and open-access figures; one-off bulk additions; topic descriptions; Surprise me facts |
| `data/deep.json` | on first card | For every topic and subject: the leading journals, publishers, scholars and institutions (2015 to 2025), with OpenAlex profiles (h-index, works, citations, ORCID, country, open-access status, DOAJ, APC) and the calculated atlas quartile |
| `data/cuts.json` | on first lens | For every topic and subject: lens shares (country, language, type, UN goals, citation percentiles, Global South, collaboration, sector, team size, open-access route, study design, AI disclosure) and the funders named most often |

All three files are released under CC0, like the OpenAlex data they come from.

## Other sources

Every number ScholarSky ranks, counts or charts comes from OpenAlex. A few other open sources add links, labelled notes and private checks, never rankings:

- **Scilit** ([scilit.com](https://www.scilit.com), run by the publisher MDPI). Journal and scholar cards can carry a "Check in Scilit" link, matched by ISSN or ORCID, so readers can compare with a second, independent index. Only Scilit page ids are stored, in `data/scilit-links.json`; no Scilit figures are shown, ranked or served by the API or MCP server. Before a data release, a private comparison of OpenAlex and Scilit figures helps catch mis-merged author profiles. A link is kept only when the identifier matches exactly and the name agrees. Pipeline: `pipeline/pull_scilit.py` and `pipeline/build_scilit.py` (needs a Scilit API token).
- **Norwegian Register for Scientific Journals, Series and Publishers** ([HK-dir](https://kanalregister.hkdir.no), CC BY 4.0). Journal cards show the register's level (0, 1, 2, or "under review") as a badge linking to the register's entry, matched by ISSN against both print and online ISSNs. The level is a Norwegian funding classification, shown as context, not as a ScholarSky score.
- **Retractions** (OpenAlex, CC0). Journal cards note how many of the journal's papers OpenAlex flags as retracted (its flag draws on the Retraction Watch database), with a link to the live OpenAlex query. Only journals with at least one such paper show the note.
- **Research Organization Registry** ([ROR](https://ror.org), CC0). Institution cards link to the ROR record (via the ROR id OpenAlex records), with its type, founding year and parent organisation.
- **OpenAIRE Graph** ([graph.openaire.eu](https://graph.openaire.eu), CC BY 4.0). Journal and institution cards link to the matching OpenAIRE record. Journals match by ISSN; institutions by ROR, kept only when the record lists that exact ROR and its name agrees, because a ROR search also returns loosely related records. Needs `OPENAIRE_CLIENT_ID` and `OPENAIRE_CLIENT_SECRET` for a registered OpenAIRE service.
- **OpenCitations** (CC0), OpenAIRE output counts and the full **Retraction Watch** CSV (CC0, from Crossref's GitLab, matched by journal title) are used only in a private cross-check (`work/extras-crosscheck.csv`, not committed) that flags journals where the counts differ widely from OpenAlex, for the human check before a release.
- **Topic cards** also link to searches on SocArXiv, Zenodo and Open Library. These are plain search links; nothing is fetched from those sites.

These additions live in `data/extras.json`, built by `pipeline/pull_extras.py` and `pipeline/build_extras.py`. That file is not part of the CC0 release (its Norwegian Register and OpenAIRE parts are CC BY 4.0), and the API and MCP server do not serve it. Without it, the cards simply show no extras.

## Reporting a problem

If a number looks wrong, use the "Check in OpenAlex" link next to it first: most differences come from OpenAlex updates after the retrieval date. For errors in a scholar profile, claim and correct it on OpenAlex. To be left out of ScholarSky, or to report anything else, write to help@curios-stuff.org.
