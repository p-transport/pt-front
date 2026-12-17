# CLAUDE.md

Guidance for Claude Code in this repository.

PublicTransport.is is an interactive map of scheduled public transport in Iceland. The repo holds two codebases: the Nuxt 4 site (TypeScript, statically generated) and the WordPress plugin in `wordpress/publictransport/` that serves its data. The domain words (place, route, operator, service type, region, segment, map drawing) are in `CONTEXT.md`, interface decisions in `DESIGN.md`, decisions in `docs/adr/`, and the phase 1 spec and tickets in `.scratch/public-map-phase-1/`.

## Commands

See `docs/agents/commands.md`: dev server, build, generate, deploy, `npm test` (Vitest), `npm run typecheck`, `npm run import-map`. No linter or formatter is configured. If `npm run dev` fails with `connect EINVAL ….sock`, run `TMPDIR=/tmp npm run dev`.

## Data

- **The dataset** is one response, `GET {apiBaseUrl}/pt/v2/dataset`, typed by `shared/types/dataset.ts`: places, routes, operators, service types, regions, active ads and the navigation options (PDF links, their heading, the info link). `apiBaseUrl` is `NUXT_PUBLIC_API_BASE_URL`, by default `https://wp.publictransport.is/wp-json`.
- **At build**, `modules/dataset.ts` reads the dataset, embeds it as `#build/dataset.json`, runs the integrity check and lists every place, route and operator page for generation. When the endpoint cannot be read it embeds `tests/fixtures/dataset.json` and warns.
- **In the browser**, `app/composables/useDataset.ts` holds the embedded copy, and `app/plugins/dataset-refresh.client.ts` fetches the dataset once the page is up and swaps it in when its `version` differs. A failed fetch keeps the embedded copy and shows nothing.
- **About and How to use** come from WordPress's core pages endpoint (`app/composables/useWpContent.ts`, pages 434 and 484).
- The site does not read `pt/v1`, the old plugins' endpoints.

## The map

- **The map document**, `data/map-document.json` (type in `shared/types/map-document.ts`), holds the drawing's box, the segments with the route slugs on each, the places, route badges, symbols and notes. The background (coastline, glaciers, legend) is the static `public/map/background.svg`. `npm run import-map` writes both from `map-source/PT2026kort_EN_05jun2026.pdf`; `docs/map-update-process.md` says how the map is changed.
- **Rendering** is live SVG (ADR-0002) in `app/components/MapRenderer.vue`: one element per segment, place, badge, symbol and note, labels as text in the open stand-in fonts (`shared/utils/map-fonts.ts`). It draws in the browser only, inside `<ClientOnly>`.
- **Pan and zoom**: `app/composables/usePanZoom.ts` handles pointer, wheel, pinch, double-tap and keys, from the whole map to 8×. Buttons and keys glide, or cross-fade under reduced motion.
- **Selection**: `shared/utils/selection.ts` (`selectionView`) turns the dataset, the map document, a selection and the mode filter into what is highlighted and dimmed and what the panel shows. It is pure and tested.

## Site

- `app/pages/index.vue` is the map page. `/place/:slug`, `/route/:slug`, `/operators` and `/operator/:slug` are aliases of it, so the map stays mounted and the address is the selection. A stretch shared by several routes is `/?stretch={segment id}`; the mode filter is `?modes=bus,ferry,flight`. Because of the aliases the router counts links to `/` and `/operators` as active on every map address, so `Navbar.vue` sets `aria-current` from the path.
- `app/components/SelectionPanel.vue` is the bottom sheet below 840px and a 400px side panel from 840px. The other components are `Navbar.vue`, `SiteSearch.vue` (a combobox over `shared/utils/search.ts`), `ModeFilter.vue`, `AdSlot.vue` (choice in `shared/utils/ad-choice.ts`), `TourCards.vue` (the TourDesk ticket and tour cards in the route and place panels, fetched in the browser by `app/composables/useTours.ts` from `pt/v2/tours` and picked by `shared/utils/tour-cards.ts`) and `CookieBanner.vue`.
- The other pages are `about.vue`, `howtouse.vue` and `cookies.vue`; `app/error.vue` is the not-found page. Titles and descriptions come from `app/utils/page-meta.ts`.
- `ssr` is on, so `npm run generate` writes each page's title, description and panel into its HTML. An address with no generated page gets `404.html` (`public/.htaccess`), and the app then shows the item if the fresh dataset has it.
- The pages in `app/pages/dev/` (map import preview, tagging, route review, font check) and the save handlers in `modules/dev-tagging/` and `modules/dev-review/` exist in `npm run dev` only and are left out of every build.

## Integrity check

`shared/utils/dataset-integrity.ts` reports each broken link between the map document and the dataset. It runs in `npm test` and in every build. A fault fails both unless it is listed with a reason in `data/known-integrity-faults.json`, and a listed fault that no longer occurs fails too.

## Styling

Tailwind (`@nuxtjs/tailwindcss`) on the design tokens in `app/assets/css/tokens.css`; `tailwind.config.js` exposes the semantic tokens only. Global CSS is `app/assets/css/main.css`. Fonts are self-hosted in `public/fonts/`. Badge text colour comes from `shared/utils/badge-contrast.ts`.

## Analytics

`app/plugins/analytics.client.ts` provides `$track(event, params)`. Nothing loads or is sent before the traveller accepts analytics cookies, or without `GOOGLE_ANALYTICS_ID`. The events are listed in `ANALYTICS.md`; keep it in step.

## WordPress plugin

`wordpress/publictransport/` registers the post types (database keys `markers`, `routes`, `providers` and `regions`, exposed as places, routes, operators and regions), their ACF fields, the ad post type, the service type fields and the `pt/v2/dataset` endpoint, which is cached and cleared on save. One-time migrations run on `init` and record themselves in `pt_migration_*` options. It needs ACF Pro and the ACF Color Palette field. Locally the folder is linked into the Local site at `~/Local Sites/pt`, which answers on `http://localhost:10024`.

## Deploy

`npm run deploy` runs `deploy.sh`: `npm run generate`, then an SFTP mirror of `.output/public/` with `lftp`, using the `DEPLOY_*` values in `.env` (see `.env.example`).

Agent config (tracker, domain docs, notes and plans folders, commands): see `docs/agents/`.
