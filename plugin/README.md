# ScholarSky for Claude

ScholarSky is a free, open atlas of 25 years (2000 to 2025) of research in the social sciences and humanities: 1,523 research topics across 58 subjects, built from OpenAlex open metadata (CC0). This plugin connects Claude to the ScholarSky MCP server, so you can ask about topics, how fast they are growing, and the journals, scholars, institutions, publishers and funders most active in them.

Atlas: https://curios-stuff.org/resources/scholarsky/ · Overview: https://curios-stuff.org/resources/scholarsky/overview/

## Install

In Claude Code:

```
/plugin install scholarsky --marketplace sougatc/scholarsky
```

## What it contains

- **MCP server** (`.mcp.json`): connects to `https://curios-stuff.org/api/scholarsky/mcp` (Streamable HTTP). No sign-in, no API key. Nine read-only tools: `search`, `get_topic`, `get_subject`, `topic_layer`, `get_entity`, `rank_topics`, `compare_topics`, `surprise_facts`, `about_scholarsky`. Nothing is written anywhere.
- **Skill** (`skills/scholarsky/SKILL.md`): tells Claude how to use the tools, to credit "ScholarSky (curios-stuff.org), data from OpenAlex (CC0)" in every answer that uses them, and not to rank or judge individual researchers.

## What it sends and fetches

Each tool call sends the tool name and its arguments (for example a topic name) to curios-stuff.org and receives public research metadata back. Nothing else from your conversation is sent. The server keeps only anonymous usage counts (tool, client type, country, status, response time) for three months and never stores IP addresses or query text. Privacy policy: https://curios-stuff.org/privacy/#scholarsky

Apps that only run local stdio MCP servers can use the small relay script `local/scholarsky_mcp.py` in the repository (not part of this plugin).

## Example prompts

- "Which social science topics grew fastest between 2015 and 2025?"
- "Compare research on migration and on climate adaptation: output, citations and open-access share."
- "Which journals and institutions publish most on misinformation?"

## Known coverage

Coverage follows OpenAlex, so books, non-English work and some regional journals are under-represented; 2025 figures are still filling in.

## Licence and support

Code MIT, data CC0 (from OpenAlex), graphics CC BY-ND 4.0. Source: https://github.com/sougatc/scholarsky. Support: help@curios-stuff.org
