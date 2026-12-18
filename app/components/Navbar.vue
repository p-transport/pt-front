<template>
  <header ref="header" class="nav" @keydown.esc="closeAll" @focusout="onHeaderFocusOut">
    <div class="nav-row">
      <NuxtLink to="/" class="nav-logo" aria-label="PublicTransport.is, the map" :aria-current="current('/')">
        <span class="nav-logo-short" aria-hidden="true">PT</span>
        <span class="nav-logo-full" aria-hidden="true">PublicTransport.is</span>
      </NuxtLink>

      <SiteSearch />

      <nav aria-label="Main" class="nav-links">
        <ul class="nav-list">
          <li><NuxtLink :to="operatorsLink" class="nav-link" :aria-current="current('/operators')">Operators</NuxtLink></li>
          <li><NuxtLink to="/about" class="nav-link">About</NuxtLink></li>
          <li><NuxtLink to="/howtouse" class="nav-link">How to use</NuxtLink></li>
          <li v-if="infoLink">
            <a :href="infoLink.url" target="_blank" rel="noopener" class="nav-link">
              {{ infoLink.title }}
              <ExternalLink class="nav-link-icon" :size="14" aria-hidden="true" />
              <span class="sr-only">(opens in a new tab)</span>
            </a>
          </li>
          <li v-if="pdfLinks.length" ref="pdfMenu" class="nav-pdf" @focusout="onPdfFocusOut">
            <button
              ref="pdfButton"
              type="button"
              class="nav-link"
              :aria-expanded="pdfOpen"
              aria-controls="nav-pdf-list"
              @click="pdfOpen = !pdfOpen"
            >
              {{ pdfTitle }}
              <ChevronDown class="nav-chevron" :class="{ 'nav-chevron--open': pdfOpen }" :size="16" aria-hidden="true" />
            </button>
            <Transition name="nav-pop">
              <ul v-show="pdfOpen" id="nav-pdf-list" class="nav-pdf-list">
                <li v-for="link in pdfLinks" :key="link.url">
                  <a :href="link.url" target="_blank" rel="noopener" class="nav-pdf-link" @click="pdfOpen = false; openPdf(link)">
                    {{ link.title }}
                    <ExternalLink class="nav-link-icon" :size="14" aria-hidden="true" />
                    <span class="sr-only">(opens in a new tab)</span>
                  </a>
                </li>
              </ul>
            </Transition>
          </li>
        </ul>
      </nav>

      <button
        ref="menuButton"
        type="button"
        class="nav-menu-button"
        aria-label="Menu"
        :aria-expanded="menuOpen"
        aria-controls="nav-menu"
        @click="menuOpen = !menuOpen"
      >
        <X v-if="menuOpen" :size="24" aria-hidden="true" />
        <Menu v-else :size="24" aria-hidden="true" />
      </button>
    </div>

    <Transition name="nav-pop">
      <nav v-show="menuOpen" id="nav-menu" aria-label="Main" class="nav-menu">
        <ul class="nav-menu-list">
          <li><NuxtLink to="/" class="nav-menu-link" :aria-current="current('/')">Map</NuxtLink></li>
          <li><NuxtLink :to="operatorsLink" class="nav-menu-link" :aria-current="current('/operators')">Operators</NuxtLink></li>
          <li><NuxtLink to="/about" class="nav-menu-link">About</NuxtLink></li>
          <li><NuxtLink to="/howtouse" class="nav-menu-link">How to use</NuxtLink></li>
          <li v-if="infoLink">
            <a :href="infoLink.url" target="_blank" rel="noopener" class="nav-menu-link">
              {{ infoLink.title }}
              <ExternalLink class="nav-link-icon" :size="16" aria-hidden="true" />
              <span class="sr-only">(opens in a new tab)</span>
            </a>
          </li>
        </ul>
        <template v-if="pdfLinks.length">
          <h2 id="nav-menu-pdf-heading" class="nav-menu-heading">{{ pdfTitle }}</h2>
          <ul class="nav-menu-list" aria-labelledby="nav-menu-pdf-heading">
            <li v-for="link in pdfLinks" :key="link.url">
              <a :href="link.url" target="_blank" rel="noopener" class="nav-menu-link" @click="openPdf(link)">
                {{ link.title }}
                <ExternalLink class="nav-link-icon" :size="16" aria-hidden="true" />
                <span class="sr-only">(opens in a new tab)</span>
              </a>
            </li>
          </ul>
        </template>
      </nav>
    </Transition>
  </header>
</template>

<script setup lang="ts">
import { computed, ref, watch, onMounted, onBeforeUnmount } from 'vue'
import { ChevronDown, ExternalLink, Menu, X } from '@lucide/vue'
import { useDataset } from '~/composables/useDataset'
import { safeUrl } from '~~/shared/utils/safe-url'
import type { DatasetOptions } from '~~/shared/types/dataset'

