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
