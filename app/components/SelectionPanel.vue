<!--
  The panel (spec, "Interface decisions"): shows what the selection logic
  says about the selection. Below 840px a bottom sheet with a half and a full
  height, from 840px a 400px side panel; the page places it.

  Props: `panel`, from the selection logic. Emits `close`.
  Exposes `focusHeading()`, which the page calls when a selection opens.
-->
<template>
  <section
    ref="sheet"
    class="panel"
    :class="{ 'panel--full': full, 'panel--dragging': dragHeight !== null }"
    :style="dragHeight !== null ? { height: `${dragHeight}px` } : undefined"
    aria-labelledby="panel-heading"
  >
    <button
      type="button"
      class="panel-handle"
      :aria-label="full ? 'Show less of the panel' : 'Show more of the panel'"
      :aria-expanded="full"
      @click="onHandleClick"
      @pointerdown="onDragStart"
      @pointermove="onDragMove"
      @pointerup="onDragEnd"
      @pointercancel="onDragEnd"
    >
      <span class="panel-grip" aria-hidden="true" />
    </button>

    <NuxtLink v-if="panel.kind === 'operator'" :to="keepFilter('/operators')" class="panel-back">
      <ArrowLeft :size="16" aria-hidden="true" />
      All operators
    </NuxtLink>

    <header class="panel-head">
      <h2 id="panel-heading" ref="heading" tabindex="-1" class="panel-heading">
        <template v-if="panel.kind === 'route'">
          <span
            v-if="panel.number"
            class="route-badge route-badge--heading"
            :style="{ backgroundColor: panel.colour, color: badgeTextColour(panel.colour) }"
          ><span class="sr-only">Route </span>{{ panel.number }}</span>
          {{ panel.start }} – {{ panel.end }}
        </template>
        <template v-else>{{ headingText }}</template>
      </h2>
      <button type="button" class="panel-close" aria-label="Close" @click="emit('close')">
        <X :size="20" aria-hidden="true" />
      </button>
    </header>

    <div class="panel-body">
      <template v-if="panel.kind === 'operator'">
        <div v-if="panel.logo || panel.description || panel.phone || safeUrl(panel.website)" class="operator-details">
          <img v-if="panel.logo" :src="panel.logo" alt="" class="operator-logo">
          <p v-if="panel.description" class="operator-description">{{ panel.description }}</p>
          <ul v-if="panel.phone || safeUrl(panel.website)" class="operator-contact">
            <li v-if="panel.phone">
              <a :href="`tel:${panel.phone.replace(/[^\d+]/g, '')}`" class="operator-contact-link">
                <Phone :size="16" aria-hidden="true" />
                {{ panel.phone }}
              </a>
            </li>
            <li v-if="safeUrl(panel.website)">
              <a :href="safeUrl(panel.website) ?? undefined" target="_blank" rel="noopener" class="operator-contact-link">
                <Globe :size="16" aria-hidden="true" />
                Website<span class="sr-only"> of {{ panel.title }} (opens in a new tab)</span>
                <ExternalLink :size="14" aria-hidden="true" />
              </a>
            </li>
          </ul>
        </div>
        <h3 class="panel-subheading">Routes</h3>
      </template>

      <template v-if="panel.kind === 'route'">
        <p class="route-meta route-meta--panel">
          <span class="route-mode">
            <component :is="modeIcon[panel.mode]" :size="16" aria-hidden="true" />
            {{ modeLabel[panel.mode] }}
          </span>
          <template v-if="panel.oneWay">
            <span aria-hidden="true">·</span>
            <span class="route-mode">
              <ArrowRight :size="16" aria-hidden="true" />
              One-way
            </span>
          </template>
          <template v-if="panel.operator">
            <span aria-hidden="true">·</span>
            <NuxtLink :to="keepFilter(`/operator/${encodeURIComponent(panel.operator.slug)}`)" class="route-operator">{{ panel.operator.title }}</NuxtLink>
          </template>
        </p>
        <div v-if="(safeUrl(panel.bookingUrl) && !bookingReplaced) || safeUrl(panel.operatorWebsite)" class="route-actions">
          <a v-if="safeUrl(panel.bookingUrl) && !bookingReplaced" :href="safeUrl(panel.bookingUrl) ?? undefined" target="_blank" rel="noopener" class="route-book" @click="$track('booking_click', { slug: panel.slug })">
            Book now<span class="sr-only"> (opens in a new tab)</span>
            <ExternalLink :size="14" aria-hidden="true" />
          </a>
          <a v-if="safeUrl(panel.operatorWebsite)" :href="safeUrl(panel.operatorWebsite) ?? undefined" target="_blank" rel="noopener" class="operator-contact-link">
            <Globe :size="16" aria-hidden="true" />
            Website<span class="sr-only"> of {{ panel.operator?.title ?? 'the operator' }} (opens in a new tab)</span>
            <ExternalLink :size="14" aria-hidden="true" />
          </a>
        </div>
        <TourCards
          v-if="panel.hasTickets && (tours.status !== 'done' || tours.cards.tickets.length)"
          id="panel-tickets"
          heading="Tickets"
          :cards="tours.cards.tickets"
          kind="ticket"
          context="route"
          :slug="panel.slug"
          :loading="tours.status !== 'done'"
          :see-all="ticketsSeeAll"
        />
        <p v-if="panel.hiddenByFilter" class="panel-empty">
          The filter on the map hides this route.
          <NuxtLink :to="showAll" class="panel-show-all">Show all routes</NuxtLink>
        </p>
        <h3 class="panel-subheading">Places in order</h3>
        <ol v-if="panel.places.length" class="route-places">
          <li v-for="(p, i) in panel.places" :key="i">
            <NuxtLink :to="keepFilter(`/place/${encodeURIComponent(p.slug)}`)" class="route-place">{{ p.title }}</NuxtLink>
          </li>
        </ol>
        <p v-else class="panel-empty">No places listed.</p>
        <TourCards
          v-if="tours.cards.tours.length"
          id="panel-tours"
          :heading="routeToursHeading"
          :cards="tours.cards.tours"
          kind="tour"
          context="route"
          :slug="panel.slug"
        />
      </template>

      <template v-if="panel.kind === 'place' || panel.kind === 'operator' || panel.kind === 'stretch'">
        <ul v-if="panel.routes.length" class="panel-routes" aria-label="Routes">
          <li v-for="r in panel.routes" :key="r.slug" class="route-row">
            <!-- The link carries the number for a screen reader, so two routes
                 with the same end points have different names. -->
            <span
              v-if="r.number"
              class="route-badge"
              aria-hidden="true"
              :style="{ backgroundColor: r.colour, color: badgeTextColour(r.colour) }"
            >{{ r.number }}</span>
            <div class="route-text">
              <p class="route-ends">
                <NuxtLink :to="keepFilter(`/route/${encodeURIComponent(r.slug)}`)" class="route-link"><span v-if="r.number" class="sr-only">Route {{ r.number }}, </span>{{ r.start }} – {{ r.end }}</NuxtLink>
              </p>
              <p class="route-meta">
                <span class="route-mode">
                  <component :is="modeIcon[r.mode]" :size="16" aria-hidden="true" />
                  {{ modeLabel[r.mode] }}
                </span>
                <template v-if="r.oneWay">
                  <span aria-hidden="true">·</span>
                  <span class="route-mode">
                    <ArrowRight :size="16" aria-hidden="true" />
                    One-way
                  </span>
                </template>
                <template v-if="r.operator && panel.kind !== 'operator'">
                  <span aria-hidden="true">·</span>
                  <NuxtLink :to="keepFilter(`/operator/${encodeURIComponent(r.operator.slug)}`)" class="route-operator">{{ r.operator.title }}</NuxtLink>
                </template>
              </p>
            </div>
            <a v-if="safeUrl(r.bookingUrl)" :href="safeUrl(r.bookingUrl) ?? undefined" target="_blank" rel="noopener" class="route-book" @click="$track('booking_click', { slug: r.slug })">
              Book now<span class="sr-only"> on {{ r.number ? `route ${r.number}` : `${r.start} – ${r.end}` }} (opens in a new tab)</span>
              <ExternalLink :size="14" aria-hidden="true" />
            </a>
          </li>
        </ul>
        <p v-else-if="!panel.hiddenByFilter" class="panel-empty">{{ panel.kind === 'place' ? 'No scheduled routes stop here.' : 'No routes listed.' }}</p>
        <!-- Whenever the filter hides some routes, say so and offer a way out:
             a shared link can carry a filter its reader never set. -->
        <p v-if="panel.hiddenByFilter" class="panel-empty">
          <template v-if="panel.routes.length">{{ hiddenMore(panel) }}</template>
          <template v-else-if="panel.kind === 'stretch'">
            {{ panel.hiddenByFilter === 1 ? '1 route runs' : `${panel.hiddenByFilter} routes run` }} on this stretch, but the filter on the map hides
            {{ panel.hiddenByFilter === 1 ? 'it' : 'them' }}.
          </template>
          <template v-else-if="panel.kind === 'place'">
            {{ panel.hiddenByFilter === 1 ? '1 route stops' : `${panel.hiddenByFilter} routes stop` }} here, but the filter on the map hides
            {{ panel.hiddenByFilter === 1 ? 'it' : 'them' }}.
          </template>
          <template v-else>
            {{ panel.title }} runs {{ panel.hiddenByFilter === 1 ? '1 route' : `${panel.hiddenByFilter} routes` }}, but the filter on the map hides
            {{ panel.hiddenByFilter === 1 ? 'it' : 'them' }}.
          </template>
          {{ ' ' }}<NuxtLink :to="showAll" class="panel-show-all">Show all routes</NuxtLink>
        </p>

        <TourCards
          v-if="panel.kind === 'place' && tours.cards.tours.length"
          id="panel-tours"
          :heading="`Tours around ${panel.title}`"
          :cards="tours.cards.tours"
          kind="tour"
          context="place"
          :slug="panel.slug"
          :see-all="seeAllUrl(safeUrl(panel.toursUrl))"
        />
        <!-- Today's link, in the generated page and once no tours came; not
             while they load, so it cannot vanish under the traveller. -->
        <a v-else-if="panel.kind === 'place' && tours.status !== 'loading' && safeUrl(panel.toursUrl)" :href="safeUrl(panel.toursUrl) ?? undefined" target="_blank" rel="noopener" class="panel-tours">
          Find tours around {{ panel.title }}<span class="sr-only"> (opens in a new tab)</span>
          <ExternalLink :size="16" aria-hidden="true" />
        </a>
      </template>

      <template v-else-if="panel.kind === 'operators'">
        <p v-if="panel.hiddenByFilter" class="panel-empty">
          The filter on the map hides {{ panel.hiddenByFilter === 1 ? '1 operator' : `${panel.hiddenByFilter} operators` }}.
          <NuxtLink :to="showAll" class="panel-show-all">Show all operators</NuxtLink>
        </p>
        <section v-for="group in panel.groups" :key="group.slug" class="operator-group" :aria-labelledby="`group-${group.slug}`">
          <h3 :id="`group-${group.slug}`" class="panel-subheading">{{ group.name }}</h3>
          <p v-if="groupLine(group)" class="operator-group-line">{{ groupLine(group) }}</p>
          <ul class="operator-list">
            <li v-for="o in group.operators" :key="o.slug">
              <NuxtLink :to="keepFilter(`/operator/${encodeURIComponent(o.slug)}`)" class="operator-row">
                <span class="operator-swatch" :style="{ backgroundColor: o.colour }" aria-hidden="true" />
                <span class="operator-name">{{ o.title }}</span>
                <span class="operator-count">{{ routeCount(o.routeCount) }}</span>
              </NuxtLink>
            </li>
          </ul>
        </section>
      </template>

      <NuxtLink v-else-if="panel.kind === 'notFound'" :to="keepFilter('/')" class="panel-tours">Go to the map</NuxtLink>

      <AdSlot class="panel-ad" placement="panel" :place="panel.kind === 'place' ? panel.slug : null" :panel="true" @closed="heading?.focus()" />
    </div>
  </section>
