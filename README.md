<p align="center">
  <img alt="ScholarSky: a camera flies through 1,523 research topics drawn as a 3D sky of coloured stars" src="docs/media/scholarsky-film.gif" width="100%">
</p>

<h1 align="center">ScholarSky</h1>

<p align="center"><b>A global atlas for the humanities and social sciences.</b><br>
1,523 research topics as a 3D sky you can explore, with the journals, publishers, scholars, institutions and funders behind each one.</p>

<p align="center">
  <a href="https://curios-stuff.org/resources/scholarsky/"><b>Open ScholarSky →</b></a><br>
  <a href="https://curios-stuff.org/resources/scholarsky/overview/">Overview and launch page</a> &nbsp;·&nbsp;
  <a href="https://curios-stuff.org/notes/scholarsky-launch/">Launch story: "We mapped the social sciences and humanities as a sky"</a>
</p>

<p align="center">
  <a href="docs/DATA.md">What the data covers</a> &nbsp;·&nbsp;
  <a href="docs/METHOD.md">Method</a> &nbsp;·&nbsp;
  <a href="CHANGELOG.md">Changelog</a> &nbsp;·&nbsp;
  <a href="docs/API.md">API</a> &nbsp;·&nbsp;
  <a href="docs/MCP.md">MCP server</a> &nbsp;·&nbsp;
  <a href="CONTRIBUTING.md">Feedback and contributing</a> &nbsp;·&nbsp;
  <a href="DISCLAIMER.md">Disclaimer</a> &nbsp;·&nbsp;
  <a href="LICENSES/README.md">Licences</a> &nbsp;·&nbsp;
  <a href="CITATION.cff">Cite</a>
</p>

<p align="center">
  <img alt="Version 3.3" src="https://img.shields.io/badge/version-3.3-c47a12">
  <img alt="Status: beta" src="https://img.shields.io/badge/status-beta-c47a12">
  <img alt="Data: OpenAlex, CC0" src="https://img.shields.io/badge/data-OpenAlex%20%C2%B7%20CC0-2b2f3a">
  <img alt="Code: MIT" src="https://img.shields.io/badge/code-MIT-2b2f3a">
  <img alt="Graphics: CC BY-ND 4.0" src="https://img.shields.io/badge/graphics-CC%20BY--ND%204.0-2b2f3a">
  <img alt="WCAG AA" src="https://img.shields.io/badge/contrast-WCAG%20AA-2b2f3a">
  <img alt="MCP" src="https://img.shields.io/badge/MCP-server-2b2f3a">
</p>

---

> [!NOTE]
> **ScholarSky is free, needs no sign-up and runs in the browser on desktop, tablet and phone.** Found a bug, a layout problem, a wrong number or have an idea? Email **[help@curios-stuff.org](mailto:help@curios-stuff.org?subject=ScholarSky%20feedback)** or [open an issue](../../issues/new/choose).

## Contents

