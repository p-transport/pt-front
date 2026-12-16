# Commands

What agents run in this repo. Package manager: `npm`. Requires Node 22 or newer.

| Purpose | Command |
| --- | --- |
| Dev server | `npm run dev` |
| Build | `npm run build` |
| Static site | `npm run generate` |
| Deploy | `npm run deploy` |
| Test (full suite) | `npm test` |
| Test one file | `npx vitest run tests/dataset-integrity/dataset-integrity.test.ts` |
| Typecheck | `npm run typecheck` |

Tests are Vitest, in `tests/`. `npm run typecheck` covers the app and `shared/` but not `tests/`, and currently fails on errors in legacy files (`app/plugins/*`, `nuxt.config.ts`) that the rebuild removes. No lint command is configured. Add a row here when one is.

## WordPress plugin

The `PublicTransport` plugin's source is `wordpress/publictransport/`. It registers the post types and fields and serves `GET /wp-json/pt/v2/dataset`. It needs Advanced Custom Fields Pro and the ACF Color Palette plugin. The Local site "PT" (`~/Local Sites/pt`) loads it through a symlink to the main checkout:

```bash
ln -s "$HOME/Projects/ptfront/wordpress/publictransport" "$HOME/Local Sites/pt/app/public/wp-content/plugins/publictransport"
```

Then activate it under Plugins in wp-admin. Edits to the files take effect on the next request; there is no build step. The plugin has no automated tests. `tests/fixtures/dataset.json` is a response saved from the local site, pretty-printed:

```bash
curl -s http://localhost:10024/wp-json/pt/v2/dataset | python3 -m json.tool --no-ensure-ascii --indent 2 > tests/fixtures/dataset.json
```

Local's router on port 80 is not always running; the site answers directly on `http://localhost:10024`.