</template>

<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { ArrowLeft, ArrowRight, Bus, ExternalLink, Globe, Phone, Plane, Ship, X } from '@lucide/vue'
import type { RouteMode } from '~~/shared/types/dataset'
import type { OperatorGroup, Panel } from '~~/shared/utils/selection'
import { badgeTextColour } from '~~/shared/utils/badge-contrast'
import { safeUrl } from '~~/shared/utils/safe-url'
import { onTourDesk, seeAllUrl } from '~~/shared/utils/tour-cards'
import AdSlot from '~/components/AdSlot.vue'
import TourCards from '~/components/TourCards.vue'
import { useTours } from '~/composables/useTours'

const props = defineProps<{ panel: Panel }>()
const emit = defineEmits<{ close: [] }>()

const modeLabel: Record<RouteMode, string> = { bus: 'Bus', ferry: 'Ferry', carFerry: 'Car ferry', flight: 'Flight' }
const modeIcon: Record<RouteMode, typeof Bus> = { bus: Bus, ferry: Ship, carFerry: Ship, flight: Plane }

const headingText = computed(() => {
  switch (props.panel.kind) {
    case 'place':
    case 'operator':
      return props.panel.title
    case 'operators':
      return 'Operators'
    case 'route':
      return `${props.panel.start} – ${props.panel.end}`
    case 'stretch':
      return 'Routes on this stretch'
    case 'notFound':
      return 'This page doesn’t exist.'
  }
})

