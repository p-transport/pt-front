# Commands

What agents run in this repo. Package manager: `npm`. Requires Node 22 or newer.

| Purpose | Command |
| --- | --- |
| Dev server | `npm run dev` |
| Build | `npm run build` |
| Static site | `npm run generate` |
| Deploy | `npm run deploy` |
| Import the map drawing | `npm run import-map -- --dataset <saved dataset response>` |

No typecheck, test or lint command is configured. Add a row here when one is.

## Importing the map drawing

`npm run import-map` reads `map-source/PT2026kort_EN_05jun2026.pdf` and writes the draft map document to `data/map-document.json` and the background to `public/map/background.svg`. It needs no system tools: the PDF is read with `pdfjs-dist`. `--dataset` is a saved `pt/v2/dataset` response; the command matches place labels to its places by text and prints the labels it could not match. `--pdf`, `--out` and `--background` override the paths. Re-running it overwrites the map document, including any routes assigned since.

In development, `/dev/map-import` draws the draft over the background. Pages under `/dev` are left out of `npm run build` and `npm run generate`.
