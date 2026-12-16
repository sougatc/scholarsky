# Usage Metrics

ScholarSky counts how the API and MCP server are used, so the owner can see what is useful and spot problems. Counting runs on Cloudflare, inside the Worker that serves the API.

## What is recorded

One anonymous data point per request, in the Workers Analytics Engine dataset `scholarsky_usage`:

| Field | Example | Column |
|---|---|---|
| Surface | `api`, `mcp` or `admin` | `blob1` (and the sampling index) |
| Endpoint or tool | `topic`, `search`, `tool:get_topic`, `initialize` | `blob2` |
| Client family | `browser`, `python`, `node`, `claude`, `cursor`, `openai`, `mcp-local`, `cli`, `bot`, `other` | `blob3` |
| Country (from Cloudflare) | `IN` | `blob4` |
| HTTP status | `200`, `404` | `blob5` |
| Count, response time in ms | `1`, `12` | `double1`, `double2` |

**Not recorded:** IP addresses, search words, tool arguments, cookies or any identifier. The client family comes from the User-Agent header and is reduced to one of the words above.

Workers Observability is also on, so the Cloudflare dashboard shows request volume, errors and CPU time for the `scholarsky-api` Worker without any code.

## Where to see it

1. **Cloudflare dashboard:** Workers & Pages › `scholarsky-api` › Metrics and Observability (requests, errors, latency).
2. **Private dashboard:** `https://curios-stuff.org/api/scholarsky/stats?key=<STATS_KEY>` shows totals, a daily series, endpoints and tools, clients, countries and errors for the last 30 days (`&days=` up to 90). It needs three Worker secrets:

   ```bash
   cd worker
   npx wrangler secret put STATS_KEY       # any long random string; keep it private
   npx wrangler secret put CF_ACCOUNT_ID   # your Cloudflare account id
   npx wrangler secret put CF_API_TOKEN    # API token with "Account Analytics: Read"
   ```

   The same secrets can be added in the dashboard: Workers & Pages › `scholarsky-api` › Settings › Variables and Secrets.
3. **Terminal report:**

   ```bash
   CF_ACCOUNT_ID=... CF_API_TOKEN=... python3 scripts/usage_report.py 30
   ```

4. **Your own SQL** in the Analytics Engine SQL API, for example tool calls by day:

   ```sql
   SELECT toDate(timestamp) AS day, blob2 AS tool, SUM(_sample_interval) AS calls
   FROM scholarsky_usage
   WHERE blob1 = 'mcp' AND blob2 LIKE 'tool:%' AND timestamp > NOW() - INTERVAL '30' DAY
   GROUP BY day, tool ORDER BY day
   ```

Analytics Engine keeps data for three months. Use `SUM(_sample_interval)` rather than `COUNT()`, because Cloudflare may sample at very high volumes.
