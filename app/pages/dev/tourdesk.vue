<!--
  Development only: the TourDesk review (spec, "Proposals and review"). Arnór
  goes through the agent's proposals: each route's tickets, the tours picked
  for places, regions and the whole site, shown as the cards the site shows,
  and each place's proposed point, low and medium confidence first, with a
  link to it on OpenStreetMap. One click keeps or drops a proposal; he can
  correct a point and add a ticket id.

  Each choice is saved as it is made through `/api/dev/tourdesk-proposals`
  (modules/dev-tourdesk) into `wordpress/publictransport/data/`, so the files
  are the progress: a later visit starts where he stopped. Cards come from
  `/api/dev/tourdesk-cards`, which asks TourDesk on the dev server. Pages under
  /dev are removed from production builds in nuxt.config.ts.
-->
<template>
  <div class="td">
    <header class="td-top">
      <div class="td-top__row">
        <h1>TourDesk review</h1>
        <p v-if="data" class="td-left" role="status">
          <strong>{{ leftTickets + leftPoints }} left</strong>:
          {{ leftTickets }} of {{ allTickets }} tickets and tours, {{ leftPoints }} of {{ allPoints }} places
        </p>
        <button v-if="data" type="button" class="td-button td-button--primary" :disabled="leftTickets + leftPoints === 0" @click="goToNext">
          Next to decide
        </button>
        <label v-if="data" class="td-check">
          <input v-model="hideDone" type="checkbox">
          Hide decided
        </label>
      </div>
      <nav v-if="data" aria-label="Sections" class="td-nav">
        <a v-for="s in sections" :key="s.id" :href="`#${s.id}`">{{ s.label }} <span class="td-muted">({{ s.left }} left)</span></a>
      </nav>
      <p class="td-saved" role="status" aria-live="polite">{{ message }}</p>
    </header>

    <main class="td-main">
      <p v-if="!data" role="status">{{ loadError || 'Loading the proposals…' }}</p>
      <template v-else>
        <p class="td-intro">
          Keep or drop each proposal; each choice is saved at once, and you can change it later.
          Nothing here reaches the website until the approved data is copied to WordPress.
          <span v-if="cardsError"> The cards could not be loaded ({{ cardsError }}); the proposals below still work.</span>
        </p>

        <section v-for="s in ticketSections" :id="s.id" :key="s.id" class="td-section" :aria-labelledby="`${s.id}-h`">
          <h2 :id="`${s.id}-h`">{{ s.label }}</h2>
          <p class="td-muted">{{ s.hint }}</p>
          <template v-for="g in s.groups" :key="g.list + g.key">
            <article v-if="!hideDone || groupLeft(g) > 0 || !g.tickets.length" class="td-group" :aria-labelledby="`g-${g.list}-${g.key}`">
              <h3 :id="`g-${g.list}-${g.key}`" class="td-group__name">
                {{ g.name }}
                <a v-if="g.href" :href="g.href" target="_blank" rel="noopener" class="td-small">on the map<span class="sr-only"> (opens in a new tab)</span></a>
              </h3>
              <p v-if="g.found === false && g.searched" class="td-note">
                No tickets found. Searched: {{ g.searched }}
              </p>
              <div class="td-group__body">
                <div class="td-preview">
                  <TourCards
                    v-if="cardsLoading || previewCards(g).length"
                    :id="`p-${g.list}-${g.key}`"
                    :heading="g.list === 'routes' ? 'Tickets, as the panel shows them' : 'Tours, as the panel shows them'"
                    :cards="previewCards(g)"
                    :kind="g.list === 'routes' ? 'ticket' : 'tour'"
                    :context="g.list === 'routes' ? 'route' : 'place'"
                    :slug="g.key"
                    :loading="cardsLoading"
                  />
                  <p v-else class="td-muted">No cards to show.</p>
                </div>
                <div class="td-decide">
                  <ol class="td-list">
                    <template v-for="t in g.tickets" :key="t.id">
                      <li v-if="!hideDone || t.status === 'proposed'" class="td-item" :data-undecided="t.status === 'proposed' || undefined">
                        <p class="td-item__title">{{ t.title }}</p>
                        <p class="td-small td-muted">{{ t.vendor }} · {{ t.id }}</p>
                        <p class="td-small">{{ t.reason }}</p>
                        <p v-if="!cardsLoading && !cardsError && !cards[t.id]" class="td-small td-warn">TourDesk does not return this id now.</p>
                        <Choice :status="t.status" :label="t.title" :busy="busy === `${g.list}/${g.key}/${t.id}`" @choose="status => chooseTicket(g, t, status)" />
                      </li>
                    </template>
                  </ol>
                  <form class="td-add" @submit.prevent="addTicket(g)">
                    <label :for="`add-${g.list}-${g.key}`" class="td-small">Add a TourDesk id</label>
                    <div class="td-add__row">
                      <input :id="`add-${g.list}-${g.key}`" v-model="drafts[`${g.list}/${g.key}`]" class="td-input" placeholder="15501-1" autocomplete="off" spellcheck="false" :aria-describedby="addErrors[`${g.list}/${g.key}`] ? `add-${g.list}-${g.key}-e` : undefined">
                      <button type="submit" class="td-button" :disabled="busy === `${g.list}/${g.key}/add`">Add</button>
                    </div>
                    <p v-if="addErrors[`${g.list}/${g.key}`]" :id="`add-${g.list}-${g.key}-e`" class="td-small td-warn">{{ addErrors[`${g.list}/${g.key}`] }}</p>
                  </form>
                </div>
              </div>
            </article>
          </template>
        </section>

        <section id="places-points" class="td-section" aria-labelledby="places-points-h">
          <h2 id="places-points-h">Place coordinates</h2>
          <p class="td-muted">Low and medium confidence first. To correct a point, paste "latitude, longitude" into its box and keep it.</p>
          <ol class="td-list">
            <template v-for="p in points" :key="p.slug">
              <li v-if="!hideDone || p.status === 'proposed'" class="td-item td-point" :data-undecided="p.status === 'proposed' || undefined">
                <p class="td-item__title">
                  {{ p.title }} <span class="td-muted td-small">{{ p.slug }}</span>
                  <span class="td-badge" :class="`td-badge--${p.confidence}`">{{ p.confidence }}</span>
                </p>
                <p v-if="p.note" class="td-small">{{ p.note }}</p>
                <p class="td-small td-muted">{{ p.source }}</p>
                <div class="td-add__row">
                  <label :for="`pt-${p.slug}`" class="sr-only">Point for {{ p.title }}, latitude and longitude</label>
                  <input :id="`pt-${p.slug}`" v-model="pointDrafts[p.slug]" class="td-input td-input--point" autocomplete="off" spellcheck="false" :aria-invalid="!parsePoint(pointDrafts[p.slug]) || undefined">
                  <a :href="osmLink(p)" target="_blank" rel="noopener" class="td-small">Open in OpenStreetMap<span class="sr-only"> (new tab)</span></a>
                  <span v-if="isCorrected(p)" class="td-small td-warn">Changed, not saved until kept</span>
                </div>
                <Choice :status="p.status" :label="p.title" :busy="busy === `point/${p.slug}`" @choose="status => choosePoint(p, status)" />
              </li>
            </template>
          </ol>
        </section>
      </template>
    </main>
  </div>