| Use it | Understand it | Build on it |
|---|---|---|
| [Why ScholarSky](#why-scholarsky) · [How it was built](#how-it-was-built) | [What the data covers](#what-the-data-covers) | [How it works](#how-it-works) |
| [At a glance](#at-a-glance) | [Principles](#principles) | [Repository layout](#repository-layout) |
| [Features](#features) | [FAQ](#faq) | [Run it locally](#run-it-locally) |
| [Who it is for](#who-it-is-for) | [Licence and credits](#licence-and-credits) | [API and MCP server](#api-and-mcp-server) |
| [Feedback](#feedback) | [Disclaimer](#disclaimer) · [Cite](#cite-scholarsky) | [Refresh the data](#refresh-the-data) · [Deployment](#deployment) |

## Why ScholarSky

Research in the humanities and social sciences is vast, multilingual and spread across thousands of journals. Most tools for seeing it are paywalled, built for the natural sciences, or reduce people to league tables.

ScholarSky is a free, open alternative. It draws every topic in the field as a point of light, places related topics close together, and lets anyone click through to the journals, publishers, scholars, institutions and funders behind it. Every number comes from [OpenAlex](https://openalex.org), an open index of about 250 million scholarly works, and every figure links back to its source so it can be checked.

## At a Glance

| | |
|---|---|
| **Coverage** | 1,523 topics and 58 subjects in the social sciences and humanities |
| **Years** | Paper counts from 2000 to 2025; deeper layers for 2015 to 2025 |
| **Deeper layers** | 8,603 journals · 14,067 scholars · 2,777 institutions · 1,752 publishers · 1,410 funders |
| **Search** | About 63,000 names, typo and accent tolerant, plus a live OpenAlex lookup for anything not in the atlas |
| **Lenses** | 15 ways to shade the map, from author country (239 countries) to open access and UN goals |
| **Discovery** | 321 verifiable "Surprise me" facts, nine starting points, filter chips, list view and journal compare |
| **Output** | Share links that restore the exact view; titled 4K, HD and square PNG downloads with credits; scholar cards |
| **Access** | Desktop, tablet and phone layouts; 10 themes including colour-blind-safe and high contrast; WCAG AA text contrast |

## Features

<table>
<tr>
<td width="50%"><img src="docs/media/explore-dark.jpg" alt="Every research topic is a star"><br><b>Every topic is a star.</b> Topics sit close to the ones their papers share. Colour by field, subject, growth, citations, open access or one of 15 measures.</td>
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
<td><img src="docs/media/share-dark.jpg" alt="Share and export"><br><b>Share any view, export in 4K.</b> One link restores the view, angle, filters, selection and Surprise fact. Images carry a title, the source and the licence.</td>
</tr>
</table>

<details>
<summary><b>All features</b></summary>

| Area | What you can do |
|---|---|
| **Views** | Universe (all of research), Topics (1,523) and Keywords (420 on the map) |
| **Search** | Topics, subjects, about 34,000 keywords, journals, scholars, institutions, publishers and funders, grouped by type; live OpenAlex lookup flies to the closest topic |
| **Explore** | Nine starting points; Colour by field, subject, growth, citations, open access or "More measures…"; filters by field, subject, trend and number shown, shown as removable chips |
| **Cards** | Overview, Journals, Publishers, Scholars, Institutions and Funders tabs; click through to journal, scholar, institution and publisher cards with a Back trail |
| **Time** | Year slider and play from 2000 to 2025; the open card follows the year |
| **Surprise me** | 321 facts computed from the data, each with a check link; Undo and Share this fact |
| **Share and export** | Links that reopen the exact state; titled, framed 4K (3840×2160), HD and square PNGs with a preview and descriptive file names |
| **Scholar cards** | A square image with name, institution, works, citations, h-index, topics and the source |
| **Researchers** | "Journals in this filter" list with side-by-side compare of up to three |
| **Look** | 10 themes, 7 node palettes, display toggles, dot size, focus mode, movable panels |
| **Access** | Keyboard shortcuts, reduced motion, touch wording on touch screens, 44px tap targets, no text under 13px |

</details>

### The Scholar Card

<p align="center"><img src="docs/media/card-dark.jpg" alt="A ScholarSky scholar card" width="46%">&nbsp;&nbsp;<img src="docs/media/card-light.jpg" alt="A ScholarSky scholar card, light theme" width="46%"></p>

One click turns any listed scholar into a square image: name, institution and country, works, citations and h-index, the topics where they are among the most active voices, and their topics circled on the map. Source, date and licence are printed on every card.

## API and MCP Server

ScholarSky is also a free API and an MCP server, so apps, notebooks and AI assistants can use the same data. **Credit is required:** show "Source: ScholarSky (curios-stuff.org), data from OpenAlex (CC0)" wherever results appear.

| | |
|---|---|
| **REST API** | `https://curios-stuff.org/api/scholarsky/v1`: topics, subjects, journals, scholars, institutions, publishers, search, rankings and comparisons. No key, CORS open. [docs/API.md](docs/API.md) |
| **MCP server** | `https://curios-stuff.org/api/scholarsky/mcp` (Streamable HTTP), 9 read-only tools. [docs/MCP.md](docs/MCP.md) |
| **Claude Code plugin** | `/plugin marketplace add sougatc/scholarsky` then `/plugin install scholarsky@scholarsky` |
| **Claude (web, desktop, mobile)** | Add a custom connector with the MCP URL above |
| **Claude Desktop, local** | Run `local/scholarsky_mcp.py` (Python, no packages) from `claude_desktop_config.json` |
| **Cursor, VS Code** | Point an HTTP MCP server at the URL above ([setup](docs/MCP.md#set-up)) |
| **Usage metrics** | Anonymous counts on Cloudflare, no IP addresses or query text. [docs/USAGE-METRICS.md](docs/USAGE-METRICS.md) |

```bash
curl "https://curios-stuff.org/api/scholarsky/v1/search?q=migration"
claude mcp add --transport http scholarsky https://curios-stuff.org/api/scholarsky/mcp
```

## How It Was Built

ScholarSky was built in one day, on 16 December 2026, by [Sougat Chakraborty](https://x.com/sougat18), a mechanical engineer with no software background, working with [Claude](https://claude.ai). He described what he wanted, tested every version and made the decisions; Claude wrote the code.

| Time (IST) | Milestone |
|---|---|
| 02:20 | First version from the OpenAlex data |
| 05:10 | Live on curios-stuff.org (as SSH Atlas) |
| 12:56 | ScholarSky 3.2: search, data corrections, usability fixes from AI-agent testing |
| 13:58 | ScholarSky 3.3: public API and MCP server |
| 15:52 | Launch film rendered |

The full story, with links to the numbers and what the data misses, is in the launch note on curios-stuff.org: [We mapped the social sciences and humanities as a sky](https://curios-stuff.org/notes/scholarsky-launch/). The [overview page](https://curios-stuff.org/resources/scholarsky/overview/) lets you ask the sky a question and find your own field.

**What it took:** about 4,700 lines of code and under $5 of [OpenAlex](https://openalex.org) API credit. Usability testing was done by groups of AI agents working in parallel, and every fix was reviewed before release.

**The launch film** is made from the data itself: a 3D renderer, also written with Claude, flies a camera through the real map, so every star on screen is a real topic. The voiceover and the score were made with [ElevenLabs](https://elevenlabs.io) (Eleven v4 voice and ElevenLabs Music).

**Tools:** Claude (code, data pipeline, testing, docs), OpenAlex (data, CC0), three.js (3D), Cloudflare Workers (hosting, API, MCP server, usage metrics), ElevenLabs (voice and music).

## Who It Is For

| | |
|---|---|
| **Students** | See how a field is organised, what is growing and where to start reading |
| **Researchers** | Map a literature, find the leading journals and voices in a topic, compare journals |
| **Journalists** | Find a story in the data, share the exact view and download a credited image |
| **Librarians and funders** | See coverage, open access, languages, regions and funding across fields |
| **Policy teams** | Track topics linked to the UN Sustainable Development Goals and national research |

## What the Data Covers

ScholarSky shows a deliberate slice of OpenAlex, not the whole index. The same list appears in the tool under **Data coverage**.

- **Scope:** 1,523 topics with recorded papers (of 1,573 in OpenAlex's Social Sciences domain) and 58 subjects. The Universe view shows the rest of research at domain, field and subject level only.
- **Years:** paper counts run from 2000 to 2025. Journals, publishers, scholars, institutions, funders and lenses cover 2015 to 2025.
- **Short lists:** the 10 most active journals, scholars and institutions in each topic and subject. Not being listed says nothing about anyone's work.
- **One-off bulk additions:** years when a single archive was added to OpenAlex at once are kept in the counts but left out of growth, open access and facts.
- **Known gaps:** OpenAlex records fewer papers in languages other than English, in books and in many Global South journals. Author profiles can merge or split people, and topics are assigned by a machine.
- **Not official rankings:** the atlas quartile is calculated here and is not the Scimago or Clarivate quartile. Lists show activity, not quality.

Full detail and totals: [docs/DATA.md](docs/DATA.md). How every number is made: [docs/METHOD.md](docs/METHOD.md).

## How It Works

```mermaid
flowchart TB
  A[OpenAlex API] --> B[pipeline/pull*.py<br>cached group-by counts]
  B --> C[work/<br>raw responses]
  C --> D[pipeline/build*.py<br>pack, clean, check]
  D --> E[data/<br>map · deep · cuts · search]
  E --> F[src/<br>atlas.js · search.js · css · markup]
  F --> G[curios-stuff.org<br>Astro on Cloudflare]
```

1. **Pull.** The pull scripts query the OpenAlex API with `group_by` counts, never paper-by-paper downloads. Every response is cached, so reruns cost nothing.
2. **Build.** The build scripts pack the responses, detect one-off bulk additions, filter non-person and duplicate author records, compute the 3D layout once (fixed seeds), generate the facts and build the search index. Each prints checks to review before publishing.
3. **Render.** A single ES module draws the sky with three.js from precomputed positions. Only `map.json` loads at start; the other files load when a card, lens or the search box first needs them.
4. **Publish.** The same `src/` files are copied into the curios-stuff.org Astro site and served as static assets from a Cloudflare Worker.

| File | Size | Loaded | Holds |
|---|---|---|---|
| `data/map.json` | 2.0 MB | at start | hierarchy, yearly counts, links, keywords, 3D positions, facts, bulk-year flags |
| `data/deep.json` | 5.2 MB | first card | journals, publishers, scholars, institutions and their profiles |
| `data/cuts.json` | 3.6 MB | first lens | lenses, research profiles and funders |
| `data/search-core.json` | 1.0 MB (about 200 KB compressed) | first search | topics, subjects and about 34,000 keywords |
| `data/search-people.json` | 1.1 MB (about 290 KB compressed) | first search | journals, scholars, institutions, publishers and funders |

## Repository Layout

```
scholarsky/
├── src/                  The tool
│   ├── atlas.js          Renderer, controls, cards, share and export (ES module)
│   ├── search.js         Local index and live OpenAlex lookup
│   ├── atlas.css         Styles (themes, layouts for desktop, tablet and phone)
│   └── atlas.markup.html Panels, guide, method and data coverage text
├── pipeline/             Data pipeline, run from the repository root
│   ├── pull.py / build.py        Topics, subjects, keywords, counts, links → data/map.json
│   ├── layout.py / facts.py      3D positions and Surprise me facts
│   ├── pull2.py / build2.py      Journals, publishers, scholars, institutions → data/deep.json
│   ├── pull3.py / build3.py      Lenses, research profiles, funders → data/cuts.json
│   ├── pull4.py                  Corrections: bulk years, citations, keywords, refilled lists
│   ├── pull_scilit.py / build_scilit.py  Optional: Scilit page ids for card links + private cross-check
│   ├── pull_extras.py / build_extras.py  Optional: Norwegian levels, retractions, ROR, OpenAIRE links + checks
│   └── build_search.py           Search index → data/search-*.json
├── data/                 Published data files (CC0, from OpenAlex)
├── api/build_api.py      Splits data/ into small API files (api/dist/v1/)
├── worker/               Cloudflare Worker: REST API, MCP server, usage metrics, private stats page
├── plugin/               Claude Code plugin: MCP config, skill, local stdio server
├── .claude-plugin/       Plugin marketplace manifest
├── scripts/
│   ├── build_preview.py  Standalone preview in preview/
│   ├── port_to_site.py   Copies src/, data/ and the API files into the curios-stuff.org site
│   └── usage_report.py   API and MCP usage from Analytics Engine
├── fonts/                Self-hosted fonts (SIL Open Font Licence)
├── brand/                curios-stuff.org logo (not covered by the licence)
└── docs/                 Data coverage, method and media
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
python3 pipeline/pull4.py  && python3 pipeline/build.py && python3 pipeline/build2.py   # corrections
python3 pipeline/build_search.py                            # search index
```

Optional, secondary: `SCILIT_TOKEN=... python3 pipeline/pull_scilit.py && python3 pipeline/build_scilit.py` adds "Check in Scilit" links to journal and scholar cards (ids only; no Scilit figures). `python3 pipeline/pull_extras.py all && python3 pipeline/build_extras.py` adds the other open extras (the OpenAIRE step needs `OPENAIRE_CLIENT_ID` and `OPENAIRE_CLIENT_SECRET`). See [docs/DATA.md](docs/DATA.md#other-sources).

- Delete `work/cache*` first to force fresh responses. `CAP=<n>` limits new requests per run, so a refresh can be spread across days.
- Each build prints its coverage and checks. Expect `cover 1.0` for the deep layers and lenses.
- Read the printed checks (bulk years, largest movers, rising and fading keywords) and verify anything surprising in OpenAlex before publishing.
- The API key never goes into the browser. Live search uses OpenAlex's free, keyless endpoints.

## Deployment

ScholarSky runs inside [curios-stuff.org](https://curios-stuff.org), an Astro 5 static site served by the Cloudflare Worker `curious-stuff-org`.

| Item | Value |
|---|---|
| Live address | `https://curios-stuff.org/resources/scholarsky/` |
| Old address | `/resources/ssh-atlas/` redirects with a 301, so shared links keep working |
| Tool files | `src/tools/scholarsky/` in the site repository (three.js vendored) |
| Data | `public/data/scholarsky/` |
| Security | The site's Content-Security-Policy allows `https://api.openalex.org` for live search only |

```bash
SITE=/path/to/curious-stuff.org python3 scripts/port_to_site.py
```

Then open a pull request on the site repository. Every pull request gets a Cloudflare preview and must pass the site checks (house style, build, links) before the owner merges it. Merging deploys within about a minute.

## Principles

- **Recognised, not ranked.** Scholars appear where they are among the most active voices on a topic. There are no rank numbers or league tables of people. Anyone listed can claim and correct their OpenAlex profile, or ask to be left out.
- **Checkable.** Every figure comes from OpenAlex and links back to it. The atlas quartile is labelled as our own calculation, with a link to the official Scimago ranking.
- **Honest about gaps.** Coverage limits, bulk additions and unranked journals are stated in the tool, not hidden.
- **Open.** Free to use with no sign-up and no tracking links. Data under CC0, code under MIT.
- **Accessible.** WCAG AA text contrast in every theme, colour-blind-safe palettes, keyboard shortcuts, reduced motion, 44px tap targets and no text under 13px.
- **Light.** Precomputed layouts, lazy-loaded layers, self-hosted fonts and no third-party scripts on the live page.

## FAQ

<details><summary><b>Why is my name, journal or institution not listed?</b></summary>
ScholarSky lists only the 10 most active in each topic and subject, by papers recorded in OpenAlex from 2015 to 2025. Search still finds most names through the live OpenAlex lookup. Not being listed says nothing about the quality of anyone's work. Write to help@curios-stuff.org to report something missing.</details>

<details><summary><b>Why do some numbers differ from OpenAlex today?</b></summary>
The data was retrieved on 16 December 2026. OpenAlex adds and reclassifies papers continually, so small differences are expected. Every panel has a "Check in OpenAlex" link that runs the same query live.</details>

<details><summary><b>Is the atlas quartile an official ranking?</b></summary>
No. It is calculated here from OpenAlex citations within each subject. Official quartiles come from Scimago and Clarivate; each journal card links to Scimago.</details>

<details><summary><b>What is sent to OpenAlex when I search?</b></summary>
Only searches the atlas cannot answer from its own files. Your browser connects to OpenAlex directly, so it sees your IP address, as any website does. Nothing else is sent, and searches are not stored.</details>

<details><summary><b>Can I use the images?</b></summary>
Yes, under CC BY-ND 4.0, with the credit printed on each image. The data is CC0.</details>

## Feedback

ScholarSky is in beta, and every message is read.

| Send us | Include | How |
|---|---|---|
| **Bugs** | What you did, what you expected and what happened; a shared link and a screenshot | [Bug report](../../issues/new?template=bug_report.yml) or email |
| **Layout or display problems** | Device, browser, screen size and what overlaps or looks wrong | [Bug report](../../issues/new?template=bug_report.yml) or email |
| **Feature requests** | What you would like to do and why | [Feature request](../../issues/new?template=feature_request.yml) or email |
| **Data corrections** | The topic, journal, scholar or number, and what it should be | [Data correction](../../issues/new?template=data_correction.yml) or email |
| **Opt-outs** | The name and the profile link | Email only |

Email: **[help@curios-stuff.org](mailto:help@curios-stuff.org?subject=ScholarSky%20feedback)**. See [CONTRIBUTING.md](CONTRIBUTING.md) for code contributions.

## Licence and Credits

| What | Licence | Text |
|---|---|---|
| Code (`src/`, `pipeline/`, `scripts/`) | MIT | [LICENSE](LICENSE) |
| Data (`data/`) | CC0 1.0, from OpenAlex | [LICENSES/CC0-1.0.md](LICENSES/CC0-1.0.md) |
| Exported images, `docs/media/`, guide and method text | CC BY-ND 4.0 | [LICENSES/CC-BY-ND-4.0.md](LICENSES/CC-BY-ND-4.0.md) |
| Fonts (Newsreader, Plus Jakarta Sans, JetBrains Mono, Atkinson Hyperlegible) | SIL Open Font Licence 1.1 | [LICENSES/](LICENSES/README.md) |
| three.js | MIT | [LICENSES/three.js-MIT.txt](LICENSES/three.js-MIT.txt) |
| ScholarSky and curios-stuff.org names, logo | Not licensed | [NOTICE.md](NOTICE.md) |

Data: Priem, J., Piwowar, H., and Orr, R. (2022). OpenAlex: A fully-open index of scholarly works, authors, venues, institutions, and concepts. arXiv:2205.01833. Topics were built by OpenAlex with CWTS, Leiden University. Third-party credits are in [NOTICE.md](NOTICE.md).

## Disclaimer

> [!IMPORTANT]
> ScholarSky is for exploring and orienting, not for judging. It shows how much is published on what, as recorded by OpenAlex, and says nothing about the quality of any field, journal, scholar or institution. Lists show activity, not merit, and must not be used to rank, hire, promote, fund or evaluate people or organisations. The atlas quartile is not an official ranking. Data comes from public OpenAlex records with their known gaps; scholars can correct their profile on OpenAlex or ask to be left out. Provided as is, without warranty. ScholarSky is independent and not endorsed by OpenAlex, OurResearch, CWTS, Elsevier, Scimago, Clarivate or any organisation shown.

Full text: [DISCLAIMER.md](DISCLAIMER.md).

## Cite ScholarSky

See [CITATION.cff](CITATION.cff) (GitHub's "Cite this repository" button), or:

> Chakraborty, S. (2026). *ScholarSky: a global atlas for the humanities and social sciences* (v3.3). curios-stuff.org. https://curios-stuff.org/resources/scholarsky/

---

<p align="center">Curated by Sougat Chakraborty for <a href="https://curios-stuff.org">curios-stuff.org</a> · <a href="mailto:help@curios-stuff.org?subject=ScholarSky%20feedback">help@curios-stuff.org</a></p>
