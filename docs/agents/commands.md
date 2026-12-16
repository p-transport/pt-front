# Commands

What agents run in this repo. Package manager: `npm`. Requires Node 22 or newer.

| Purpose | Command |
| --- | --- |
| Dev server | `npm run dev` |
| Build | `npm run build` |
| Static site | `npm run generate` |
| Deploy | `npm run deploy` |
| Import the map drawing | `npm run import-map` |
| Test (full suite) | `npm test` |
| Test one file | `npx vitest run tests/dataset-integrity/dataset-integrity.test.ts` |
| Typecheck | `npm run typecheck` |

Tests are Vitest, in `tests/`. `npm run typecheck` covers the app and `shared/` but not `tests/`, and currently fails on errors in legacy files (`app/plugins/*`, `nuxt.config.ts`) that the rebuild removes. No lint command is configured. Add a row here when one is.

## Importing the map drawing

`npm run import-map` reads `map-source/PT2026kort_EN_05jun2026.pdf` and writes the draft map document to `data/map-document.json` and the background to `public/map/background.svg`. It needs no system tools: the PDF is read with `pdfjs-dist`. It matches place labels by text to the places in the saved dataset, `tests/fixtures/dataset.json` by default, and prints the labels it could not match. `--dataset`, `--pdf`, `--out` and `--background` override the paths. Re-running it keeps the tagging of the map document it replaces (routes on segments, badges and symbols, and place matches), carried to the items drawn at the same geometry and position, and prints what it could not carry over.

In development, `/dev/map-import` draws the draft over the background, and `/dev/tagging` is the tagging page: assign routes to segments, badges and symbols, confirm or correct place matches, and save `data/map-document.json`. Its notes on uncertain drafted assignments are in `data/map-review-notes.json`. Pages under `/dev`, and the tagging page's save route, are left out of `npm run build` and `npm run generate`. If `npm run dev` fails with `connect EINVAL ….sock`, the temporary directory's path is too long for a socket: run `TMPDIR=/tmp npm run dev`.

## The integrity check

`npm test`, `npm run build` and `npm run generate` run the integrity check over `data/map-document.json` and the saved dataset. Faults listed with a reason in `data/known-integrity-faults.json` are allowed; any other fault fails, and so does a listed fault that no longer occurs. Remove an entry when its fault is fixed.
