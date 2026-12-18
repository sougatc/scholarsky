# Data

These files are derived from [OpenAlex](https://openalex.org) and released under **CC0 1.0** ([LICENSES/CC0-1.0.md](../LICENSES/CC0-1.0.md)). Retrieved 16 December 2026. What they cover, totals and known gaps: [docs/DATA.md](../docs/DATA.md). Terms of use, including personal data: [DISCLAIMER.md](../DISCLAIMER.md).

One exception: `scilit-links.json`, when present, holds only Scilit page ids for the "Check in Scilit" links on journal and scholar cards (built by `pipeline/build_scilit.py`). It holds no Scilit figures, it is not covered by the CC0 release, and the API's `/v1/files/` does not serve it. See [docs/DATA.md](../docs/DATA.md#other-sources).

Do not edit these files by hand; rebuild them with the pipeline (see the README).
