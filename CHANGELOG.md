# Changelog

ScholarSky's own versions. The curios-stuff.org site has its own version numbers; the site release that carries each tool version is noted. Times are IST.

## 3.4.3 | 23-12-2026 | 06:05 IST
- **"Check in Scilit" links are on:** 5,840 journal cards and 10,567 scholar cards now link to the same record on [Scilit](https://www.scilit.com) (run by MDPI). `data/scilit-links.json` holds Scilit page ids only: no Scilit figures are shown, and none are used in any number, list, order or score. map.json, deep.json, cuts.json, the API and the MCP server are unchanged.
- **How they were matched:** all 7,934 journals with an ISSN and all 10,880 scholars with an ORCID were looked up on 22 and 23 December 2026. A link is kept only when the identifier matches exactly and the name agrees. 191 journals and 219 scholars whose names did not clearly agree (often a translated or transliterated name) carry no link.
- **Links use Scilit's own page addresses** (`source_url` and `author_url` from its API) instead of its internal numeric ids.
- **Names are compared in any script,** so titles in Cyrillic, Arabic, Chinese or Korean are no longer dropped when they are the same on both sides. The offline test covers this.

## 3.4.2 | 18-12-2026 | 18:47 IST
- **No more overlapping text in keyword cards:** in "Topics where it is used most", long topic names and their subject names no longer run into each other. The subject name now wraps on its own line space (right-aligned, at most about 26 characters wide) and long words break instead of spilling. Checked on every card type at 1,400 and 390 px wide with an automatic overlap check.

## 3.4.1 | 18-12-2026 | 18:45 IST
- **"Verify in OpenAlex" opens a readable page:** the verify links on topic, subject, field, keyword, journal, scholar and institution cards, and the retraction note's link, now open OpenAlex's own search page (the list of papers with a chart by year) instead of raw API data, which readers took for a broken link. The funder search link still opens the API.
- **Short links work in an open atlas:** `#s=t123` style links (topics, subjects, keywords) now open their card when the atlas is already open in the tab, not only on a fresh load.

## 3.4 | 18-12-2026 | 18:25 IST
- **"Check in Scilit" links:** journal and scholar cards can link to the same record on [Scilit](https://www.scilit.com) (run by MDPI), a second, independent index, beside the OpenAlex links. Only Scilit page ids are stored, in an optional `data/scilit-links.json`; without that file nothing changes. No Scilit figures are shown, and map.json, deep.json, cuts.json, the API and the MCP server are unchanged.
- **Scilit pipeline:** `pipeline/pull_scilit.py` looks up journals by ISSN and scholars by ORCID (about 18,800 lookups, cached in `work/cache-scilit`, `CAP` per run, stops cleanly at Scilit's daily limit and resumes; `DRY_RUN=1` counts without calling). `pipeline/build_scilit.py` writes the links file, keeping a link only when the identifier matches exactly and the name agrees, and a private cross-check (`work/scilit-crosscheck.csv`, not committed) that flags large gaps between OpenAlex and Scilit figures for the human check before a release. Needs a Scilit API token in `SCILIT_TOKEN`.
- **Open extras on cards:** journal cards gain a Norwegian Register level badge (CC BY 4.0), a note on papers flagged as retracted (OpenAlex, from the Retraction Watch database) and an OpenAIRE link; institution cards gain a ROR link (type, founding year, parent) and an OpenAIRE link; topic cards gain search links to SocArXiv, Zenodo and Open Library. All of it sits in an optional `data/extras.json` (not CC0, not served by the API or MCP server); without it the cards are unchanged.
- **Extras pipeline:** `pipeline/pull_extras.py` (steps norway, retractions, ror, opencitations, openaire; cached in `work/cache-extras`, polite rates, threads where allowed, resumes) and `pipeline/build_extras.py` (matches by ISSN and ROR, checks names, writes a private cross-check of OpenAlex against OpenCitations, OpenAIRE and the full Retraction Watch CSV; step `rwbulk` fetches that CSV in one download).
- Offline test: `python3 scripts/test_scilit.py` (fake Scilit API, 15 checks). `scripts/port_to_site.py` copies the links file when it exists.

## 3.3.3 | 18-12-2026 | 02:15 IST
- **MCP argument descriptions:** every tool argument now has a one-line description (19 of 19, up from 5), so assistants know what each one takes, such as `layer`, `kind`, `metric`, `order` and `limit`. No change to tools, answers or limits.
- **MCP Registry listing:** `server.json` now carries the square Aperture icon (`https://curios-stuff.org/images/brand/icon-512.png`, 512x512) and version 3.3.3. Rerun the "Publish to MCP Registry" workflow after merging to update the listing.
- **Plugin 3.3.3:** `plugin/README.md` rewritten without install commands or file and setting names (Anthropic's directory check refused 3.3.2 for "commands in the plugin's text"); links are plain Markdown links. Install steps stay in the main README and `docs/MCP.md`.

## 3.3.2 | 18-12-2026 | 01:32 IST
- **MCP tool titles:** each tool's human-readable title is now also sent as `annotations.title`, which Anthropic's connector directory reads for its listing (the top-level `title` stays). No change to tools, answers or limits.
- Tool descriptions now only say what each tool does and returns (directory rule: no instructions about model behaviour or other tools): `about_scholarsky` no longer says when to call it, and `search` no longer points to "the other tools".
- **Plugin 3.3.2, ready for Anthropic's plugin directory:** the optional local relay script moved from `plugin/server/` to `local/scholarsky_mcp.py` (the directory accepts no scripts in plugins from unverified organisations); the plugin connects to the remote server only, as before. Added a square plugin icon (`plugin/.claude-plugin/icon.png`, the Aperture mark) and `privacyPolicyUrl` in `plugin.json`. Listing fields in `plugin.json`: `displayName` "ScholarSky", `documentationUrl`, `supportUrl` (GitHub issues) and `termsOfServiceUrl`.

## 3.3.1 | 17-12-2026 | 23:58 IST
- **API and MCP fair-use limits:** a per-client allowance of 300 units a minute through a Workers Rate Limiting binding (`LIMIT` in `worker/wrangler.jsonc`), with heavier calls (search 5, rank and compare 3, MCP 4) costing more; over the limit returns 429 with `Retry-After`. The client IP is only passed to the limiter, never logged or stored.
- Size caps: search text 200 characters (400), request address 2,048 characters (414), MCP message 32 KB (413).
- Identical GET answers are served from Cloudflare's edge cache for an hour, so a burst of the same request does no work in the Worker.
- The private stats key is compared in constant time.
- Tests: `node worker/test/limits.mjs`. Docs: "Fair use and limits" in `docs/API.md`.
- **Plugin (18-12-2026):** the plugin and marketplace manifests now say 3.3.1, and `plugin/README.md` describes what the plugin contains, sends and keeps, with example prompts and the privacy policy link, ready for Anthropic's plugin directory.

## 3.3 | 16-12-2026 | 13:58 IST
- **API:** a free, read-only REST API at `https://curios-stuff.org/api/scholarsky/v1` (topics, subjects, journals, scholars, institutions, publishers, search, rank, compare, facts, files), built from pre-split files by `api/build_api.py` and served by the Cloudflare Worker in `worker/`. Every response carries a credit block; credit is a condition of use.
- **MCP server:** `https://curios-stuff.org/api/scholarsky/mcp` (Streamable HTTP) with 9 read-only tools; a no-dependency local stdio server (`local/scholarsky_mcp.py`); a Claude Code plugin and marketplace (`.claude-plugin/`, `plugin/`) with a skill on crediting and fair wording about people. Tested with the official MCP Python client.
- **Usage metrics:** anonymous counts in Workers Analytics Engine (`scholarsky_usage`) and Workers Observability, a private stats page and `scripts/usage_report.py`. No IP addresses or query text.
- Growth rankings skip topics with fewer than 200 papers a year in 2015-18. Short links `#s=t123` open a topic card.
- Docs: `docs/API.md`, `docs/MCP.md`, `docs/USAGE-METRICS.md`.

## 3.2 | 16-12-2026 | 12:56 IST (site v1.14.0)
- **Licences and disclaimer:** LICENSES/ (CC0, CC BY-ND 4.0, OFL, three.js MIT), NOTICE.md and DISCLAIMER.md; a Licences section and personal-data, no-warranty and no-evaluation lines in Method.
- **Feedback:** a "Found a bug, a layout problem or have an idea?" guide entry, a Feedback section in Method and a line at the foot of Explore › Start invite bugs, layout or display problems, feature requests and data corrections to help@curios-stuff.org.
- Fixes from a six-part review (layout, controls, colour, end-to-end, data, search). Full detail in the site changelog entry v1.14.0.
- **Search:** about 63,000 names (topics, about 34,000 keywords, journals, scholars, institutions, publishers, funders), accent, punctuation, word-order and typo tolerant, grouped by type; live OpenAlex lookup for misses. New: `src/search.js`, `pipeline/build_search.py`, `data/search-core.json`, `data/search-people.json`.
- **Data:** one-off bulk additions excluded from growth, open access and facts; citations on the same paper set; country lens on papers with a known affiliation; unranked instead of Q4 for inactive journals; keyword false zeros restored; publisher lists from journal papers; cleaner scholar lists (no organisations, placeholders, historical writers or duplicates), refilled towards ten. New: `pipeline/pull4.py`. Facts need a real starting base (rising keywords 1,000 papers a year in 2015 to 2018, fastest-growing topics 200).
- **Controls, layout, colour and bugs:** filter chips, empty state, Surprise undo and share, Re-centre and Start over, exact-size titled exports, journal compare, tablet layout, label collision avoidance, wrapping key, card tab grid, WCAG AA in every theme, colour-blind-safe palettes, Match device, broken-link safety, Back across views and 30 more fixes.

## 3.1 | 16-12-2026 | 10:50 IST (site v1.13.1)
- **Renamed ScholarSky** ("a global atlas for the humanities and social sciences"). New address `/resources/scholarsky/`; `/resources/ssh-atlas/` redirects with a 301.
- **Full data:** all 1,523 topics and 58 subjects have journals, publishers, scholars, institutions, funders and lens data (8,600 journals, 12,432 scholars, 2,777 institutions, 973 publishers, 11,382 funders). The Publisher lens is on.
- **Scholars are recognised, not ranked:** no rank numbers or league-table wording; "Recognised in ScholarSky" notes; "See their map"; "Is this you?" with claim, correct and opt-out guidance.
- **Scholar card:** a downloadable square image with name, institution and country, works, citations and h-index, up to four topics with paper counts, a note when work bridges fields, and the scholar's topics circled on the map.
- **Data coverage note:** a button at the foot of the page, a FAQ entry and a Method section listing what the data covers and its known gaps.
- Records named after institutions or projects are no longer listed as scholars. Topic counts read 1,523 everywhere.

## 3.0 | 16-12-2026 | 03:36 to 05:10 IST (site v1.13.0, as SSH Atlas)
- Institutional redesign modelled on Harvard's Atlas of Economic Complexity, the Opportunity Atlas and MIT Media Lab's Pantheon: site type system, glass panels, Explore in four tabs, ranking bars, trend charts, a three-step welcome.
- Deeper layers (journals with h-index and a calculated atlas quartile linked to Scimago, publishers, scholars, institutions, funders) with click-through cards and a Back trail.
- 15 lenses and research profiles; zoom from 25% to 800%; time and zoom drawer; share links that restore the exact view; 4K, HD and square PNG export with credits and PNG metadata.
- Ported to Astro on Cloudflare under the site's house rules (no text under 13px, 44px touch targets, hover only where hover exists, monochrome chrome, self-hosted fonts, vendored three.js).

## 2.1 | 16-12-2026 | 03:55 IST
- Floating, movable, resizable panels remembered per device; bottom sheets on phones; Themes window with 10 themes and 7 palettes; Focus mode.

## 2.0 | 16-12-2026 | 03:10 IST
- Own three.js renderer with precomputed layouts, eased camera flights, tooltips, Surprise me (322 facts), guide, list view, keyboard shortcuts, reduced motion and colour-blind-safe palettes.

## 1.0 | 16-12-2026 | 02:20 IST
- First prototype: Universe, Topics and Keywords views, colour modes, filters, presets, year slider, sources and disclaimer.