/**
 * A service type's season and pre-booking line, as the printed map words it:
 * "All year, without pre-booking", the season alone when pre-booking is not
 * stated, nothing when neither is.
 */
function groupLine(group: OperatorGroup): string {
  const parts = [group.season.trim()].filter(Boolean)
  if (group.prebooking) parts.push(`${group.prebooking} pre-booking`)
  const line = parts.join(', ')
  return line.charAt(0).toUpperCase() + line.slice(1)
}

// Moving between selections keeps the map's mode filter, which lives in the address.
const route = useRoute()
const keepFilter = (path: string) => ({ path, query: route.query.modes ? { modes: route.query.modes } : {} })

/** Under a list the filter has shortened: how many more routes it hides. */
function hiddenMore(panel: Extract<Panel, { kind: 'place' | 'operator' | 'stretch' }>): string {
  const n = panel.hiddenByFilter
  const more = n === 1 ? '1 more route' : `${n} more routes`
  if (panel.kind === 'place') return `${more} ${n === 1 ? 'stops' : 'stop'} here, hidden by the filter on the map.`
  if (panel.kind === 'stretch') return `${more} ${n === 1 ? 'runs' : 'run'} on this stretch, hidden by the filter on the map.`
  return `${panel.title} runs ${more}, hidden by the filter on the map.`
}

