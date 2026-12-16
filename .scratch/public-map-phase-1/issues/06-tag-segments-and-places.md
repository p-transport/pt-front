# 06: Tag segments and places

Status: ready-for-agent

## Parent

`.scratch/public-map-phase-1/spec.md`

## What to build

Arnór opens a development-only tagging page, sees the draft map, and reviews which routes run on each segment and which place each label is. Claude has drafted the assignments from badges and line colours. The result is a map document that passes the integrity check against the real dataset, and a build that fails when a link breaks.

## Acceptance criteria

- [ ] The tagging page lets a person assign routes to a segment, confirm or correct a place match, and attach badges and symbols to routes, and it writes the map document
- [ ] The tagging page is absent from the production build
- [ ] Every segment has a drafted route assignment before review
- [ ] Arnór has reviewed the assignments
- [ ] The integrity check runs over the real map document and the saved dataset in the test suite and reports no faults, or each remaining fault is listed on this ticket with the reason
- [ ] The integrity check runs in the build and fails it, naming each fault

## Blocked by

- 01: Test runner, dataset types and the integrity check
- 03: Plugin with `pt/v2/dataset` from today's content
- 04: Import the drawing into a draft map document

## Comments

- Built in `7f4da40`, `1b48269`, `b730375` and `f30a226`, merged into `rebuild`. Not finished: a follow-up is fixing one typecheck error and moving the tagging page onto the shared map renderer, and Arnór's review of the assignments is outstanding.
- Open the page with `TMPDIR=/tmp npm run dev`, then `/dev/tagging`. (`nuxt dev` fails without `TMPDIR=/tmp`: the default temp path is too long for a unix socket.)
- Known faults are listed with reasons in `data/known-integrity-faults.json` (10). The tests and the build fail on a new fault and on a listed fault that no longer occurs.
- The 14 stub segments are kept and carry the routes of the dashed line they end. `segment-015` (an invisible white line at Geysir) and `segment-118` (a brown line from Akureyri to its airport) have no routes on purpose.
- Re-import keeps the tagging: routes, place matches and mark splits carry over by geometry or position.
- Arnór, 16 Dec 2026: the drawing's route numbers are current (50, 51, 52, 53); routes 61, 83 and Drangsnes–Grímsey are deleted. Both are carried out in ticket 08.
- Arnór, 16 Dec 2026, on the tagging page: "I don't know how to review this." It lists segments by id, which is an editing tool, not a review. Added `/dev/review` (`c6bd7b7`, merged at `8e7d9e6`): one route at a time with its run on the map, the places it is listed at and the drafter's note, and three answers (Looks right, Something is wrong, Not sure), then 22 other items (place labels, badges with no route, the two segments with no route). Answers are saved to `data/map-review-answers.json`, keyed by route slug. The review happens after ticket 08's cleanup, so he is not asked about routes that are being deleted, merged or renumbered.
- The tagging page follow-up (`cbbf3ba`): it draws through the shared renderer, and the typecheck is clean.
