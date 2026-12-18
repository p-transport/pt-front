<!--
  One list of ticket or tour cards under its heading (spec, "Site" and
  "Interface decisions"). Each card is one link to TourDesk that opens in a
  new tab, named by its title, seller, price and duration. The photo is
  decorative and its box is reserved at 4:3, a neutral block when there is
  none or it fails to load, so the panel does not move as photos load. The
  title wraps, never cut.

  Props: `id`, for the heading; `heading`; `cards`; `kind`, `context` and
  `slug`, for the `ticket_click` event; `loading`, to show placeholders that
  keep the room the cards will take (drawn only after mount, so the generated
  page has no grey bars); `seeAll`, the route's or place's own
  TourDesk link, shown under the list.
-->
<template>
  <section class="tours" :aria-labelledby="id" :aria-busy="loading || undefined">
    <h3 :id="id" class="tours-heading">{{ heading }}</h3>
    <p class="tours-seller">Sold by TourDesk. Opens in a new tab.</p>
    <ul v-if="loading" class="tours-list" :class="{ 'tours-list--reserved': !mounted }" aria-hidden="true">
      <li v-for="n in 2" :key="n" class="tour-card tour-card--placeholder">
        <span class="tour-photo" />
        <span class="tour-text">
          <span class="placeholder-line" />
          <span class="placeholder-line placeholder-line--short" />
        </span>
      </li>
    </ul>
    <ul v-else class="tours-list">
      <li v-for="card in cards" :key="card.id">
        <a :href="card.url" target="_blank" rel="noopener sponsored" class="tour-card" @click="$track('ticket_click', { id: card.id, slug, kind, context })">
          <span class="tour-photo">
            <img v-if="safeUrl(card.photo)" :src="safeUrl(card.photo) ?? undefined" alt="" width="96" height="72" loading="lazy" decoding="async" class="tour-image" @error="hideImage">
          </span>
          <span class="tour-text">
            <span class="tour-title">{{ card.title }}</span>
            <template v-if="card.vendor">
              <span class="sr-only">, </span>
              <span class="tour-line">{{ card.vendor }}</span>
            </template>
            <template v-if="card.price || card.duration">
              <span class="sr-only">, </span>
              <span class="tour-line">{{ card.price }}<template v-if="card.price && card.duration"><span aria-hidden="true"> · </span><span class="sr-only">, </span></template>{{ card.duration }}</span>
            </template>
            <span class="sr-only"> (opens in a new tab)</span>
          </span>
        </a>
      </li>
    </ul>
    <a v-if="seeAll" :href="seeAll" target="_blank" rel="noopener" class="tours-all" @click="$track('booking_click', { slug })">
      See all on TourDesk<span class="sr-only"> (opens in a new tab)</span>
      <ExternalLink :size="16" aria-hidden="true" />
    </a>
  </section>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { ExternalLink } from '@lucide/vue'
import { safeUrl } from '~~/shared/utils/safe-url'
import type { TourCard } from '~~/shared/utils/tour-cards'

/** A photo that fails to load leaves the neutral block, not a broken image. */
const hideImage = (e: Event) => { (e.target as HTMLImageElement).hidden = true }

const mounted = ref(false)
onMounted(() => { mounted.value = true })

defineProps<{
  id: string
  heading: string
  cards: TourCard[]
  kind: 'ticket' | 'tour'
  context: 'route' | 'place'
  slug: string
  loading?: boolean
  seeAll?: string | null
}>()
</script>

<style scoped>
.tours {
  margin-top: var(--space-5);
}

.tours-heading {
  margin: 0;
  font-size: var(--text-base);
  font-weight: var(--weight-bold);
  line-height: var(--leading-snug);
}

.tours-seller {
  margin: var(--space-1) 0 0;
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  line-height: var(--leading-snug);
}

.tours-list {
  display: flex;
  flex-direction: column;
  gap: var(--space-2);
  margin: var(--space-3) 0 0;
  padding: 0;
  list-style: none;
}

.tour-card {
  display: flex;
  align-items: flex-start;
  gap: var(--space-3);
  padding: var(--space-2);
  border: 1px solid var(--color-border);
  border-radius: var(--radius-md);
  color: var(--color-text);
  text-decoration: none;
  transition: background-color var(--duration-fast) var(--ease-standard);
}

@media (hover: hover) {
  a.tour-card:hover {
    background: var(--color-surface-hover);
  }
}

a.tour-card:active {
  background: var(--color-surface-pressed);
}

a.tour-card:focus-visible,
.tours-all:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

.tour-photo {
  flex: none;
  width: 96px;
  aspect-ratio: 4 / 3;
  overflow: hidden;
  border-radius: var(--radius-sm);
  background: var(--color-surface-pressed);
}

.tour-image {
  display: block;
  width: 100%;
  height: 100%;
  object-fit: cover;
}

.tour-image[hidden] {
  display: none;
}

.tour-text {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
}

.tour-title {
  font-weight: var(--weight-semibold);
  line-height: var(--leading-snug);
  overflow-wrap: anywhere;
}

.tour-line {
  margin-top: var(--space-1);
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  line-height: var(--leading-snug);
  overflow-wrap: anywhere;
}

.tours-list--reserved {
  visibility: hidden;
}

.placeholder-line {
  display: block;
  width: 100%;
  height: 0.875rem;
  margin-top: var(--space-1);
  border-radius: var(--radius-sm);
  background: var(--color-surface-hover);
}

.placeholder-line--short {
  width: 60%;
  margin-top: var(--space-2);
}

.tours-all {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 44px;
  margin-top: var(--space-3);
  padding: 0 var(--space-4);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  color: var(--color-text);
  font-weight: var(--weight-semibold);
  text-decoration: none;
  transition: background-color var(--duration-fast) var(--ease-standard);
}

@media (hover: hover) {
  .tours-all:hover {
    background: var(--color-surface-hover);
  }
}

.tours-all:active {
  background: var(--color-surface-pressed);
}
</style>