// The same selection with the filter off.
const showAll = computed(() => ({ path: route.path, query: { ...route.query, modes: undefined } }))

// Ticket and tour cards for the open route or place, added in the browser.
const tours = useTours(computed(() =>
  props.panel.kind === 'route' || props.panel.kind === 'place' ? { kind: props.panel.kind, slug: props.panel.slug } : null))

/**
 * A route's booking link on TourDesk is what its tickets replace: hidden from
 * mount while they load and while they show, back when none come, so it never
 * vanishes once the traveller can reach it. The generated page keeps it. A
 * booking link to another site stays "Book now".
 */
const bookingReplaced = computed(() => {
  if (props.panel.kind !== 'route' || !props.panel.hasTickets) return false
  const url = safeUrl(props.panel.bookingUrl)
  return !!url && onTourDesk(url) && (tours.value.status === 'loading' || tours.value.cards.tickets.length > 0)
})

/** With tickets showing, the booking link under them as "See all on TourDesk", unless it is one ticket's page. */
const ticketsSeeAll = computed(() =>
  props.panel.kind === 'route' && tours.value.cards.tickets.length ? seeAllUrl(safeUrl(props.panel.bookingUrl)) : null)

const routeToursHeading = computed(() => {
  if (props.panel.kind !== 'route') return ''
  const first = props.panel.places[0]?.title ?? props.panel.start
  const last = props.panel.places.at(-1)?.title ?? props.panel.end
  return first === last ? `Tours near ${first}` : `Tours near ${first} and ${last}`
})

