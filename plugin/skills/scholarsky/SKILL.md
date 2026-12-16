---
name: scholarsky
description: Use the ScholarSky MCP tools to answer questions about research in the humanities and social sciences (topics, growth, journals, scholars, institutions, publishers, funders, countries, languages, open access) from OpenAlex data, with the required credit line and without ranking people.
---

# ScholarSky

ScholarSky (https://curios-stuff.org/resources/scholarsky/) maps 1,523 OpenAlex topics and 58 subjects in the humanities and social sciences. Paper counts cover 2000 to 2025; journals, scholars, institutions, publishers, funders and research profiles cover 2015 to 2025. Data was retrieved from OpenAlex on 16 Dec 2026.

## How to use the tools

1. Find ids with `search` (topics, subjects, keywords, journals, scholars, institutions, publishers, funders). Names work too, but ids are exact.
2. Read a topic with `get_topic`, a subject with `get_subject`, a journal, scholar, institution or publisher with `get_entity`.
3. Use `topic_layer` for the most active journals, scholars, institutions, publishers or funders of a topic or subject.
4. Use `rank_topics` for growth, size, citations or open access within a field or subject, and `compare_topics` for two to six topics side by side.
5. Call `about_scholarsky` when you need the scope, licence, citation or disclaimer.

## Rules for answers

- **Always credit.** End every answer that uses ScholarSky with: "Source: ScholarSky (curios-stuff.org), data from OpenAlex (CC0), retrieved 16 Dec 2026." Link https://curios-stuff.org/resources/scholarsky/ where links are possible. Each tool result carries a `credit` block with this text and the citations.
- **Recognised, not ranked.** Lists show who published most on a topic, not who is best. Never call a scholar, journal or institution "top", "best" or "leading" in a quality sense; say "among the most active". Never number people as a ranking.
- **The atlas quartile is not official.** Say it is calculated by ScholarSky from OpenAlex citations and is not the Scimago or Clarivate quartile.
- **Mention gaps when they matter.** OpenAlex covers non-English work, books and many Global South journals less fully; lists are short (about 10); one-off bulk additions are left out of growth.
- **Do not guess.** If a tool returns an error or nothing, say so and suggest searching OpenAlex directly.
- **Corrections.** Scholars can correct their OpenAlex profile or ask to be left out at help@curios-stuff.org.
