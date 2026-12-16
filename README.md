<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/media/hero-dark.jpg">
    <source media="(prefers-color-scheme: light)" srcset="docs/media/hero-light.jpg">
    <img alt="ScholarSky: a global atlas for the humanities and social sciences" src="docs/media/hero-dark.jpg" width="100%">
  </picture>
</p>

<h1 align="center">ScholarSky</h1>

<p align="center"><b>A global atlas for the humanities and social sciences.</b><br>
1,523 research topics as a 3D sky you can explore, with the journals, publishers, scholars, institutions and funders behind each one.</p>

<p align="center">
  <a href="https://curios-stuff.org/resources/scholarsky/"><b>Open ScholarSky</b></a> &nbsp;·&nbsp;
  <a href="docs/DATA.md">What the data covers</a> &nbsp;·&nbsp;
  <a href="docs/METHOD.md">Method</a> &nbsp;·&nbsp;
  <a href="CHANGELOG.md">Changelog</a>
</p>

<p align="center">
  <img alt="Status: beta" src="https://img.shields.io/badge/status-beta-c47a12">
  <img alt="Data: OpenAlex, CC0" src="https://img.shields.io/badge/data-OpenAlex%20%C2%B7%20CC0-2b2f3a">
  <img alt="Code: MIT" src="https://img.shields.io/badge/code-MIT-2b2f3a">
  <img alt="Graphics: CC BY-ND 4.0" src="https://img.shields.io/badge/graphics-CC%20BY--ND%204.0-2b2f3a">
  <img alt="Built with three.js" src="https://img.shields.io/badge/three.js-0.170-2b2f3a">
</p>

---

## Contents

