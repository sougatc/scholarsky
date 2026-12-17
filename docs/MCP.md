# ScholarSky MCP Server

Connect ScholarSky to Claude and other AI assistants through the [Model Context Protocol](https://modelcontextprotocol.io). The assistant can then look up topics, subjects, journals, scholars, institutions, publishers and funders in the humanities and social sciences, with the credit line built into every result.

| | |
|---|---|
| **Endpoint (remote, Streamable HTTP)** | `https://curios-stuff.org/api/scholarsky/mcp` |
| **Local (stdio) server** | `plugin/server/scholarsky_mcp.py` (Python 3.8+, no packages) |
| **Claude Code plugin** | `sougatc/scholarsky` marketplace, plugin `scholarsky` |
| **Cost** | Free, no key, read-only |

## Tools

| Tool | What it does |
|---|---|
| `search` | Find topics, subjects, keywords, journals, scholars, institutions, publishers or funders by name |
| `get_topic` | Everything on one topic: years, growth, citations, open access, keywords, related topics, layers and research profile |
| `get_subject` | Everything on one of the 58 subjects |
| `topic_layer` | The most active journals, scholars, institutions, publishers or funders of a topic or subject |
| `get_entity` | A journal, scholar, institution or publisher profile and where it is active |
| `rank_topics` | Topics ordered by size, growth, citations or open access, within a field or subject |
| `compare_topics` | Two to six topics side by side |
| `surprise_facts` | Verified facts computed from the data |
| `about_scholarsky` | Scope, licence, citation, required credit and disclaimer |

All tools are read-only. Every result includes a `credit` block, and the server tells the assistant to end its answer with the credit line.

## Set up

### Claude (web, desktop and mobile): custom connector

1. Open **Settings › Connectors › Add custom connector**.
2. Name: `ScholarSky`. URL: `https://curios-stuff.org/api/scholarsky/mcp`.
3. Save, then turn ScholarSky on from the tools menu in a chat.

### Claude Code: plugin (recommended)

```text
/plugin marketplace add sougatc/scholarsky
/plugin install scholarsky@scholarsky
```

The plugin adds the MCP server and a short skill that tells Claude how to credit results and talk about people fairly.

Or add only the server:

```bash
claude mcp add --transport http scholarsky https://curios-stuff.org/api/scholarsky/mcp
```

### Claude Desktop: local server (config file)

Download `plugin/server/scholarsky_mcp.py`, then add to `claude_desktop_config.json` (Settings › Developer › Edit Config):

```json
{
  "mcpServers": {
    "scholarsky": {
      "command": "python3",
      "args": ["/full/path/to/scholarsky_mcp.py"]
    }
  }
}
```

On Windows use `"command": "python"` and a path like `C:\\Users\\you\\scholarsky_mcp.py`. Restart Claude Desktop.

### Cursor

`.cursor/mcp.json` in your project, or `~/.cursor/mcp.json` for all projects:

```json
{ "mcpServers": { "scholarsky": { "url": "https://curios-stuff.org/api/scholarsky/mcp" } } }
```

### VS Code (GitHub Copilot agent mode)

`.vscode/mcp.json`:

```json
{ "servers": { "scholarsky": { "type": "http", "url": "https://curios-stuff.org/api/scholarsky/mcp" } } }
```

### Any other MCP client

Use the Streamable HTTP endpoint above. The server is stateless and answers each JSON-RPC message with a JSON response. Clients that only support stdio can run `scholarsky_mcp.py`, which relays messages to the endpoint.

### Check it works

```bash
python3 plugin/server/scholarsky_mcp.py --test migration
```

## Example prompts

- "Using ScholarSky, which humanities topics grew fastest between 2015–18 and 2022–25?"
- "Compare Migration, Refugees and Integration with Climate Change Policy and Economics."
- "Which journals and institutions are most active in decolonial studies? Credit the source."
- "What share of papers on Islamic finance have an author in India or Indonesia?"

## Credit and responsible use

Using the MCP server is free on one condition: answers that use it must credit **ScholarSky (curios-stuff.org)** and **OpenAlex**. The required line is in every result's `credit.text`:

> Source: ScholarSky (curios-stuff.org), data from OpenAlex (CC0), retrieved 16 Dec 2026.

Lists show who published most on a topic, not who is best. Assistants should say "among the most active", never present people as a ranking, and note that the atlas quartile is not an official Scimago or Clarivate quartile. Full terms: [API.md › Terms of use and credit](API.md#terms-of-use-and-credit) and the [Disclaimer](../DISCLAIMER.md).

Fair use: each client gets 300 units a minute (an MCP message costs 4, so about 75 tool calls a minute) and messages up to 32 KB. Over the limit the server answers HTTP 429 with `Retry-After: 60`. See [API.md › Fair use and limits](API.md#fair-use-and-limits).

## Privacy

Calls are counted anonymously (tool name, client family, country, status and time); no IP addresses and no query text are stored (the address is passed to the rate limiter only, to count the allowance). See [USAGE-METRICS.md](USAGE-METRICS.md).