const routeCount = (n: number) => n === 0 ? 'No routes' : n === 1 ? '1 route' : `${n} routes`

const sheet = ref<HTMLElement | null>(null)
const heading = ref<HTMLElement | null>(null)
const full = ref(false)

// A new selection opens at half height.
watch(() => props.panel, () => { full.value = false })

defineExpose({ focusHeading: () => heading.value?.focus() })

// ---- Dragging the sheet between its two heights ----

const dragHeight = ref<number | null>(null)
let drag: { startY: number, startHeight: number, moved: boolean } | null = null
let suppressClick = false

function onDragStart(e: PointerEvent) {
  if (!sheet.value) return
  drag = { startY: e.clientY, startHeight: sheet.value.getBoundingClientRect().height, moved: false }
  ;(e.currentTarget as HTMLElement).setPointerCapture(e.pointerId)
}

function onDragMove(e: PointerEvent) {
  if (!drag) return
  const dy = e.clientY - drag.startY
  if (!drag.moved && Math.abs(dy) < 4) return
  drag.moved = true
  dragHeight.value = Math.max(120, drag.startHeight - dy)
}

function onDragEnd() {
  if (!drag) return
  if (drag.moved && dragHeight.value !== null) {
    // Snap to the nearer of the two heights.
    const available = sheet.value?.parentElement?.getBoundingClientRect().height ?? window.innerHeight
    full.value = dragHeight.value > available * 0.7
    suppressClick = true
  }
  drag = null
  dragHeight.value = null
}

function onHandleClick() {
  if (suppressClick) {
    suppressClick = false
    return
  }
  full.value = !full.value
}
</script>

<style scoped>
.panel-ad {
  margin-top: var(--space-5);
}

.panel {
  display: flex;
  flex-direction: column;
  background: var(--color-surface);
  color: var(--color-text);
  box-shadow: var(--shadow-dialog);
  overflow: hidden;
}

/* Phone: a bottom sheet at half height, or full height less a strip of map. */
@media (max-width: 839.98px) {
  .panel {
    position: absolute;
    /* Over the map's filter and buttons when pulled to full height. */
    z-index: 2;
    left: 0;
    right: 0;
    bottom: 0;
    height: 50%;
    border-radius: var(--radius-lg) var(--radius-lg) 0 0;
    padding-bottom: env(safe-area-inset-bottom, 0px);
    transition: height var(--duration-slow) var(--ease-standard);
  }

  .panel--full {
    height: calc(100% - var(--space-7));
  }

  .panel--dragging {
    transition: none;
  }
}

/* Reduced motion: the sheet changes height without sliding. */
@media (prefers-reduced-motion: reduce) {
  .panel {
    transition: none;
  }
}

/* From 840px: a 400px side panel beside the map. */
@media (min-width: 840px) {
  .panel {
    position: absolute;
    top: 0;
    bottom: 0;
    left: 0;
    width: 400px;
    border-right: 1px solid var(--color-border);
    box-shadow: none;
  }

}

.panel-handle {
  display: flex;
  justify-content: center;
  align-items: center;
  flex: none;
  width: 100%;
  min-height: 28px;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: grab;
  touch-action: none;
}

.panel-grip {
  width: 40px;
  height: 4px;
  border-radius: var(--radius-full);
  background: var(--color-border-strong);
}

@media (min-width: 840px) {
  .panel-handle {
    display: none;
  }
}

.panel-handle:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: -2px;
}