type PdfLink = DatasetOptions['pdfLinks'][number]

const route = useRoute()
// The operator list keeps the map's mode filter, which lives in the address.
const operatorsLink = computed(() => ({ path: '/operators', query: route.query.modes ? { modes: route.query.modes } : {} }))
// `/operators` and every map address are aliases of one page, which the
// router would mark current on all of them: compare the path instead.
const current = (path: string) => (route.path.replace(/(.)\/$/, '$1') === path ? 'page' : undefined)

const header = ref<HTMLElement | null>(null)
const pdfMenu = ref<HTMLElement | null>(null)
const menuButton = ref<HTMLButtonElement | null>(null)
const pdfButton = ref<HTMLButtonElement | null>(null)

const menuOpen = ref(false)
const pdfOpen = ref(false)
// The info link and the PDF menu come from the dataset's options, so they
// are in the generated HTML and follow the live refresh.
const dataset = useDataset()
const infoLink = computed(() => {
  const url = safeUrl(dataset.value.options.infoLink.url)
  return url ? { ...dataset.value.options.infoLink, url } : null
})
const pdfLinks = computed(() => dataset.value.options.pdfLinks.filter(link => safeUrl(link.url)))
const pdfTitle = computed(() => dataset.value.options.pdfHeading || 'PDF maps')

function closeAll() {
  if (menuOpen.value) menuButton.value?.focus()
  if (pdfOpen.value) pdfButton.value?.focus()
  menuOpen.value = false
  pdfOpen.value = false
}

// A PDF has no slug of its own: its file name stands in for one.
const { $track } = useNuxtApp()
function openPdf(link: PdfLink) {
  const slug = (link.url.split('/').pop() ?? '').replace(/\.pdf$/i, '')
  $track('pdf_open', { slug, title: link.title })
}

function onPdfFocusOut(event: FocusEvent) {
  if (!pdfMenu.value?.contains(event.relatedTarget as Node | null)) pdfOpen.value = false
}

// Focus leaving the header closes the phone menu, so it never covers the
// control that has focus.
function onHeaderFocusOut(event: FocusEvent) {
  if (!header.value?.contains(event.relatedTarget as Node | null)) menuOpen.value = false
}

function onPointerDown(event: PointerEvent) {
  if (!header.value?.contains(event.target as Node)) {
    menuOpen.value = false
    pdfOpen.value = false
  }
}

watch(() => route.path, () => {
  menuOpen.value = false
  pdfOpen.value = false
})

onMounted(() => {
  document.addEventListener('pointerdown', onPointerDown)
})

onBeforeUnmount(() => {
  document.removeEventListener('pointerdown', onPointerDown)
})
</script>

<style>
.nav {
  position: sticky;
  top: 0;
  z-index: 50;
  background: var(--color-surface);
  box-shadow: var(--shadow-panel);
  padding-top: env(safe-area-inset-top, 0px);
  padding-left: env(safe-area-inset-left, 0px);
  padding-right: env(safe-area-inset-right, 0px);
}

.nav-row {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 3.5rem;
  padding: var(--space-2) var(--space-2) var(--space-2) var(--space-3);
}

/* Logo: the only place red appears */
.nav-logo {
  display: block;
  flex-shrink: 0;
  padding: var(--space-1) var(--space-3);
  background: var(--color-logo);
  color: var(--color-on-logo);
  font-size: var(--text-lg);
  font-weight: var(--weight-bold);
  line-height: var(--leading-snug);
  border-radius: var(--radius-sm);
  text-decoration: none;
  white-space: nowrap;
}

/* On a phone the logo is the short mark; the full name shows from 840px */
.nav-logo-full {
  display: none;
}

/* Search field (SiteSearch) */
.nav-search {
  position: relative;
  flex: 1 1 auto;
  min-width: 0;
}

.nav-search-icon {
  position: absolute;
  top: 50%;
  left: var(--space-3);
  transform: translateY(-50%);
  color: var(--color-text-muted);
  pointer-events: none;
}

.nav-search-input {
  width: 100%;
  min-height: 2.75rem;
  padding: var(--space-2) var(--space-3) var(--space-2) calc(var(--space-3) + 18px + var(--space-2));
  font: inherit;
  font-size: var(--text-base);
  color: var(--color-text);
  background: var(--color-surface-subtle);
  border: 1px solid var(--color-border-strong);
  border-radius: var(--radius-md);
  text-overflow: ellipsis;
}

.nav-search-input::placeholder {
  color: var(--color-text-muted);
  opacity: 1;
}

/* Top-row links, from 840px */
.nav-links {
  display: none;
}

.nav-list {
  display: flex;
  align-items: center;
  gap: var(--space-1);
  margin: 0;
  padding: 0;
  list-style: none;
}

