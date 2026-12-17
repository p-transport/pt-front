<!--
  One ad slot (spec, "Site", Ad choice): the ad `chooseAds` gives this slot
  for the selected place, or nothing at all, so an empty slot leaves no gap.
  A closed ad stays closed for the browser session.

  Props: `placement`, the map's slot or the panel's; `place`, the selected
  place's slug, or null when the selection is not a place; `panel`, whether
  the panel is open. Emits `closed` once its ad is closed, so the parent can
  move focus off the button that is gone.

  The image is decorative (empty alternative text): the title and text carry
  everything the ad says.
-->
<template>
  <aside v-if="ad" class="ad" :class="`ad--${placement}`" aria-label="Ad">
    <a :href="ad.link" target="_blank" rel="noopener sponsored" class="ad-link" @click="$track('ad_click', { slug: ad.slug, placement })">
      <img v-if="ad.image" :src="ad.image" alt="" class="ad-image">
      <span class="ad-text">
        <span class="ad-label" aria-hidden="true">Ad</span>
        <span class="ad-title">{{ ad.title }}</span>
        <span v-if="ad.text" class="ad-line">{{ ad.text }}</span>
        <span class="sr-only"> (opens in a new tab)</span>
      </span>
      <ExternalLink :size="16" class="ad-external" aria-hidden="true" />
    </a>
    <button type="button" class="ad-close" :aria-label="`Close ad: ${ad.title}`" @click="close">
      <X :size="18" aria-hidden="true" />
    </button>
  </aside>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import { ExternalLink, X } from '@lucide/vue'
import { chooseAds } from '~~/shared/utils/ad-choice'
import { safeUrl } from '~~/shared/utils/safe-url'
import { useDataset } from '~/composables/useDataset'

const props = defineProps<{ placement: 'map' | 'panel'; place: string | null; panel: boolean }>()
const emit = defineEmits<{ closed: [] }>()

const STORAGE_KEY = 'pt_closed_ads'

const dataset = useDataset()
// Shared by both slots, so closing an ad in one is seen by the other.
const closed = useState<string[]>('closed-ads', () => [])
// Session storage is only readable in the browser; until then no ad shows,
// so a closed ad never flashes up.
const ready = ref(false)

onMounted(() => {
  try {
    const stored = JSON.parse(sessionStorage.getItem(STORAGE_KEY) ?? '[]')
    if (Array.isArray(stored)) closed.value = [...new Set([...closed.value, ...stored.filter(s => typeof s === 'string')])]
  } catch {
    // Unreadable storage: every ad starts open.
  }
  ready.value = true
})

const ad = computed(() => ready.value
  ? chooseAds({
      // An ad whose link is not a web address is left out.
      ads: dataset.value.ads.filter(a => safeUrl(a.link)),
      places: dataset.value.places,
      place: props.place,
      panel: props.panel,
      closed: closed.value,
    })[props.placement]
  : null)

function close() {
  if (!ad.value) return
  closed.value = [...closed.value, ad.value.slug]
  emit('closed')
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(closed.value))
  } catch {
    // Storage refused: the ad stays closed until the page is reloaded.
  }
}
</script>

<style scoped>
.ad {
  display: flex;
  align-items: flex-start;
  background: var(--color-surface);
  color: var(--color-text);
  border-radius: var(--radius-md);
}

.ad--map {
  box-shadow: var(--shadow-menu);
}

.ad--panel {
  border: 1px solid var(--color-border);
}

.ad-link {
  display: flex;
  flex: 1;
  min-width: 0;
  align-items: center;
  gap: var(--space-3);
  min-height: 44px;
  padding: var(--space-2) 0 var(--space-2) var(--space-3);
  border-radius: var(--radius-md) 0 0 var(--radius-md);
  color: inherit;
  text-decoration: none;
  transition: background-color var(--duration-fast) var(--ease-standard);
}

@media (hover: hover) {
  .ad-link:hover {
    background: var(--color-surface-hover);
  }
}

.ad-link:focus-visible,
.ad-close:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: -2px;
}

.ad-image {
  flex: none;
  width: 40px;
  height: 40px;
  border-radius: var(--radius-sm);
  object-fit: contain;
}

.ad-text {
  display: flex;
  flex-direction: column;
  min-width: 0;
}

.ad-label {
  color: var(--color-text-muted);
  font-size: var(--text-xs);
  line-height: var(--leading-snug);
}

.ad-title {
  font-weight: var(--weight-semibold);
  line-height: var(--leading-snug);
  overflow-wrap: anywhere;
}

.ad-line {
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
  line-height: var(--leading-snug);
  overflow-wrap: anywhere;
}

.ad-external {
  flex: none;
  color: var(--color-text-secondary);
}

.ad-close {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex: none;
  width: 44px;
  height: 44px;
  margin: var(--space-1);
  padding: 0;
  border: 0;
  border-radius: var(--radius-md);
  background: transparent;
  color: var(--color-text-secondary);
  cursor: pointer;
  transition: background-color var(--duration-fast) var(--ease-standard);
}

@media (hover: hover) {
  .ad-close:hover {
    background: var(--color-surface-hover);
    color: var(--color-text);
  }
}

.ad-close:active {
  background: var(--color-surface-pressed);
}
</style>