.panel-head {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: 0 var(--space-4) var(--space-3);
  border-bottom: 1px solid var(--color-border);
}

@media (min-width: 840px) {
  .panel-head {
    padding-top: var(--space-4);
  }
}

.panel-heading {
  flex: 1;
  min-width: 0;
  margin: 0;
  padding-top: var(--space-2);
  font-size: var(--text-xl);
  font-weight: var(--weight-bold);
  line-height: var(--leading-tight);
  overflow-wrap: anywhere;
}

.panel-heading:focus {
  outline: none;
}

.panel-heading:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.panel-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 44px;
  height: 44px;
  margin-right: calc(var(--space-2) * -1);
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--color-text);
  cursor: pointer;
  transition: background-color var(--duration-fast) var(--ease-standard);
}

@media (hover: hover) {
  .panel-close:hover {
    background: var(--color-surface-hover);
  }
}

.panel-close:active {
  background: var(--color-surface-pressed);
}

.panel-close:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: -2px;
}

.panel-body {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  overscroll-behavior: contain;
  /* Room at the end to scroll clear of the cookie settings button. */
  padding: var(--space-2) var(--space-4) calc(var(--space-8) + var(--space-4));
}

.panel-routes {
  margin: 0;
  padding: 0;
  list-style: none;
}

.route-row {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-3) 0;
  border-bottom: 1px solid var(--color-border);
}

.route-badge {
  flex: none;
  min-width: 2.75rem;
  padding: 2px var(--space-2);
  border-radius: var(--radius-sm);
  /* Keeps a white or very light operator colour visible on the white panel. */
  box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.2);
  font-size: var(--text-sm);
  font-weight: var(--weight-bold);
  line-height: var(--leading-snug);
  text-align: center;
  white-space: nowrap;
}

.route-text {
  flex: 1;
  min-width: 0;
}

.route-ends {
  margin: 0;
  font-weight: var(--weight-semibold);
  line-height: var(--leading-snug);
  overflow-wrap: anywhere;
}

.route-meta {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-1) var(--space-2);
  margin: var(--space-1) 0 0;
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  line-height: var(--leading-snug);
}

.route-mode {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
}

.route-book,
.panel-tours {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 44px;
  border-radius: var(--radius-md);
  font-weight: var(--weight-semibold);
  text-decoration: none;
  transition: background-color var(--duration-fast) var(--ease-standard);
}

.route-book,
.panel-tours {
  border: 1px solid var(--color-border-strong);
  color: var(--color-text);
}

.route-book {
  flex: none;
  padding: 0 var(--space-3);
  font-size: var(--text-sm);
}

.panel-tours {
  margin-top: var(--space-4);
  padding: 0 var(--space-4);
}

@media (hover: hover) {
  .route-book:hover,
  .panel-tours:hover {
    background: var(--color-surface-hover);
  }
}

.route-book:active,
.panel-tours:active {
  background: var(--color-surface-pressed);
}

.route-book:focus-visible,
.panel-tours:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

/* On a route's own panel booking is the one primary action: filled. Rows in
   a list stay outlined. */
.route-actions .route-book {
  border-color: var(--color-action);
  background: var(--color-action);
  color: var(--color-on-action);
}

@media (hover: hover) {
  .route-actions .route-book:hover {
    border-color: var(--color-action-hover);
    background: var(--color-action-hover);
  }
}

.route-actions .route-book:active {
  background: var(--color-action-hover);
}

.panel-back {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  align-self: flex-start;
  min-height: 44px;
  margin: 0 var(--space-2);
  padding: 0 var(--space-2);
  border-radius: var(--radius-md);
  color: var(--color-text);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  text-decoration: none;
  transition: background-color var(--duration-fast) var(--ease-standard);
}

@media (min-width: 840px) {
  .panel-back {
    margin-top: var(--space-2);
  }

  .panel-back + .panel-head {
    padding-top: 0;
  }
}

@media (hover: hover) {
  .panel-back:hover {
    background: var(--color-surface-hover);
  }
}