.nav-link {
  display: inline-flex;
  align-items: center;
  gap: var(--space-1);
  min-height: 2.75rem;
  padding: var(--space-2) var(--space-3);
  font: inherit;
  font-size: var(--text-base);
  color: var(--color-text-secondary);
  background: transparent;
  border: 0;
  border-radius: var(--radius-md);
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
  transition: background-color var(--duration-fast) var(--ease-standard), color var(--duration-fast) var(--ease-standard);
}

@media (hover: hover) {
  .nav-link:hover {
    background: var(--color-surface-hover);
    color: var(--color-text);
  }
}

.nav-link[aria-current='page'] {
  color: var(--color-text);
  font-weight: var(--weight-semibold);
  box-shadow: inset 0 -2px 0 var(--color-action);
}

.nav-link-icon {
  flex-shrink: 0;
  color: var(--color-text-muted);
}

.nav-chevron {
  flex-shrink: 0;
  transition: transform var(--duration-fast) var(--ease-standard);
}

.nav-chevron--open {
  transform: rotate(180deg);
}

.nav-pdf {
  position: relative;
}

.nav-pdf-list {
  position: absolute;
  top: calc(100% + var(--space-1));
  right: 0;
  min-width: 14rem;
  margin: 0;
  padding: var(--space-1);
  list-style: none;
  background: var(--color-surface);
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-menu);
}

.nav-pdf-link {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: var(--space-3);
  min-height: 2.75rem;
  padding: var(--space-2) var(--space-3);
  color: var(--color-text);
  text-decoration: none;
  border-radius: var(--radius-sm);
  transition: background-color var(--duration-fast) var(--ease-standard);
}

@media (hover: hover) {
  .nav-pdf-link:hover {
    background: var(--color-surface-hover);
  }
}

/* Menu button and menu, below 840px */
.nav-menu-button {
  display: inline-flex;
  flex-shrink: 0;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  padding: 0;
  color: var(--color-text);
  background: transparent;
  border: 0;
  border-radius: var(--radius-md);
  cursor: pointer;
  transition: background-color var(--duration-fast) var(--ease-standard);
}

@media (hover: hover) {
  .nav-menu-button:hover {
    background: var(--color-surface-hover);
  }
}

.nav-menu {
  position: absolute;
  top: 100%;
  left: 0;
  right: 0;
  max-height: calc(100dvh - 3.5rem - env(safe-area-inset-top, 0px));
  overflow-y: auto;
  padding: var(--space-2) var(--space-2) var(--space-4);
  background: var(--color-surface);
  border-top: 1px solid var(--color-border);
  box-shadow: var(--shadow-menu);
}

.nav-menu-list {
  margin: 0;
  padding: 0;
  list-style: none;
}

.nav-menu-link {
  display: flex;
  align-items: center;
  gap: var(--space-2);
  min-height: 3rem;
  padding: var(--space-2) var(--space-3);
  color: var(--color-text);
  font-size: var(--text-base);
  text-decoration: none;
  border-radius: var(--radius-md);
  transition: background-color var(--duration-fast) var(--ease-standard);
}

@media (hover: hover) {
  .nav-menu-link:hover {
    background: var(--color-surface-hover);
  }
}

.nav-menu-link[aria-current='page'] {
  font-weight: var(--weight-semibold);
  background: var(--color-surface-pressed);
}

.nav-menu-heading {
  margin: var(--space-3) 0 var(--space-1);
  padding: var(--space-2) var(--space-3) 0;
  border-top: 1px solid var(--color-border);
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  color: var(--color-text-muted);
}

@media (min-width: 840px) {
  .nav-row {
    gap: var(--space-3);
    padding: var(--space-2) var(--space-3) var(--space-2) var(--space-4);
  }

  .nav-logo-short {
    display: none;
  }

  .nav-logo-full {
    display: inline;
  }

  .nav-search {
    max-width: 22rem;
  }

  .nav-links {
    display: block;
    margin-left: auto;
  }

  .nav-menu-button,
  .nav-menu {
    display: none;
  }
}

/* Between 840px and 1200px the row is tight: smaller logo and links leave the search field room */
@media (min-width: 840px) and (max-width: 1199.98px) {
  .nav-row {
    gap: var(--space-2);
  }

  .nav-logo {
    font-size: var(--text-base);
  }

  .nav-list {
    gap: 0;
  }

  .nav-link {
    padding-left: var(--space-2);
    padding-right: var(--space-2);
    font-size: var(--text-sm);
  }
}

/* Menus fade in and drop a few pixels; under reduced motion they only fade */
.nav-pop-enter-active {
  transition: opacity var(--duration-base) var(--ease-standard), transform var(--duration-base) var(--ease-standard);
}

.nav-pop-leave-active {
  transition: opacity var(--duration-fast) var(--ease-exit), transform var(--duration-fast) var(--ease-exit);
}

.nav-pop-enter-from,
.nav-pop-leave-to {
  opacity: 0;
  transform: translateY(calc(-1 * var(--motion-shift)));
}
</style>
