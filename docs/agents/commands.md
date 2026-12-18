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
| Dev server with the local WordPress | `TMPDIR=/tmp NUXT_PUBLIC_API_BASE_URL=http://localhost:10024/wp-json npm run dev` |
| Save the local dataset as the test fixture | see `docs/map-update-process.md`, "A route or a place changes in WordPress" |

Tests are Vitest, in `tests/`. `npm run typecheck` covers the app and `shared/` but not `tests/`. No lint command is configured. Add a row here when one is.

## Importing the map drawing

`npm run import-map` reads `map-source/PT2026kort_EN_05jun2026.pdf` and writes the draft map document to `data/map-document.json` and the background to `public/map/background.svg`. It needs no system tools: the PDF is read with `pdfjs-dist`. It matches place labels by text to the places in the saved dataset, `tests/fixtures/dataset.json` by default, and prints the labels it could not match. `--dataset`, `--pdf`, `--out` and `--background` override the paths. Re-running it keeps the tagging of the map document it replaces (routes on segments, badges and symbols, and place matches) and the labels and notes moved by hand (their `offset`), carried to the items drawn at the same geometry and position, and prints what it could not carry over. It stops on a font cut that has no open stand-in in `shared/utils/map-fonts.ts`. Lines and badges are drawn in the live web map's colours, from the table in `scripts/import-map/web-colours.mts`; it prints any drawing colour the table lacks and keeps that one as drawn.

In development, `/dev/map-import` draws the draft over the background, and `/dev/tagging` is the tagging page: assign routes to segments, badges and symbols, confirm or correct place matches, and save `data/map-document.json`. Its notes on uncertain drafted assignments are in `data/map-review-notes.json`. `/dev/fonts` is the font check: the source PDF and the map as the site draws it, side by side or one over the other, at the whole map or zoomed in, and "Find overlaps", which measures every label and note in the browser and lists those that overlap another label, a place mark, a symbol or a badge. Move a label that overlaps by giving it an `offset` in `data/map-document.json`. Pages under `/dev`, and the tagging page's save route, are left out of `npm run build` and `npm run generate`. If `npm run dev` fails with `connect EINVAL ….sock`, the temporary directory's path is too long for a socket: run `TMPDIR=/tmp npm run dev`.

## The dataset at build

`npm run build` and `npm run generate` read the dataset from `{NUXT_PUBLIC_API_BASE_URL}/pt/v2/dataset` (default `https://wp.publictransport.is/wp-json`), embed it and generate a page for every place, route and operator in it. When the endpoint cannot be read, the build embeds the saved `tests/fixtures/dataset.json` and prints a warning. The site fetches the dataset again from the same base on load. Against the local WordPress: `NUXT_PUBLIC_API_BASE_URL=http://localhost:10024/wp-json npm run generate`.

## The integrity check

`npm test` runs the integrity check over `data/map-document.json` and the saved dataset; `npm run build` and `npm run generate` run it over the dataset the build embeds. Faults listed with a reason in `data/known-integrity-faults.json` are allowed; any other fault fails, and so does a listed fault that no longer occurs. Remove an entry when its fault is fixed.

## TourDesk

`/dev/tourdesk`, in `npm run dev` only, needs `TOURDESK_API_KEY` in `.env` to show the proposed tickets as cards; the WordPress plugin reads its own key from `PT_TOURDESK_API_KEY` in `wp-config.php`. Neither key is printed, logged or committed. `curl "http://localhost:10024/wp-json/pt/v2/tours?route={slug}"` (or `?place={slug}`) shows a panel's cards. The photo copies are made by WP-cron, whose loopback does not fire on the local site: request `http://localhost:10024/wp-cron.php?doing_wp_cron={lock}` by hand, where `{lock}` is the value of the `doing_cron` transient, once per batch of 20 photos (as in TourDesk ticket 06).