.panel-back:focus-visible,
.route-operator:focus-visible,
.operator-row:focus-visible,
.operator-contact-link:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.route-link,
.route-place {
  color: inherit;
  text-decoration: underline;
  text-decoration-color: var(--color-border-strong);
  text-underline-offset: 2px;
}

@media (hover: hover) {
  .route-link:hover,
  .route-place:hover {
    text-decoration-color: currentColor;
  }
}

.route-link:focus-visible,
.route-place:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.route-badge--heading {
  display: inline-block;
  margin-right: var(--space-2);
  vertical-align: 0.1em;
  font-size: var(--text-sm);
}

.route-meta--panel {
  margin-top: var(--space-2);
}

.route-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: var(--space-2) var(--space-4);
  margin-top: var(--space-3);
}

.route-places {
  margin: var(--space-2) 0 0;
  padding: 0;
  list-style: none;
}

.route-places li {
  border-bottom: 1px solid var(--color-border);
}

.route-place {
  display: flex;
  align-items: center;
  min-height: 44px;
}

.route-operator {
  color: inherit;
  text-decoration: underline;
  text-underline-offset: 2px;
}

@media (hover: hover) {
  .route-operator:hover {
    color: var(--color-text);
  }
}

.operator-details {
  padding-top: var(--space-2);
}

.operator-logo {
  display: block;
  max-width: 160px;
  max-height: 64px;
  margin-bottom: var(--space-3);
  object-fit: contain;
}

.operator-description {
  margin: 0 0 var(--space-3);
  line-height: var(--leading-normal);
  white-space: pre-line;
  overflow-wrap: anywhere;
}

.operator-contact {
  display: flex;
  flex-wrap: wrap;
  gap: var(--space-2);
  margin: 0;
  padding: 0;
  list-style: none;
}

.operator-contact-link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 44px;
  padding: 0 var(--space-3);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  color: var(--color-text);
  font-weight: var(--weight-semibold);
  text-decoration: none;
  transition: background-color var(--duration-fast) var(--ease-standard);
}

@media (hover: hover) {
  .operator-contact-link:hover,
  .operator-row:hover {
    background: var(--color-surface-hover);
  }
}

.operator-contact-link:active,
.operator-row:active {
  background: var(--color-surface-pressed);
}

.panel-subheading {
  margin: var(--space-5) 0 0;
  font-size: var(--text-base);
  font-weight: var(--weight-bold);
  line-height: var(--leading-snug);
}

.operator-group:first-of-type .panel-subheading,
.panel-body > .panel-subheading:first-child {
  margin-top: var(--space-3);
}

.operator-group-line {
  margin: var(--space-1) 0 0;
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  line-height: var(--leading-snug);
}

.operator-list {
  margin: var(--space-2) 0 0;
  padding: 0;
  list-style: none;
}

.operator-row {
  display: flex;
  align-items: center;
  gap: var(--space-3);
  min-height: 44px;
  padding: var(--space-2) var(--space-2);
  margin: 0 calc(var(--space-2) * -1);
  border-radius: var(--radius-md);
  color: var(--color-text);
  text-decoration: none;
  transition: background-color var(--duration-fast) var(--ease-standard);
}

.operator-swatch {
  flex: none;
  width: 24px;
  height: 6px;
  border-radius: var(--radius-full);
  /* Keeps a white or very light operator colour visible on the white panel. */
  box-shadow: inset 0 0 0 1px rgb(0 0 0 / 0.2);
}

.operator-name {
  flex: 1;
  min-width: 0;
  font-weight: var(--weight-semibold);
  line-height: var(--leading-snug);
  overflow-wrap: anywhere;
}

.operator-count {
  flex: none;
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}

.panel-empty {
  margin: var(--space-3) 0 0;
  color: var(--color-text-secondary);
}

.panel-show-all {
  color: var(--color-text);
  font-weight: var(--weight-semibold);
  text-decoration: underline;
  text-underline-offset: 0.15em;
  white-space: nowrap;
}
</style>
