# ScholarSky API

A free, read-only JSON API over everything ScholarSky shows: 1,523 topics and 58 subjects in the humanities and social sciences, with their journals, scholars, institutions, publishers, funders and research profiles, from OpenAlex.

**Base URL:** `https://curios-stuff.org/api/scholarsky`

- No key and no sign-up. CORS is open, so it works from browsers, notebooks and servers.
- Responses are JSON and cached for an hour. The data was retrieved from OpenAlex on 16 Dec 2026.
- Every successful response carries a `credit` block, and an `X-Credit` header. See [Terms of use and credit](#terms-of-use-and-credit).

## Quick start

```bash
curl https://curios-stuff.org/api/scholarsky/v1
curl "https://curios-stuff.org/api/scholarsky/v1/search?q=migration"
curl https://curios-stuff.org/api/scholarsky/v1/topics/T10216
curl "https://curios-stuff.org/api/scholarsky/v1/rank?metric=growth&field=Arts&limit=10"
```

```python
import json, urllib.request
base = 'https://curios-stuff.org/api/scholarsky/v1'
topic = json.load(urllib.request.urlopen(base + '/topics/T10216'))
print(topic['name'], topic['papers_2025'], topic['growth'])
print(topic['credit']['text'])   # use this line wherever you show the result
```

```js
const t = await (await fetch('https://curios-stuff.org/api/scholarsky/v1/topics/T10216')).json();
console.log(t.name, t.layers.journals.map(j => j.name), t.credit.text);
```

## Endpoints

| Method and path | Returns |
|---|---|
| `GET /v1` | API name, data date, totals and the endpoint list |
| `GET /v1/about` | Scope, source, citation, disclaimer and credit |
| `GET /v1/topics` | Every topic: id, name, subject, field, papers in 2025, papers a year in 2015–18, growth, citations per paper, open access share |
| `GET /v1/topics/{id}` | One topic in full (OpenAlex topic id like `T10216`, or a name) |
| `GET /v1/topics/{id}/{layer}` | `journals`, `scholars`, `institutions`, `publishers` or `funders` for a topic; `?limit=` up to 12 |
| `GET /v1/subjects` | Every subject in the social sciences and humanities |
| `GET /v1/subjects/{id}` | One subject in full (4-digit OpenAlex subfield id like `3312`, or a name) |
| `GET /v1/subjects/{id}/{layer}` | A subject's journals, scholars, institutions, publishers or funders |
| `GET /v1/journals/{id}` | A journal profile and where it is active (OpenAlex source id `S…` or a name) |
| `GET /v1/scholars/{id}` | A scholar profile and where they are active (`A…` or a name) |
| `GET /v1/institutions/{id}` | An institution profile and where it is active (`I…` or a name) |
| `GET /v1/publishers/{id}` | A publisher and where it is active (`P…` or a name) |
| `GET /v1/search?q=&type=&limit=` | Names across topics, subjects, keywords, journals, scholars, institutions, publishers and funders; accent and punctuation insensitive; `type` filters one kind |
| `GET /v1/rank?metric=&field=&subject=&order=&limit=&min_papers=` | Topics ordered by `papers_2025`, `growth`, `citations_per_paper` or `open_access_share`. Growth ranks only topics with at least 200 papers a year in 2015–18 unless `min_papers` says otherwise |
| `GET /v1/compare?topics=T10216,T10471` | Two to six topics side by side |
| `GET /v1/facts` | The 321 Surprise me facts |
| `GET /v1/lenses` | Country, UN goal and study design names |
| `GET /v1/files/{map,deep,cuts,search-core,search-people}.json` | Redirects to the full data files (CC0) |
| `POST /mcp` | The MCP server ([docs/MCP.md](MCP.md)) |

### A topic, in short

```json
{
  "id": "T10216", "name": "Migration, Refugees, and Integration",
  "subject": "Sociology and Political Science", "field": "Social Sciences",
  "papers_2025": 8085, "growth": -0.25, "citations_per_paper": 8.76, "open_access_share": 0.495,
  "description": "...", "papers_by_year": { "2000": 0, "...": 0, "2025": 8085 },
  "one_off_bulk_additions": null, "keywords": ["..."], "related_topics": [ { "id": "T...", "name": "...", "shared_papers": 0 } ],
  "layers": { "window": "2015-2025", "journals": [], "scholars": [], "institutions": [], "publishers": [], "funders": [] },
  "research_profile": { "share_not_in_english": 0.37, "author_countries": [], "un_goals": [], "open_access_routes": {} },
  "links": { "scholarsky": "https://curios-stuff.org/resources/scholarsky/#s=t...", "openalex": "https://openalex.org/T10216" },
  "credit": { "text": "Source: ScholarSky (curios-stuff.org/resources/scholarsky), data from OpenAlex (CC0), retrieved 16 Dec 2026.", "cite": "...", "openalex": "...", "required": "...", "terms": "..." }
}
```

Shares are fractions between 0 and 1. Growth is the change in average papers a year, 2022–25 against 2015–18, leaving out one-off bulk additions (for example 0.25 means +25%). List endpoints return `{ "items": [...], "credit": {...} }`.

### Errors

Errors return a JSON body `{ "error": "...", "docs": "..." }` with HTTP 400 (bad parameter or search text over 200 characters), 404 (not found), 413 (MCP message over 32 KB), 414 (address over 2,048 characters), 429 (too many requests, see below) or 502 (data temporarily unavailable).

## Fair use and limits

The API and the MCP server are free, so a few limits stop one client from flooding them and slowing them down for everyone else.

- **Allowance:** each client (by connecting IP address) gets **300 units a minute**. A simple read costs 1 unit; `search` costs 5, `rank` and `compare` 3, and each MCP message 4. That is up to 300 topic or entity reads, or 60 searches, a minute: far more than a person or an AI assistant needs.
- **Over the limit:** the answer is HTTP **429** with a `Retry-After: 60` header. Wait a minute and carry on. The address is used only to count the allowance; it is never logged or stored.
- **Sizes:** search text up to 200 characters, request addresses up to 2,048 characters, MCP messages up to 32 KB.
- **Caching:** identical GET requests are answered from Cloudflare's edge cache for an hour (the data changes only when a new version is released).
- **Bulk work:** download the full files from `/v1/files/` once instead of crawling every endpoint.

## Terms of use and credit

The data itself is CC0, from OpenAlex. Using **this API or the MCP server** is free on one condition: **credit ScholarSky and OpenAlex** wherever you show or publish results, in apps, articles, charts, notebooks, slides and AI answers.

- **Short credit:** `Source: ScholarSky (curios-stuff.org), data from OpenAlex (CC0), retrieved 16 Dec 2026.` Link https://curios-stuff.org/resources/scholarsky/ where links are possible.
- **Academic citation:** Chakraborty, S. (2026). *ScholarSky: a global atlas for the humanities and social sciences* (v3.3). curios-stuff.org. https://curios-stuff.org/resources/scholarsky/ and Priem, J., Piwowar, H., and Orr, R. (2022). OpenAlex: A fully-open index of scholarly works, authors, venues, institutions, and concepts. arXiv:2205.01833.
- **Fair use of the service:** cache what you fetch, keep automated traffic modest (see [Fair use and limits](#fair-use-and-limits)), and for bulk work download the full files from `/v1/files/` instead of crawling every endpoint.
- **People:** lists show activity, not merit. Do not use them to rank, hire, promote, fund or evaluate people or organisations, and do not present them as league tables. See the [Disclaimer](../DISCLAIMER.md).
- The service is provided as is, without warranty, and may change or be paused. Breaking changes will get a new version path (`/v2`).

## Usage metrics and privacy

Each request is counted anonymously: surface (API or MCP), endpoint or tool name, client family (for example browser, Python, Claude, curl), country, status and response time. **No IP addresses and no search text are stored.** Details: [USAGE-METRICS.md](USAGE-METRICS.md).

## How it is built

`api/build_api.py` splits the published data into about 6,000 small files (per topic, per subject, entity shards and search shards). The site serves them as static files and the Cloudflare Worker in `worker/` answers each request by reading one or two of them, so responses stay fast and cheap. Rebuild after every data refresh:

```bash
python3 api/build_api.py
```

Questions, bugs and ideas: help@curios-stuff.org or [open an issue](../../../issues/new/choose).
