<template>
  <div role="search" class="nav-search" @focusout="onFocusOut">
    <label for="site-search" class="sr-only">Search places, operators and route numbers</label>
    <Search class="nav-search-icon" :size="18" aria-hidden="true" />
    <input
      id="site-search"
      ref="input"
      v-model="query"
      type="search"
      role="combobox"
      class="nav-search-input"
      placeholder="Search"
      autocomplete="off"
      autocapitalize="off"
      spellcheck="false"
      aria-autocomplete="list"
      aria-haspopup="listbox"
      aria-controls="site-search-list"
      :aria-expanded="listOpen"
      :aria-activedescendant="activeId"
      @keydown="onKeyDown"
      @input="active = -1; open = true"
      @focus="open = true"
    >

    <ul v-if="listOpen" id="site-search-list" role="listbox" aria-label="Matching places, operators and routes" class="search-list">
      <li
        v-for="(result, i) in results"
        :id="`site-search-option-${i}`"
        :key="`${result.kind}-${result.slug}`"
        role="option"
        class="search-option"
        :class="{ 'search-option--active': i === active }"
        :aria-selected="i === active"
        @pointerdown.prevent
        @click="pick(result)"
        @pointermove="active = i"
      >
        <span class="search-option-title">{{ result.title }}</span>
        <span class="search-option-kind">{{ kindLabel[result.kind] }}</span>
      </li>
      <!-- Not an option: the status line says the same to a screen reader. -->
      <li v-if="more" class="search-more" role="none" aria-hidden="true">Keep typing to narrow the list.</li>
    </ul>
    <p v-else-if="noMatch" class="search-empty">{{ emptyText }}</p>

    <p class="sr-only" role="status" aria-live="polite">{{ announcement }}</p>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { Search } from '@lucide/vue'
import { useDataset } from '~/composables/useDataset'
import { searchDataset, type SearchResult } from '~~/shared/utils/search'

const dataset = useDataset()
const route = useRoute()
const router = useRouter()
const { $track } = useNuxtApp()

// Seven matches fit under the field on a phone without scrolling.
const limit = 7

const input = ref<HTMLInputElement | null>(null)
const query = ref('')
const open = ref(false)
const active = ref(-1)

// One more than is shown, to tell whether the list is cut.
const found = computed(() => searchDataset(dataset.value, query.value, limit + 1))
const results = computed(() => found.value.slice(0, limit))
const more = computed(() => found.value.length > limit)
const hasQuery = computed(() => query.value.trim() !== '')
const listOpen = computed(() => open.value && results.value.length > 0)
const noMatch = computed(() => open.value && hasQuery.value && results.value.length === 0)
const kindLabel: Record<SearchResult['kind'], string> = { place: 'Place', operator: 'Operator', route: 'Route' }
const emptyText = computed(() => `No places, operators or routes match ‘${query.value.trim()}’.`)
const activeId = computed(() => (listOpen.value && active.value >= 0 ? `site-search-option-${active.value}` : undefined))

const announcement = computed(() => {
  if (!open.value || !hasQuery.value) return ''
  const n = results.value.length
  if (n === 0) return emptyText.value
  if (more.value) return `First ${n} matches. Keep typing to narrow the list.`
  return `${n} ${n === 1 ? 'match' : 'matches'}`
})

function close() {
  open.value = false
  active.value = -1
}

/** A pick goes to the place's, operator's or route's address and keeps the mode filter. */
function pick(result: SearchResult) {
  $track('search', { slug: result.slug, kind: result.kind, search_term: query.value.trim() })
  const path = `/${result.kind}/${encodeURIComponent(result.slug)}`
  const modes = route.query.modes
  router.push({ path, query: modes ? { modes } : {} })
  query.value = ''
  close()
}

function onKeyDown(e: KeyboardEvent) {
  const count = results.value.length
  switch (e.key) {
    case 'ArrowDown':
      e.preventDefault()
      open.value = true
      if (count) active.value = (active.value + 1) % count
      break
    case 'ArrowUp':
      e.preventDefault()
      open.value = true
      if (count) active.value = active.value <= 0 ? count - 1 : active.value - 1
      break
    case 'Enter': {
      const result = results.value[active.value >= 0 ? active.value : 0]
      if (listOpen.value && result) {
        e.preventDefault()
        pick(result)
      }
      break
    }
    case 'Escape':
      // First Escape closes the list, a second clears the text.
      e.preventDefault()
      if (listOpen.value || noMatch.value) close()
      else query.value = ''
      break
  }
}

function onFocusOut(e: FocusEvent) {
  if (!(e.currentTarget as HTMLElement).contains(e.relatedTarget as Node | null)) close()
}
</script>

<style>
.nav-search-input:focus-visible {
  outline: 2px solid var(--color-focus);
  outline-offset: 1px;
}

.search-list,
.search-empty {
  position: absolute;
  z-index: 60;
  top: calc(100% + var(--space-1));
  left: 0;
  width: 100%;
  margin: 0;
  background: var(--color-surface);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-menu);
}

/* On a phone the list spans the window under the top row, not just the field */
@media (max-width: 839.98px) {
  .search-list,
  .search-empty {
    position: fixed;
    top: calc(3.5rem + env(safe-area-inset-top, 0px));
    left: calc(var(--space-2) + env(safe-area-inset-left, 0px));
    right: calc(var(--space-2) + env(safe-area-inset-right, 0px));
    width: auto;
  }
}

.search-list {
  max-height: min(20rem, 50dvh);
  overflow-y: auto;
  padding: var(--space-1);
  list-style: none;
}

.search-empty {
  padding: var(--space-3);
  color: var(--color-text-secondary);
  font-size: var(--text-base);
}

.search-option {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  min-height: 2.75rem;
  padding: var(--space-2) var(--space-3);
  border-radius: var(--radius-sm);
  cursor: pointer;
}

.search-option--active {
  background: var(--color-surface-pressed);
  outline: 2px solid var(--color-focus);
  outline-offset: -2px;
}

.search-option-title {
  min-width: 0;
  overflow-wrap: anywhere;
}

.search-option-kind {
  flex-shrink: 0;
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}

.search-more {
  padding: var(--space-2) var(--space-3);
  color: var(--color-text-secondary);
  font-size: var(--text-sm);
}
</style>
