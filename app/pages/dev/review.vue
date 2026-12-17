<!--
  Development only: the route review. Arnór goes through the routes one at a
  time, sees each route's run on the map as the public site highlights it and
  what the data says about it, and answers "Looks right", "Something is wrong"
  or "Not sure". A short second part asks the same about the things that are
  not routes: place labels the drafter could not match or was unsure of,
  badges with no route and segments with no route.

  Answers are saved one by one through `/api/dev/review-answers`
  (modules/dev-review) to `data/map-review-answers.json`, keyed by route slug
  or item id. The dataset and the map document are read as they are when the
  page loads, so answers for routes that no longer exist are ignored. Pages
  under /dev are removed from production builds in nuxt.config.ts.
-->
<template>
  <div class="review">
    <header class="review__top">
      <div class="review__title">
        <h1>Route review</h1>
        <p v-if="doc" class="review__progress">
          <strong>{{ answeredRoutes }} of {{ routeSteps.length }} routes reviewed</strong>
          <span aria-hidden="true"> · </span>
          {{ answeredItems }} of {{ itemSteps.length }} other things
        </p>
        <NuxtLink to="/dev/tagging" class="review__link">Tagging page</NuxtLink>
      </div>
      <p class="review__intro">
        Look at each route on the map and at what the data says about it, and tell us whether it looks right.
        Nothing you answer here changes the map or the website, so you cannot break anything; each answer is saved as you give it.
      </p>
    </header>

    <div class="review__body">
      <div class="review__map">
        <div
          ref="viewport"
          class="review__viewport"
          tabindex="0"
          role="region"
          aria-label="Map; drag or use the arrow keys to pan, plus and minus to zoom"
        >
          <MapRenderer v-if="doc" :document="doc" :view="view" :highlight="highlight" class="review__drawing" />
          <svg v-if="doc" class="review__drawing review__overlay" :viewBox="`${view.x} ${view.y} ${view.width} ${view.height}`" preserveAspectRatio="xMidYMid meet" aria-hidden="true">
            <template v-if="current?.list === 'items'">
              <path
                v-for="s in current.outlineSegments"
                :key="s.id"
                :d="s.geometry"
                fill="none"
                stroke="var(--color-focus)"
                :stroke-width="s.style.width + 4"
                stroke-dasharray="6 4"
                stroke-opacity="0.7"
              />
              <circle v-if="current.ring" :cx="current.ring.x" :cy="current.ring.y" :r="current.ring.r" fill="none" stroke="var(--color-focus)" stroke-width="2.5" />
            </template>
          </svg>
        </div>
        <div class="review__mapbar">
          <button type="button" class="review__tool" @click="fitCurrent">{{ current?.list === 'routes' ? 'Show the whole route' : 'Show it again' }}</button>
          <button type="button" class="review__tool" @click="showWholeMap">Show whole map</button>
          <button type="button" class="review__tool" :disabled="isMaxZoom" @click="zoomIn">Zoom in</button>
          <button type="button" class="review__tool" :disabled="isWholeMap" @click="zoomOut">Zoom out</button>
        </div>
      </div>

      <section ref="panel" class="review__panel" aria-labelledby="review-heading">
        <p v-if="!doc" id="review-heading" class="review__loading" role="status">{{ loadError || 'Loading the map…' }}</p>

        <!-- All answered: a closing note with the list to go back through. -->
        <template v-else-if="!current">
          <h2 id="review-heading" ref="heading" tabindex="-1" class="review__heading">You have reached the end</h2>
          <p>
            You answered {{ answeredRoutes }} of {{ routeSteps.length }} routes and {{ answeredItems }} of {{ itemSteps.length }} other things.
            You can go back to any of them below and change your answer.
          </p>
          <button type="button" class="review__nav" @click="go(steps.length - 1)">Previous</button>
        </template>

        <template v-else>
          <p class="review__part">
            {{ current.list === 'routes'
              ? `Part 1 of 2: routes · route ${index + 1} of ${routeSteps.length}`
              : `Part 2 of 2: things that are not routes · ${index - routeSteps.length + 1} of ${itemSteps.length}` }}
          </p>

          <template v-if="current.list === 'routes'">
            <h2 id="review-heading" ref="heading" tabindex="-1" class="review__heading review__heading--route">
              <span
                v-if="current.route.number"
                class="review__badge"
                :style="{ backgroundColor: current.route.colour, color: badgeTextColour(current.route.colour) }"
              >{{ current.route.number }}</span>
              <span>{{ decode(current.route.start) }} – {{ decode(current.route.end) }}</span>
            </h2>
            <p class="review__meta">{{ modeLabel[current.route.mode] }}<template v-if="current.operator"> · {{ current.operator }}</template><template v-if="current.route.oneWay"> · one way</template></p>

            <dl class="review__facts">
              <dt>Listed at {{ current.places.length }} {{ current.places.length === 1 ? 'place' : 'places' }}</dt>
              <dd>
                <template v-if="current.places.length">
                  <ul class="review__places">
                    <li v-for="p in current.places" :key="p.slug">
                      {{ p.title }}<span v-if="!p.onMap" class="review__muted"> (not on the map)</span>
                    </li>
                  </ul>
                </template>
                <template v-else>No places.</template>
              </dd>
              <dt>On the map</dt>
              <dd>{{ current.onMap }}</dd>
            </dl>

            <div v-if="current.notes.length" class="review__notes">
              <h3>The drafter was unsure</h3>
              <ul>
                <li v-for="n in current.notes" :key="n">{{ n }}</li>
              </ul>
            </div>

            <p class="review__question">Is this route drawn in the right place, and is its list of places right?</p>
          </template>

          <template v-else>
            <h2 id="review-heading" ref="heading" tabindex="-1" class="review__heading">{{ current.title }}</h2>
            <p class="review__meta">{{ current.kindLabel }}</p>
            <p>{{ current.what }}</p>
            <div v-if="current.notes.length" class="review__notes">
              <h3>The drafter was unsure</h3>
              <ul>
                <li v-for="n in current.notes" :key="n">{{ n }}</li>
              </ul>
            </div>
            <p class="review__question">Is this right?</p>
          </template>

          <div class="review__answers" role="group" aria-label="Your answer">
            <button type="button" class="review__answer" :aria-pressed="chosen === 'looks-right'" @click="answer('looks-right')">
              Looks right <kbd>1</kbd>
            </button>
            <button type="button" class="review__answer" :aria-pressed="chosen === 'something-wrong'" @click="chooseWrong">
              Something is wrong <kbd>2</kbd>
            </button>
            <button type="button" class="review__answer" :aria-pressed="chosen === 'not-sure'" @click="answer('not-sure')">
              Not sure <kbd>3</kbd>
            </button>
          </div>

          <form v-if="writing" class="review__wrong" @submit.prevent="answer('something-wrong')">
            <label for="review-wrong">What is wrong?</label>
            <textarea id="review-wrong" ref="wrongBox" v-model="draft" rows="4" />
            <button type="submit" class="review__save" :disabled="saving">Save and go to the next</button>
          </form>

          <p v-if="saved && !writing" class="review__saved">
            Your answer: <strong>{{ choiceLabel[saved.answer] }}</strong><template v-if="saved.text">: “{{ saved.text }}”</template>
          </p>

          <div class="review__navs">
            <button type="button" class="review__nav" :disabled="index === 0" @click="go(index - 1)">Previous <kbd>←</kbd></button>
            <button type="button" class="review__nav" @click="go(index + 1)">Skip for now <kbd>→</kbd></button>
          </div>
        </template>

        <p class="review__status" role="status">{{ status }}</p>

        <details v-if="doc" class="review__all">
          <summary>All routes and other things</summary>
          <h3>Routes</h3>
          <ol class="review__list">
            <li v-for="(s, i) in routeSteps" :key="s.id">
              <button type="button" :aria-current="i === index ? 'step' : undefined" @click="go(i)">
                <span class="review__list-name">{{ s.label }}</span>
                <span class="review__muted">{{ answerOf(s) ? choiceLabel[answerOf(s)!.answer] : 'Not answered' }}</span>
              </button>
            </li>
          </ol>
          <h3>Other things</h3>
          <ol class="review__list">
            <li v-for="(s, i) in itemSteps" :key="s.id">
              <button type="button" :aria-current="routeSteps.length + i === index ? 'step' : undefined" @click="go(routeSteps.length + i)">
                <span class="review__list-name">{{ s.title }}</span>
                <span class="review__muted">{{ answerOf(s) ? choiceLabel[answerOf(s)!.answer] : 'Not answered' }}</span>
              </button>
            </li>
          </ol>
        </details>
      </section>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'