</template>

<script setup lang="ts">
import { computed, defineComponent, h, onMounted, ref, watch } from 'vue'
import type { PickList, ProposalStatus, ProposedCoordinate, ProposedTicket, TourdeskProposals } from '~~/modules/dev-tourdesk/proposals'
import type { TourCard } from '~~/shared/utils/tour-cards'
import TourCards from '~/components/TourCards.vue'
import { useDataset } from '~/composables/useDataset'
import { definePageMeta, useHead } from '#imports'

interface Group {
  list: PickList
  key: string
  name: string
  href: string | null
  tickets: ProposedTicket[]
  searched?: string
  found?: boolean
}

type Point = ProposedCoordinate & { slug: string }

/** Keep and drop, pressed to show the saved choice. */
const Choice = defineComponent({
  props: { status: { type: String, required: true }, label: { type: String, required: true }, busy: Boolean },
  emits: ['choose'],
  setup(props, { emit }) {
    const button = (status: 'approved' | 'rejected', text: string) => h('button', {
      'type': 'button',
      'class': ['td-button', `td-button--${status}`],
      'aria-pressed': String(props.status === status),
      'aria-label': `${text}: ${props.label}`,
      'disabled': props.busy,
      'onClick': () => emit('choose', status),
    }, text)
    return () => h('div', { class: 'td-choice' }, [
      button('approved', 'Keep'),
      button('rejected', 'Drop'),
      h('span', { class: 'td-small td-muted' }, props.status === 'approved' ? 'Kept' : props.status === 'rejected' ? 'Dropped' : 'Not decided'),
    ])
  },
})

