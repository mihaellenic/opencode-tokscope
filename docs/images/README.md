# Tokscope documentation previews

Both images are **illustrative mockups**, not live captures. They use synthetic
models, rates, token counts, and costs; nothing comes from a real OpenCode
history, so they are safe to publish.

- `tokscope-overview.png`: the `/tokscope` page — model/provider table with the
  Cost column, the selected row's details, and the daily speed trend.
- `tokscope-sidebar.png`: a mocked host session with the Tokscope sidebar widget,
  including the `$` column.

Every Tokscope-owned line comes from the plugin's own layout code
(`tableLines`, `detailContent`, `axisLine`, `headingLine`, `entryLines`) fed
synthetic requests, so the columns, spacing, wrapping, and cost formatting follow
the code. Only the surrounding host chrome (title bar, session text, the
Context block) is invented. Lines such as `No cost recorded for N of M requests`
appear only when the data has them.

## Regeneration

From the repository root, with Bun and Google Chrome available:

```sh
bun scripts/screenshots/generate.ts   # writes the two HTML mockups
scripts/screenshots/render.sh         # renders them to PNG at 2x with headless Chrome
```

If Bun is managed by mise without a selected version, prefix with
`mise exec bun@1.4.4 --`. `render.sh` reads each page's pixel size from its
`viewport-size` meta tag, so nothing is hard-coded. Set `CHROME` to use another
Chrome or Chromium binary. Rendering is deterministic: the same HTML gives the
same PNG bytes.

Review both PNGs after regenerating, and re-check them against a real host
(`scripts/dev-opencode.sh`) whenever the page or sidebar layout changes.

The root README embeds `docs/images/` via absolute `raw.githubusercontent.com/main`
URLs so both GitHub and npm render them; the npm artifact still does not include
`docs/images/`. Local development lives in `CONTRIBUTING.md`.