- [Why ScholarSky](#why-scholarsky)
- [At a Glance](#at-a-glance)
- [Features](#features)
- [What the Data Covers](#what-the-data-covers)
- [How It Works](#how-it-works)
- [Repository Layout](#repository-layout)
- [Run It Locally](#run-it-locally)
- [Refresh the Data](#refresh-the-data)
- [Deployment](#deployment)
- [Principles](#principles)
- [Licence and Credits](#licence-and-credits)
- [Cite ScholarSky](#cite-scholarsky)
- [Contact](#contact)

## Why ScholarSky

Research in the humanities and social sciences is vast, multilingual and spread across thousands of journals. Most tools for seeing it are paywalled, built for the natural sciences, or reduce people to league tables.

ScholarSky is a free, open alternative. It draws every topic in the field as a point of light, places related topics close together, and lets anyone click through to the journals, publishers, scholars, institutions and funders behind it. Every number comes from [OpenAlex](https://openalex.org), an open index of about 250 million scholarly works, and every figure links back to its source so it can be checked.

It is built for students choosing a field, researchers mapping a literature, journalists following a story, librarians, funders and policy teams.

## At a Glance

| | |
|---|---|
| **Topics** | 1,523 topics and 58 subjects in the social sciences and humanities |
| **Years** | Paper counts from 2000 to 2025; deeper layers for 2015 to 2025 |
| **Deeper layers** | 8,603 journals · 14,067 scholars · 2,777 institutions · 1,752 journal publishers · 1,410 funders |
| **Lenses** | 15 ways to shade the map, from author country (239 countries) to open access and UN goals |
| **Discovery** | 321 verifiable "Surprise me" facts, search, nine starting points, list view |
| **Output** | Share links that restore the exact view; 4K, HD and square PNG downloads with credits |
| **Access** | Free, no sign-up, no tracking links; works on phones; colour-blind-safe and high-contrast themes |

## Features

<table>
<tr>
<td width="50%"><img src="docs/media/explore-dark.jpg" alt="Every research topic is a star"><br><b>Every topic is a star.</b> Topics sit close to the ones their papers share. Colour by field, subject, growth, citations, open access or size.</td>
<td width="50%"><img src="docs/media/discover-dark.jpg" alt="Topic details"><br><b>Click a star to read its story.</b> A plain-language summary, a 25-year trend and every number placed against all 1,523 topics.</td>
</tr>
<tr>
<td><img src="docs/media/time-dark.jpg" alt="Timeline and zoom"><br><b>Twenty-five years on one slider.</b> Press play to watch topics rise and fade. Zoom in readable steps from 25% to 800%.</td>
<td><img src="docs/media/lenses-dark.jpg" alt="Lenses"><br><b>Fifteen lenses.</b> Shade every topic by authors from a country, Global South institutions, solo authors, books, languages, UN goals and more.</td>
</tr>
<tr>
<td><img src="docs/media/journals-dark.jpg" alt="Journals"><br><b>Journals with numbers you can check.</b> h-index, citations and an openly calculated atlas quartile, each with a link to verify on Scimago.</td>
<td><img src="docs/media/funders-dark.jpg" alt="Funders"><br><b>See who pays for the research.</b> The funders named most often in each topic's papers, linked to their OpenAlex records.</td>
</tr>
<tr>
<td><img src="docs/media/scholars-dark.jpg" alt="Scholars are recognised, not ranked"><br><b>Scholars are recognised, not ranked.</b> No league tables of people. Every listed scholar gets a profile, a map of their work and an "Is this you?" note.</td>
<td><img src="docs/media/share-dark.jpg" alt="Share and export"><br><b>Share any view, export in 4K.</b> One link restores the view, angle, filters and selection. Images carry the source and licence.</td>
</tr>
</table>

### The Scholar Card

<p align="center"><img src="docs/media/card-dark.jpg" alt="A ScholarSky scholar card" width="46%">&nbsp;&nbsp;<img src="docs/media/card-light.jpg" alt="A ScholarSky scholar card, light theme" width="46%"></p>

One click turns any listed scholar into a square image: name, institution and country, works, citations and h-index, the topics where they are among the most active voices, and their topics circled on the map. Source, date and licence are printed on every card.

## What the Data Covers

ScholarSky shows a deliberate slice of OpenAlex, not the whole index. The same list appears in the tool under **Data coverage**.

- **Scope:** the social sciences and humanities as OpenAlex defines them: 1,523 topics with recorded papers (of 1,573) and 58 subjects. The Universe view shows the rest of research at domain, field and subject level only.
- **Years:** paper counts run from 2000 to 2025. Journals, publishers, scholars, institutions, funders and lenses cover 2015 to 2025. The latest year can still be filling in.
- **Journals, scholars and institutions:** the 10 with the most papers in each topic and subject. These are short lists, not complete ones.
- **Publishers:** the owners of the listed journals. **Funders:** those named most often in each topic's papers.
- **Lenses:** author country, international collaboration, Global South, industry and government authors, single-author papers, authors per paper, papers not in English, books and chapters, top 10% and top 1% cited, diamond open access, UN goals, publishers and funders.
- **Keywords:** the 420 most used are on the map, from 2,000 collected.
- **Known gaps:** OpenAlex records fewer papers in languages other than English, in books and in many Global South journals. Author profiles can merge or split people by mistake, and topics are assigned by a machine.
- **Not official rankings:** the atlas quartile is calculated here and is not the Scimago or Clarivate quartile. Lists show activity, not quality.

Full detail: [docs/DATA.md](docs/DATA.md).

## How It Works

```mermaid
flowchart TB
  A[OpenAlex API] --> B[pipeline/pull*.py<br>cached requests]
  B --> C[work/<br>raw responses]
  C --> D[pipeline/build*.py<br>pack and check]
  D --> E[data/<br>map · deep · cuts]
  E --> F[src/<br>atlas.js · css · markup]
  F --> G[curios-stuff.org<br>Astro on Cloudflare]
```

1. **Pull.** Three scripts query the OpenAlex API with `group_by` counts, never paper-by-paper downloads. Every response is cached, so reruns cost nothing.
2. **Build.** The build scripts pack the responses into three files, compute the 3D layout once (fixed seeds, no live simulation) and generate the Surprise me facts. Each prints checks to review before publishing.
3. **Render.** A single ES module draws the sky with three.js using precomputed positions. `map.json` loads first (about 2 MB); `deep.json` and `cuts.json` load only when a card or lens needs them.
4. **Publish.** The same `src/` files are copied into the curios-stuff.org Astro site, which serves them as static assets from a Cloudflare Worker.

| File | Size | Loaded | Holds |
|---|---|---|---|
| `data/map.json` | 2.0 MB | at start | hierarchy, yearly counts, links, keywords, 3D positions, facts |
| `data/deep.json` | 4.9 MB | on first card | journals, publishers, scholars, institutions and their profiles |
| `data/cuts.json` | 2.9 MB | on first lens | lenses, research profiles and funders |

## Repository Layout

```
scholarsky/
├── src/                  The tool: atlas.js (ES module), atlas.css, atlas.markup.html
├── pipeline/             Data pipeline, run from the repository root
│   ├── pull.py           Topics, subjects, keywords, yearly counts, links
│   ├── build.py          Packs data/map.json; calls layout.py and facts.py
│   ├── layout.py         Precomputed 3D positions for every view
│   ├── facts.py          The Surprise me facts, each with the view that shows it
│   ├── pull2.py          Journals, publishers, scholars, institutions and profiles
│   ├── build2.py         Packs data/deep.json; atlas quartile; non-person filter
│   ├── pull3.py          Lenses, research profiles and funders
│   └── build3.py         Packs data/cuts.json
├── data/                 Published data files (CC0, from OpenAlex)
├── scripts/
│   ├── build_preview.py  Standalone preview in preview/
│   └── port_to_site.py   Copies src/ and data/ into the curios-stuff.org site
├── fonts/                Self-hosted fonts (SIL Open Font Licence)
├── brand/                curios-stuff.org logo (not covered by the licence)
└── docs/                 Data coverage, method, media
```

## Run It Locally

Requirements: Python 3.10 or later and a modern browser with WebGL.

```bash
git clone https://github.com/sougatc/scholarsky.git
cd scholarsky
python3 scripts/build_preview.py
python3 -m http.server 8000
# open http://localhost:8000/preview/
```

The preview loads three.js 0.170 from jsDelivr. The live site uses a vendored copy instead, so it loads no third-party script.

## Refresh the Data

A full refresh fits within OpenAlex's free daily allowance over one to two days. Get a free API key at [openalex.org](https://openalex.org) (Settings, API key), then from the repository root:

```bash
pip install numpy networkx
export OPENALEX_KEY=your-key

python3 pipeline/pull.py   && python3 pipeline/build.py    # map: topics, counts, links, layout, facts
python3 pipeline/pull2.py  && python3 pipeline/build2.py   # deep layers
python3 pipeline/pull3.py  && python3 pipeline/build3.py   # lenses and funders
```

- Delete `work/cache*` first to force fresh responses.
- Each build prints its coverage. Expect `cover 1.0` for the deep layers and lenses; lenses switch on in the tool at 90% coverage.
- `pull2.py` and `pull3.py` accept `CAP=<n>` to limit new requests per run, so a refresh can be spread across days.
- Read the printed checks (largest movers, rising and fading keywords). Anything surprising should be checked in OpenAlex before publishing.

## Deployment

ScholarSky runs inside [curios-stuff.org](https://curios-stuff.org), an Astro 5 static site served by the Cloudflare Worker `curious-stuff-org`.

| Item | Value |
|---|---|
| Live address | `https://curios-stuff.org/resources/scholarsky/` |
| Old address | `/resources/ssh-atlas/` redirects with a 301, so shared links keep working |
| Page | `src/pages/resources/scholarsky/index.astro` in the site repository |
| Tool files | `src/tools/scholarsky/` (with three.js vendored) |
| Data | `public/data/scholarsky/` |

```bash
SITE=/path/to/curious-stuff.org python3 scripts/port_to_site.py
```

Then open a pull request on the site repository. Every pull request gets a Cloudflare preview and must pass the site checks (house style, build, links) before the owner merges it. Merging deploys within about a minute.

## Principles

- **Recognised, not ranked.** Scholars appear where they are among the most active voices on a topic. There are no rank numbers or league tables of people. Anyone listed can claim and correct their OpenAlex profile, or ask to be left out.
- **Checkable.** Every figure comes from OpenAlex and links back to it. The atlas quartile is labelled as our own calculation, with a link to the official Scimago ranking.
- **Open.** Free to use with no sign-up and no tracking links. Data under CC0, code under MIT.
- **Accessible.** No text under 13px, 44px touch targets, keyboard shortcuts, reduced motion respected, and colour-blind-safe (Okabe and Ito) and high-contrast themes.
- **Light.** Precomputed layouts instead of live simulation, lazy-loaded layers, self-hosted fonts and no third-party scripts on the live page.

## Licence and Credits

| What | Licence |
|---|---|
| Code (`src/`, `pipeline/`, `scripts/`) | [MIT](LICENSE) |
| Data (`data/`) | [CC0 1.0](https://creativecommons.org/publicdomain/zero/1.0/), from OpenAlex |
| Exported images and graphics | [CC BY-ND 4.0](https://creativecommons.org/licenses/by-nd/4.0/) |
| Fonts | SIL Open Font Licence 1.1 (Newsreader, Plus Jakarta Sans, JetBrains Mono, Atkinson Hyperlegible) |
| three.js | MIT |
| Name and logo | Not covered by any of the above |

Data: Priem, J., Piwowar, H., and Orr, R. (2022). OpenAlex: A fully-open index of scholarly works, authors, venues, institutions, and concepts. arXiv:2205.01833. Topics were built by OpenAlex with CWTS, Leiden University.

## Cite ScholarSky

See [CITATION.cff](CITATION.cff), or:

> Chakraborty, S. (2026). *ScholarSky: a global atlas for the humanities and social sciences* (v3.2). curios-stuff.org. https://curios-stuff.org/resources/scholarsky/

## Contact

Curated by Sougat Chakraborty for [curios-stuff.org](https://curios-stuff.org). Bugs, layout or display problems, feature requests, data corrections, opt-outs and questions: **help@curios-stuff.org** (please include your device, browser and a shared link where you can). GitHub issues and pull requests are welcome too.