const dataset = useDataset().value
const data = ref<TourdeskProposals>()
const loadError = ref('')
const cards = ref<Record<string, TourCard>>({})
const cardsLoading = ref(true)
const cardsError = ref('')
const message = ref('')
const busy = ref('')
const drafts = ref<Record<string, string>>({})
const addErrors = ref<Record<string, string>>({})
const pointDrafts = ref<Record<string, string>>({})
const hideDone = ref(false)

const routeName = new Map(dataset.routes.map(r => [r.slug, r.title]))
const placeName = new Map(dataset.places.map(p => [p.slug, p.title]))
const regionName = new Map(dataset.regions.map(r => [r.slug, r.name]))

const groups = computed(() => {
  const picks = data.value?.picks
  if (!picks) return { routes: [], places: [], regions: [], site: [] } as Record<PickList, Group[]>
  return {
    routes: Object.entries(picks.routes).map(([key, r]): Group => ({ list: 'routes', key, name: routeName.get(key) ?? key, href: `/route/${key}`, tickets: r.tickets, searched: r.searched, found: r.found })),
    places: Object.entries(picks.places).map(([key, tickets]): Group => ({ list: 'places', key, name: placeName.get(key) ?? key, href: `/place/${key}`, tickets })),
    regions: Object.entries(picks.regions).map(([key, tickets]): Group => ({ list: 'regions', key, name: regionName.get(key) ?? key, href: null, tickets })),
    site: [{ list: 'site', key: 'site', name: 'The whole site', href: null, tickets: picks.site }],
  } as Record<PickList, Group[]>
})

const allGroups = computed(() => [...groups.value.routes, ...groups.value.places, ...groups.value.regions, ...groups.value.site])
const groupLeft = (g: Group) => g.tickets.filter(t => t.status === 'proposed').length

const CONFIDENCE_ORDER = { low: 0, medium: 1, high: 2 }
const points = computed<Point[]>(() => Object.entries(data.value?.coordinates ?? {})
  .map(([slug, c]) => ({ ...c, slug }))
  .sort((a, b) => CONFIDENCE_ORDER[a.confidence] - CONFIDENCE_ORDER[b.confidence] || a.title.localeCompare(b.title, 'is')))

const allTickets = computed(() => allGroups.value.reduce((n, g) => n + g.tickets.length, 0))
const leftTickets = computed(() => allGroups.value.reduce((n, g) => n + groupLeft(g), 0))
const allPoints = computed(() => points.value.length)
const leftPoints = computed(() => points.value.filter(p => p.status === 'proposed').length)

const ticketSections = computed(() => [
  { id: 'routes', label: 'Route tickets', hint: 'Tickets for the journey itself, shown on the route\'s panel. Routes with no tickets found say what was searched.', groups: groups.value.routes },
  { id: 'places', label: 'Places', hint: 'Up to 6 tours picked for each place\'s panel.', groups: groups.value.places },
  { id: 'regions', label: 'Regions', hint: 'Up to 6 tours picked for each region.', groups: groups.value.regions },
  { id: 'site', label: 'Site-wide', hint: 'Up to 6 tours for the whole site.', groups: groups.value.site },
])

const sections = computed(() => [
  ...ticketSections.value.map(s => ({ id: s.id, label: s.label, left: s.groups.reduce((n, g) => n + groupLeft(g), 0) })),
  { id: 'places-points', label: 'Place coordinates', left: leftPoints.value },
])

/** The cards the panel would show: those not dropped, in the list's order. */
const previewCards = (g: Group) => g.tickets.filter(t => t.status !== 'rejected').map(t => cards.value[t.id]).filter((c): c is TourCard => !!c)

const fixed = (n: number) => n.toFixed(5)
const pointText = (p: { lat: number, lng: number }) => `${fixed(p.lat)}, ${fixed(p.lng)}`

/** "64.1, -21.9" (or with a space or semicolon between) as a point, or null. */
function parsePoint(text: string | undefined): { lat: number, lng: number } | null {
  const parts = (text ?? '').trim().split(/\s*[,;\s]\s*/)
  if (parts.length !== 2) return null
  const [lat, lng] = parts.map(Number) as [number, number]
  return Number.isFinite(lat) && Number.isFinite(lng) ? { lat, lng } : null
}

const isCorrected = (p: Point) => {
  const draft = parsePoint(pointDrafts.value[p.slug])
  return !!draft && pointText(draft) !== pointText(p)
}