import type { DatasetRoute, RouteMode } from '~~/shared/types/dataset'
import type { MapBox, MapDocument, MapSegment } from '~~/shared/types/map-document'
import type { ReviewAnswer, ReviewAnswerChoice, ReviewAnswers } from '~~/modules/dev-review/review-answers'
import MapRenderer from '~/components/MapRenderer.vue'
import { usePanZoom } from '~/composables/usePanZoom'
import { useDataset } from '~/composables/useDataset'
import { badgeTextColour } from '~~/shared/utils/badge-contrast'
import knownFaults from '~~/data/known-integrity-faults.json'
import reviewNotes from '~~/data/map-review-notes.json'
import { definePageMeta, useHead } from '#imports'

type Notes = { segments: Record<string, string>, places: Record<string, string>, routeBadges: Record<string, string>, symbols: Record<string, string> }

interface RouteStep {
  list: 'routes'
  id: string
  label: string
  route: DatasetRoute
  operator: string
  places: { slug: string, title: string, onMap: boolean }[]
  onMap: string
  notes: string[]
  /** Comes first: the drafter left a note, the line has a gap, or there is no line. */
  first: boolean
  highlight: { segments: string[], places: string[], routes: string[] }
  area: MapBox | null
}

interface ItemStep {
  list: 'items'
  id: string
  title: string
  kindLabel: string
  what: string
  notes: string[]
  highlight: { segments: string[], places: string[], routes: string[] }
  outlineSegments: MapSegment[]
  ring: { x: number, y: number, r: number } | null
  area: MapBox | null
}