function osmLink(p: Point) {
  const { lat, lng } = parsePoint(pointDrafts.value[p.slug]) ?? p
  return `https://www.openstreetmap.org/?mlat=${fixed(lat)}&mlon=${fixed(lng)}#map=14/${fixed(lat)}/${fixed(lng)}`
}

const errorText = (e: unknown) => (e as { data?: { statusMessage?: string }, statusMessage?: string }).data?.statusMessage
  ?? (e as { statusMessage?: string }).statusMessage ?? 'the dev server did not answer'

async function save(id: string, body: Record<string, unknown>, done: string) {
  busy.value = id
  try {
    data.value = await $fetch<TourdeskProposals>('/api/dev/tourdesk-proposals', { method: 'POST', body })
    message.value = `Saved: ${done}`
    return true
  }
  catch (e) {
    message.value = `Not saved: ${errorText(e)}`
    return false
  }
  finally {
    busy.value = ''
  }
}

const verb = (status: ProposalStatus) => (status === 'approved' ? 'kept' : 'dropped')

function chooseTicket(g: Group, t: ProposedTicket, status: 'approved' | 'rejected') {
  return save(`${g.list}/${g.key}/${t.id}`, { kind: 'ticket', list: g.list, key: g.key, id: t.id, status }, `${t.title} ${verb(status)} for ${g.name}.`)
}

async function addTicket(g: Group) {
  const slot = `${g.list}/${g.key}`
  const id = (drafts.value[slot] ?? '').trim()
  addErrors.value[slot] = ''
  if (!/^\d+-\d+$/.test(id)) {
    addErrors.value[slot] = 'A TourDesk id looks like 15501-1.'
    return
  }
  busy.value = `${slot}/add`
  try {
    data.value = await $fetch<TourdeskProposals>('/api/dev/tourdesk-proposals', { method: 'POST', body: { kind: 'add', list: g.list, key: g.key, id } })
    drafts.value[slot] = ''
    message.value = `Saved: ${id} added to ${g.name}.`
    await loadCards([id])
  }
  catch (e) {
    addErrors.value[slot] = errorText(e)
  }
  finally {
    busy.value = ''
  }
}

async function choosePoint(p: Point, status: 'approved' | 'rejected') {
  const body: Record<string, unknown> = { kind: 'coordinate', slug: p.slug, status }
  if (status === 'approved' && isCorrected(p)) {
    const point = parsePoint(pointDrafts.value[p.slug])!
    body.lat = point.lat
    body.lng = point.lng
  }
  const corrected = 'lat' in body
  if (await save(`point/${p.slug}`, body, `${p.title}'s point ${corrected ? 'corrected and kept' : verb(status)}.`)) {
    const saved = data.value?.coordinates[p.slug]
    if (saved) pointDrafts.value[p.slug] = pointText(saved)
  }
}

/** Moves to the first proposal not yet decided, in the page's order. */
function goToNext() {
  const item = document.querySelector<HTMLElement>('[data-undecided]')
  const button = item?.querySelector<HTMLButtonElement>('.td-button--approved')
  item?.scrollIntoView({ block: 'center', behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' })
  button?.focus({ preventScroll: true })
}

async function loadCards(ids: string[]) {
  try {
    const answer = await $fetch<{ cards: Record<string, TourCard> }>('/api/dev/tourdesk-cards', { method: 'POST', body: { ids } })
    cards.value = { ...cards.value, ...answer.cards }
  }
  catch (e) {
    cardsError.value = errorText(e)
  }
}

const HIDE_KEY = 'pt-dev-tourdesk-hide-decided'
watch(hideDone, v => localStorage.setItem(HIDE_KEY, v ? '1' : ''))

onMounted(async () => {
  hideDone.value = localStorage.getItem(HIDE_KEY) === '1'
  try {
    data.value = await $fetch<TourdeskProposals>('/api/dev/tourdesk-proposals')
  }
  catch (e) {
    loadError.value = `The proposals could not be read: ${errorText(e)}`
    return
  }
  for (const p of points.value) pointDrafts.value[p.slug] = pointText(p)
  await loadCards([...new Set(allGroups.value.flatMap(g => g.tickets.map(t => t.id)))])
  cardsLoading.value = false
})

definePageMeta({ layout: false })
useHead({ title: 'TourDesk review (development)' })
</script>

<style scoped>
.td {
  min-height: 100vh;
  background: var(--color-canvas);
  color: var(--color-text);
  font-size: var(--text-base);
  line-height: var(--leading-normal);
}

.td-top {
  position: sticky;
  top: 0;
  z-index: 1;
  padding: var(--space-3) var(--space-4) var(--space-2);
  border-bottom: 1px solid var(--color-border);
  background: var(--color-surface);
  box-shadow: var(--shadow-panel);
}

.td-top__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-4);
}