type Step = RouteStep | ItemStep

const dataset = useDataset().value
const notes = reviewNotes as Notes

const modeLabel: Record<RouteMode, string> = { bus: 'Bus', ferry: 'Ferry', carFerry: 'Car ferry', flight: 'Flight' }
const symbolName: Record<MapDocument['symbols'][number]['kind'], string> = { ferry: 'ferry', carFerry: 'car ferry', airport: 'airport', oneWay: 'one-way arrow' }
const choiceLabel: Record<ReviewAnswerChoice, string> = { 'looks-right': 'Looks right', 'something-wrong': 'Something is wrong', 'not-sure': 'Not sure' }

const decode = (s: string) => s
  .replace(/&#(\d+);/g, (_, n) => String.fromCodePoint(Number(n)))
  .replace(/&amp;/g, '&').replace(/&quot;/g, '"').replace(/&#039;/g, '\'')

const doc = ref<MapDocument>()
const answers = ref<ReviewAnswers>({ routes: {}, items: {} })
const loadError = ref('')
const status = ref('')
const saving = ref(false)
const index = ref(0)
const writing = ref(false)
const draft = ref('')
const heading = ref<HTMLElement | null>(null)
const panel = ref<HTMLElement | null>(null)
const wrongBox = ref<HTMLTextAreaElement | null>(null)

// ---- Geometry

/** Bounding box of the numbers in SVG path data written with absolute coordinates. */
function pathBox(d: string): MapBox | null {
  const n = (d.match(/-?\d*\.?\d+(?:e-?\d+)?/gi) ?? []).map(Number)
  if (n.length < 2) return null
  const xs = n.filter((_, i) => i % 2 === 0)
  const ys = n.filter((_, i) => i % 2 === 1)
  const x = Math.min(...xs)
  const y = Math.min(...ys)
  return { x, y, width: Math.max(...xs) - x, height: Math.max(...ys) - y }
}

function union(boxes: MapBox[]): MapBox | null {
  if (!boxes.length) return null
  const x = Math.min(...boxes.map(b => b.x))
  const y = Math.min(...boxes.map(b => b.y))
  return { x, y, width: Math.max(...boxes.map(b => b.x + b.width)) - x, height: Math.max(...boxes.map(b => b.y + b.height)) - y }
}

const around = (p: { x: number, y: number }, r: number): MapBox => ({ x: p.x - r, y: p.y - r, width: r * 2, height: r * 2 })

/**
 * For each route, whether its segments fall apart into more than one piece.
 * Two segments join when an end of one lies on the other, within a few
 * drawing units. Measured on the drawn paths, so it needs the browser.
 */
function routesWithGaps(d: MapDocument): Set<string> {
  const TOUCH = 6
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.style.cssText = 'position:absolute;width:0;height:0;visibility:hidden'
  document.body.appendChild(svg)
  const shapes = new Map<string, { ends: DOMPoint[], points: DOMPoint[] }>()
  for (const s of d.segments) {
    const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
    path.setAttribute('d', s.geometry)
    svg.appendChild(path)
    const length = path.getTotalLength()
    const count = Math.min(600, Math.max(2, Math.ceil(length / 3)))
    const points = Array.from({ length: count + 1 }, (_, i) => path.getPointAtLength((length * i) / count))
    shapes.set(s.id, { ends: [points[0]!, points[points.length - 1]!], points })
  }
  svg.remove()
  const touches = (a: string, b: string) => {
    const A = shapes.get(a)!
    const B = shapes.get(b)!
    const near = (ends: DOMPoint[], points: DOMPoint[]) => ends.some(e => points.some(p => Math.hypot(p.x - e.x, p.y - e.y) <= TOUCH))
    return near(A.ends, B.points) || near(B.ends, A.points)
  }
  const gaps = new Set<string>()
  for (const route of dataset.routes) {
    const ids = d.segments.filter(s => s.routes.includes(route.slug)).map(s => s.id)
    if (ids.length < 2) continue
    const reached = new Set([ids[0]!])
    const queue = [ids[0]!]
    while (queue.length) {
      const at = queue.shift()!
      for (const other of ids) {
        if (!reached.has(other) && touches(at, other)) {
          reached.add(other)
          queue.push(other)
        }
      }
    }
    if (reached.size < ids.length) gaps.add(route.slug)
  }
  return gaps
}

// ---- Steps

const placeTitle = new Map(dataset.places.map(p => [p.slug, decode(p.title)]))
const operatorTitle = new Map(dataset.operators.map(o => [o.slug, decode(o.title)]))
/** By route number, numbers compared as numbers; routes with no number last. */
const byNumber = (a: DatasetRoute, b: DatasetRoute) =>
  Number(!a.number) - Number(!b.number) || a.number.localeCompare(b.number, 'en', { numeric: true }) || a.slug.localeCompare(b.slug)
const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`

const gaps = ref(new Set<string>())

const routeSteps = computed<RouteStep[]>(() => {
  const d = doc.value
  if (!d) return []
  const placesOnMap = new Map(d.places.filter(p => p.slug).map(p => [p.slug, p]))
  const steps = [...dataset.routes].sort(byNumber).map((route): RouteStep => {
    const segments = d.segments.filter(s => s.routes.includes(route.slug))
    const symbolIndexes = d.symbols.flatMap((s, i) => (s.route === route.slug ? [i] : []))
    const badgeIndexes = d.routeBadges.flatMap((b, i) => (b.route === route.slug ? [i] : []))
    const gap = gaps.value.has(route.slug)

    const routeNotes = [
      ...segments.map(s => notes.segments[s.id]),
      ...badgeIndexes.map(i => notes.routeBadges[i]),
      ...symbolIndexes.map(i => notes.symbols[i]),
      ...Object.entries(notes.segments).filter(([id, n]) => !segments.some(s => s.id === id) && n.includes(route.slug)).map(([, n]) => n),
    ].filter((n): n is string => !!n)

    let onMap: string
    if (segments.length) {
      onMap = gap
        ? `A line, in separate pieces: there is a gap in it (${count(segments.length, 'stretch', 'stretches')} of line).`
        : `A line (${count(segments.length, 'stretch', 'stretches')} of line).`
    }
    else if (symbolIndexes.length) {
      onMap = `No line, only ${symbolIndexes.length === 1 ? 'a symbol' : `${symbolIndexes.length} symbols`} (${[...new Set(symbolIndexes.map(i => symbolName[d.symbols[i]!.kind]))].join(', ')}).`
    }
    else {
      onMap = 'Nothing: the route is not drawn on the map.'
    }
    if (badgeIndexes.length) onMap += ` Its number is shown in ${count(badgeIndexes.length, 'badge', 'badges')}.`

    const places = route.placeSlugs.map(slug => ({ slug, title: placeTitle.get(slug) ?? slug, onMap: placesOnMap.has(slug) }))
    const area = union([
      ...segments.map(s => pathBox(s.geometry)).filter((b): b is MapBox => b !== null),
      ...symbolIndexes.map(i => around(d.symbols[i]!.position, 12)),
      ...badgeIndexes.map(i => around(d.routeBadges[i]!.position, 12)),
      ...places.filter(p => p.onMap).map(p => {
        const place = placesOnMap.get(p.slug)!
        return around(place.symbol?.position ?? place.label.position, 8)
      }),
    ])

    return {
      list: 'routes',
      id: route.slug,
      label: `${route.number ? `${route.number} ` : ''}${decode(route.start)} – ${decode(route.end)}`,
      route,
      operator: operatorTitle.get(route.operatorSlug) ?? '',
      places,
      onMap,
      notes: [...new Set(routeNotes)],
      first: routeNotes.length > 0 || gap || segments.length === 0,
      highlight: { segments: segments.map(s => s.id), places: places.filter(p => p.onMap).map(p => p.slug), routes: [route.slug] },
      area,
    }
  })
  // Routes that read the same in the list are told apart by operator.
  const labels = steps.map(s => s.label)
  steps.forEach((step, i) => {
    if (step.operator && labels.some((l, j) => j !== i && l === labels[i])) step.label += ` (${step.operator})`
  })
  return [...steps.filter(s => s.first), ...steps.filter(s => !s.first)]
})

const noItemHighlight = { segments: [], places: [], routes: [] }

const itemSteps = computed<ItemStep[]>(() => {
  const d = doc.value
  if (!d) return []
  const items: ItemStep[] = []

  for (const p of d.places) {
    const at = p.symbol?.position ?? p.label.position
    const text = p.label.text.replace(/\n/g, ' ')
    if (!p.slug) {
      items.push({
        list: 'items',
        id: `label:${text}`,
        title: `The label “${text}”`,
        kindLabel: 'Place label',
        what: `The label “${text}” on the map is not matched to any place in the data.`,
        notes: (knownFaults as { subject: string, reason: string }[]).filter(f => f.subject === text).map(f => f.reason),
        highlight: noItemHighlight,
        outlineSegments: [],
        ring: { ...at, r: 14 },
        area: around(at, 70),
      })
    }
    else if (notes.places[p.slug]) {
      const title = placeTitle.get(p.slug) ?? p.slug
      const routesThere = dataset.routes.filter(r => r.placeSlugs.includes(p.slug)).sort(byNumber)
      items.push({
        list: 'items',
        id: `place:${p.slug}`,
        title: text ? `The label “${text}”, matched to ${title}` : `An unlabelled mark, matched to ${title}`,
        kindLabel: 'Place label',
        what: `${text ? `The label “${text}”` : 'This unlabelled mark'} on the map is matched to the place “${title}”. `
          + (routesThere.length
            ? `Routes listed there: ${routesThere.map(r => `${r.number ? `${r.number} ` : ''}${decode(r.start)} – ${decode(r.end)}`).join('; ')}.`
            : 'No route lists it.'),
        notes: [notes.places[p.slug]!],
        highlight: { segments: [], places: [p.slug], routes: [] },
        outlineSegments: [],
        // The map already rings a highlighted place; a second ring read as two links.
        ring: null,
        area: around(at, 70),
      })
    }
  }

  d.routeBadges.forEach((b, i) => {
    if (b.route) return
    items.push({
      list: 'items',
      id: `badge:${b.text}@${Math.round(b.position.x)},${Math.round(b.position.y)}`,
      title: `The badge “${b.text}”`,
      kindLabel: 'Route badge',
      what: `The badge “${b.text}” on the map is not linked to any route in the data.`,
      notes: notes.routeBadges[i] ? [notes.routeBadges[i]!] : [],
      highlight: noItemHighlight,
      outlineSegments: [],
      ring: { ...b.position, r: Math.max(b.width, b.height) / 2 + 6 },
      area: around(b.position, 70),
    })
  })

  for (const s of d.segments) {
    if (s.routes.length) continue
    items.push({
      list: 'items',
      id: s.id,
      title: `A line with no route (${s.id})`,
      kindLabel: 'Line on the map',
      what: 'This line on the map carries no route in the data. It is outlined with a dashed line.',
      notes: notes.segments[s.id] ? [notes.segments[s.id]!] : [],
      highlight: { segments: [s.id], places: [], routes: [] },
      outlineSegments: [s],
      ring: null,
      area: pathBox(s.geometry),
    })
  }
  // Items that read the same, such as three "50" badges, are numbered.
  const titles = items.map(i => i.title)
  items.forEach((item, i) => {
    const same = titles.flatMap((t, j) => (t === titles[i] ? [j] : []))
    if (same.length > 1) item.title += ` (${same.indexOf(i) + 1} of ${same.length})`
  })
  return items
})

const steps = computed<Step[]>(() => [...routeSteps.value, ...itemSteps.value])
const current = computed<Step | undefined>(() => steps.value[index.value])
const answerOf = (s: Step): ReviewAnswer | undefined => answers.value[s.list][s.id]
const saved = computed(() => (current.value ? answerOf(current.value) : undefined))
const chosen = computed(() => (writing.value ? 'something-wrong' : saved.value?.answer))
const answeredRoutes = computed(() => routeSteps.value.filter(s => answerOf(s)).length)
const answeredItems = computed(() => itemSteps.value.filter(s => answerOf(s)).length)

const highlight = computed(() => current.value?.highlight ?? noItemHighlight)

// ---- Map

// The box is the document's, known once it has loaded; pan and zoom read it lazily.
const box: MapBox = { x: 0, y: 0, width: 1, height: 1 }
const viewport = ref<HTMLElement | null>(null)
const { view, zoomIn, zoomOut, showWholeMap, showArea, isWholeMap, isMaxZoom } = usePanZoom(viewport, box, {
  start: () => ({ center: { x: box.x + box.width / 2, y: box.y + box.height / 2 }, zoom: 1 }),
  onStart: () => fitCurrent(),
})

function fitCurrent() {
  const area = current.value?.area
  if (area) showArea(area, 0.12)
  else showWholeMap()
}

// ---- Answering

let queue: Promise<unknown> = Promise.resolve()

function save(step: Step, choice: ReviewAnswerChoice, text: string) {
  saving.value = true
  status.value = 'Saving…'
  queue = queue.then(async () => {
    try {
      answers.value = await $fetch<ReviewAnswers>('/api/dev/review-answers', { method: 'POST', body: { list: step.list, id: step.id, answer: choice, text } })
      status.value = `Saved: ${choiceLabel[choice]}.`
    }
    catch (e) {
      status.value = `Not saved, please try again: ${(e as Error).message}`
    }
    finally {
      saving.value = false
    }
  })
  return queue
}

async function answer(choice: ReviewAnswerChoice) {
  const step = current.value
  if (!step) return
  const text = choice === 'something-wrong' ? draft.value : ''
  await save(step, choice, text)
  if (answerOf(step)?.answer === choice) go(index.value + 1)
}

async function chooseWrong() {
  writing.value = true
  draft.value = saved.value?.answer === 'something-wrong' ? saved.value.text : ''
  await nextTick()
  wrongBox.value?.focus()
}

async function go(to: number) {
  index.value = Math.max(0, Math.min(steps.value.length, to))
  writing.value = false
  draft.value = ''
  await nextTick()
  // Each step starts at its top; in a narrow window the page keeps its place.
  if (panel.value) panel.value.scrollTop = 0
  heading.value?.focus({ preventScroll: true })
}

function onKey(e: KeyboardEvent) {
  if (!doc.value || e.metaKey || e.ctrlKey || e.altKey) return
  const target = e.target as HTMLElement
  if (target instanceof HTMLTextAreaElement || target instanceof HTMLInputElement || viewport.value?.contains(target)) return
  if (e.key === '1' && current.value) answer('looks-right')
  else if (e.key === '2' && current.value) {
    e.preventDefault()
    chooseWrong()
  }
  else if (e.key === '3' && current.value) answer('not-sure')
  else if (e.key === 'ArrowLeft' && index.value > 0) go(index.value - 1)
  else if (e.key === 'ArrowRight' && current.value) go(index.value + 1)
}

// Keeps the map on the current step when the list it belongs to reorders (gaps are measured after load).
watch(() => current.value?.id, () => fitCurrent())

onMounted(async () => {
  window.addEventListener('keydown', onKey)
  try {
    const [loaded, savedAnswers] = await Promise.all([
      $fetch<MapDocument>('/api/dev/map-document'),
      $fetch<ReviewAnswers>('/api/dev/review-answers'),
    ])
    Object.assign(box, loaded.box)
    answers.value = savedAnswers
    gaps.value = routesWithGaps(loaded)
    doc.value = loaded
    // Open at the first step not yet answered.
    const open = steps.value.findIndex(s => !answerOf(s))
    index.value = open === -1 ? steps.value.length : open
  }
  catch (e) {
    loadError.value = `Could not load the map or the answers: ${(e as Error).message}`
  }
})
onBeforeUnmount(() => window.removeEventListener('keydown', onKey))

definePageMeta({ layout: false })
useHead({ title: 'Route review (development)' })
</script>

<style scoped>
.review {
  display: flex;
  flex-direction: column;
  height: 100vh;
  height: 100dvh;
  background: var(--color-canvas);
  color: var(--color-text);
}

.review__top {
  padding: var(--space-3) var(--space-5);
  background: var(--color-surface);
  border-bottom: 1px solid var(--color-border);
}

.review__title {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  gap: var(--space-2) var(--space-5);
}

.review__title h1 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: var(--weight-bold);
  line-height: var(--leading-tight);
}

.review__link {
  font-size: var(--text-sm);
  text-decoration: underline;
}

.review__intro {
  max-width: 120ch;
  margin: var(--space-2) 0 0;
  color: var(--color-text-secondary);
  line-height: var(--leading-snug);
}

.review__progress {
  margin: 0;
  font-size: var(--text-sm);
}

.review__loading {
  margin: 0;
}

.review__body {
  flex: 1;
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(22rem, 28rem);
  min-height: 0;
}

.review__map {
  display: flex;
  flex-direction: column;
  min-width: 0;
  min-height: 0;
}

.review__viewport {
  position: relative;
  flex: 1;
  min-height: 0;
  overflow: hidden;
  background: var(--color-canvas);
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  cursor: grab;
  /* As on the public map (spec, "Selection on the map"). */
  --dim-lines: 0.2;
  --dim-marks: 0.4;
}

.review__viewport:active {
  cursor: grabbing;
}

.review__viewport:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: -2px;
}

.review__drawing {
  position: absolute;
  inset: 0;
  width: 100%;
  height: 100%;
}

.review__overlay {
  pointer-events: none;
}

.review__drawing :deep([data-highlight]) {
  transition: opacity var(--duration-fast) var(--ease-standard);
}

.review__drawing :deep([data-kind='segment'][data-highlight='off']) {
  opacity: var(--dim-lines);
}

.review__drawing :deep(:is([data-kind='place'], [data-kind='badge'], [data-kind='symbol'])[data-highlight='off']) {
  opacity: var(--dim-marks);
}

.review__mapbar {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  padding: var(--space-2) var(--space-4);
  background: var(--color-surface);
  border-top: 1px solid var(--color-border);
}

.review__tool,
.review__nav {
  min-height: 2.75rem;
  padding: var(--space-2) var(--space-4);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
}

.review__tool:hover:not(:disabled),
.review__nav:hover:not(:disabled) {
  background: var(--color-surface-hover);
}

.review__tool:disabled,
.review__nav:disabled {
  color: var(--color-text-muted);
  border-color: var(--color-border);
}

.review__panel {
  overflow-y: auto;
  padding: var(--space-5);
  background: var(--color-surface);
  border-left: 1px solid var(--color-border);
}

.review__part {
  margin: 0 0 var(--space-2);
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}

.review__heading {
  margin: 0;
  font-size: var(--text-2xl);
  font-weight: var(--weight-bold);
  line-height: var(--leading-tight);
  overflow-wrap: anywhere;
}

.review__heading:focus {
  outline: none;
}

.review__heading:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 4px;
}

.review__heading--route {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-3);
}

.review__badge {
  flex: none;
  min-width: 3.5rem;
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius-sm);
  box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.2);
  font-size: var(--text-xl);
  line-height: var(--leading-tight);
  text-align: center;
  white-space: nowrap;
}

.review__meta {
  margin: var(--space-2) 0 0;
  color: var(--color-text-secondary);
  font-size: var(--text-lg);
}

.review__facts {
  margin: var(--space-4) 0 0;
}

.review__facts dt {
  margin-top: var(--space-4);
  font-weight: var(--weight-semibold);
}

.review__facts dd {
  margin: var(--space-1) 0 0;
}

.review__places {
  margin: 0;
  padding-left: var(--space-5);
  list-style: disc;
}

.review__muted {
  color: var(--color-text-muted);
}

.review__notes {
  margin-top: var(--space-5);
  padding: var(--space-3) var(--space-4);
  border-left: 4px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: var(--color-surface-subtle);
}

.review__notes h3 {
  margin: 0;
  font-size: var(--text-base);
  font-weight: var(--weight-semibold);
}

.review__notes ul {
  margin: var(--space-2) 0 0;
  padding-left: var(--space-4);
  list-style: disc;
  line-height: var(--leading-snug);
}

.review__notes li + li {
  margin-top: var(--space-2);
}

.review__question {
  margin: var(--space-4) 0 0;
  font-size: var(--text-lg);
  font-weight: var(--weight-semibold);
  line-height: var(--leading-snug);
}

.review__answers {
  display: grid;
  gap: var(--space-2);
  margin-top: var(--space-3);
}

.review__answer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  min-height: 3.5rem;
  padding: var(--space-3) var(--space-4);
  border: 2px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  font-size: var(--text-lg);
  font-weight: var(--weight-semibold);
  text-align: left;
  transition: background-color var(--duration-fast) var(--ease-standard);
}

.review__answer:hover {
  background: var(--color-surface-hover);
}

.review__answer[aria-pressed='true'] {
  border-color: var(--color-action);
  background: var(--color-action);
  color: var(--color-on-action);
}

kbd {
  padding: 0 var(--space-1);
  border: 1px solid currentColor;
  border-radius: var(--radius-sm);
  font-family: var(--font-sans);
  font-size: var(--text-xs);
  font-weight: var(--weight-regular);
  opacity: 0.7;
}

.review__wrong {
  display: grid;
  gap: var(--space-2);
  margin-top: var(--space-4);
}

.review__wrong label {
  font-weight: var(--weight-semibold);
}

.review__wrong textarea {
  width: 100%;
  padding: var(--space-2) var(--space-3);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  font: inherit;
  resize: vertical;
}

.review__save {
  justify-self: start;
  min-height: 2.75rem;
  padding: var(--space-2) var(--space-5);
  border-radius: var(--radius-md);
  background: var(--color-action);
  color: var(--color-on-action);
  font-weight: var(--weight-semibold);
}

.review__save:hover:not(:disabled) {
  background: var(--color-action-hover);
}

.review__saved {
  margin: var(--space-4) 0 0;
  color: var(--color-text-secondary);
  overflow-wrap: anywhere;
}

.review__navs {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: var(--space-2);
  margin-top: var(--space-5);
}

.review__status {
  min-height: 1.5em;
  margin: var(--space-3) 0 0;
  color: var(--color-text-muted);
  font-size: var(--text-sm);
}

.review__all {
  margin-top: var(--space-5);
  padding-top: var(--space-4);
  border-top: 1px solid var(--color-border);
}

.review__all summary {
  cursor: pointer;
  font-weight: var(--weight-semibold);
}

.review__all h3 {
  margin: var(--space-4) 0 var(--space-1);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  color: var(--color-text-muted);
}

.review__list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.review__list button {
  display: flex;
  justify-content: space-between;
  gap: var(--space-3);
  width: 100%;
  padding: var(--space-1) var(--space-2);
  border-radius: var(--radius-sm);
  font-size: var(--text-sm);
  text-align: left;
}

.review__list button:hover,
.review__list button[aria-current='step'] {
  background: var(--color-surface-hover);
}

.review__list-name {
  min-width: 0;
  overflow-wrap: anywhere;
}

.review__list .review__muted {
  flex: none;
}

/* A narrow window: the map above, the questions below, and the page scrolls. */
@media (max-width: 899.98px) {
  .review {
    height: auto;
    min-height: 100vh;
  }

  .review__top {
    padding: var(--space-3) var(--space-4);
  }

  .review__body {
    display: block;
  }

  .review__map {
    height: 55vh;
  }

  .review__panel {
    overflow: visible;
    padding: var(--space-4);
    border-left: none;
  }
}
</style>