.td-top h1 {
  margin: 0;
  font-size: var(--text-lg);
  font-weight: var(--weight-bold);
}

.td-left {
  margin: 0;
}

.td-nav {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-1) var(--space-4);
  margin-top: var(--space-1);
  font-size: var(--text-sm);
}

.td-nav a {
  color: var(--color-text);
}

.td-saved {
  min-height: 1.4em;
  margin: var(--space-1) 0 0;
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}

.td-main {
  max-width: 1100px;
  margin: 0 auto;
  padding: var(--space-4);
}

.td-intro {
  max-width: var(--measure);
}

.td-section {
  margin-top: var(--space-6);
  scroll-margin-top: 9rem;
}

.td-section h2 {
  margin: 0;
  font-size: var(--text-xl);
  font-weight: var(--weight-bold);
  line-height: var(--leading-tight);
}

.td-group {
  margin-top: var(--space-4);
  padding: var(--space-4);
  border-radius: var(--radius-lg);
  background: var(--color-surface);
  box-shadow: var(--shadow-panel);
}

.td-group__name {
  margin: 0;
  font-size: var(--text-lg);
  font-weight: var(--weight-bold);
  line-height: var(--leading-snug);
}

.td-group__name a {
  margin-left: var(--space-2);
  color: var(--color-text-secondary);
  font-weight: var(--weight-regular);
}

.td-group__body {
  display: grid;
  gap: var(--space-4);
}

@media (min-width: 900px) {
  .td-group__body {
    grid-template-columns: minmax(0, 380px) minmax(0, 1fr);
  }
}

.td-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: var(--space-4) 0 0;
  padding: 0;
  list-style: none;
}

.td-item {
  padding: var(--space-3);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  scroll-margin-top: 9rem;
}

.td-item p {
  margin: 0;
}

.td-item p + p {
  margin-top: var(--space-1);
}

.td-item__title {
  font-weight: var(--weight-semibold);
  line-height: var(--leading-snug);
}

.td-small {
  font-size: var(--text-sm);
}

.td-muted {
  color: var(--color-text-secondary);
}

.td-warn {
  color: var(--color-logo);
}

.td-note {
  margin: var(--space-2) 0 0;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  background: var(--color-surface-subtle);
  font-size: var(--text-sm);
}

.td-badge {
  display: inline-block;
  margin-left: var(--space-1);
  padding: 0 var(--space-2);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-full);
  font-size: var(--text-xs);
  font-weight: var(--weight-semibold);
  vertical-align: middle;
}

.td-badge--low {
  border-color: var(--color-text);
  background: var(--color-text);
  color: var(--color-surface);
}

.td-add {
  margin-top: var(--space-3);
}

.td-add__row {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-3);
  margin-top: var(--space-2);
}

.td-input {
  min-height: 40px;
  padding: 0 var(--space-2);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-sm);
  background: var(--color-surface);
  font: inherit;
  font-family: var(--font-mono);
  font-size: var(--text-sm);
}

.td-input--point {
  width: 15rem;
}

.td-input[aria-invalid] {
  border-color: var(--color-logo);
}

.td-check {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  font-size: var(--text-sm);
}

:deep(.td-choice) {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2);
  margin-top: var(--space-2);
}

.td-button,
:deep(.td-button) {
  min-height: 40px;
  padding: 0 var(--space-4);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-weight: var(--weight-semibold);
  cursor: pointer;
}

.td-button:hover,
:deep(.td-button:hover) {
  background: var(--color-surface-hover);
}

.td-button--primary,
:deep(.td-button[aria-pressed='true']) {
  border-color: var(--color-action);
  background: var(--color-action);
  color: var(--color-on-action);
}

.td-button--primary:hover,
:deep(.td-button[aria-pressed='true']:hover) {
  background: var(--color-action-hover);
}

.td-button:disabled,
:deep(.td-button:disabled) {
  cursor: default;
  opacity: 0.6;
}

.td-button:focus-visible,
:deep(.td-button:focus-visible),
.td a:focus-visible,
.td-input:focus-visible,
.td-check input:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}
</style>
