<template>
  <!-- The banner comes first in the page, so a keyboard user meets it before
       the map; the settings button comes last, after the page's content.
       Server rendering supports `body` and `#teleports` targets. -->
  <Teleport to="body">
    <Transition name="cookie-slide">
      <div v-if="visible" class="cookie-banner" role="dialog" aria-label="Cookie consent" aria-live="polite">
        <div class="cookie-inner">
          <div class="cookie-text">
            <p>
              We use cookies to improve your experience and analyse site traffic.
              <NuxtLink to="/cookies" class="cookie-link">Learn more</NuxtLink>
            </p>
          </div>
          <div class="cookie-actions">
            <button class="btn-reject" @click="reject">Reject non-essential</button>
            <button class="btn-accept" @click="accept">Accept all</button>
          </div>
        </div>
      </div>
    </Transition>
  </Teleport>
  <Teleport to="#teleports">
    <Transition name="cookie-slide">
      <!-- The map page has the link in its credit line instead, clear of the sheet. -->
      <NuxtLink v-if="!visible && settled && !onMap" to="/cookies" class="cookie-settings-btn" aria-label="Cookie settings">
        <Cookie :size="18" aria-hidden="true" />
      </NuxtLink>
    </Transition>
  </Teleport>
</template>

<script setup lang="ts">
import { computed, ref, onMounted } from 'vue'
import { Cookie } from '@lucide/vue'
import { CONSENT_ACCEPTED, CONSENT_REJECTED, storeConsent, storedConsent, useConsentBanner } from '~/composables/useConsent'

// Shared, so the cookie page can bring the banner back when the choice is cleared.
const visible = useConsentBanner()
// Every map address is the one page keyed `map`.
const route = useRoute()
const onMap = computed(() => route.meta.key === 'map')
const settled = ref(false) // true once a choice has been stored

onMounted(() => {
  if (storedConsent()) settled.value = true
  else visible.value = true
})

function accept() {
  storeConsent(CONSENT_ACCEPTED)
  visible.value = false
  settled.value = true
}

function reject() {
  storeConsent(CONSENT_REJECTED)
  visible.value = false
  settled.value = true
}
</script>

<style scoped>
.cookie-banner {
  position: fixed;
  bottom: calc(var(--space-5) + env(safe-area-inset-bottom, 0px));
  left: 50%;
  transform: translateX(-50%);
  z-index: 1000;
  width: calc(100% - 2 * var(--space-4));
  max-width: 47.5rem;
  max-height: calc(100dvh - 2 * var(--space-5));
  overflow-y: auto;
  padding: var(--space-4) var(--space-5);
  background: var(--color-surface);
  border-radius: var(--radius-lg);
  box-shadow: var(--shadow-dialog);
}

.cookie-inner {
  display: flex;
  align-items: center;
  gap: var(--space-4);
  flex-wrap: wrap;
}

.cookie-text {
  flex: 1;
  min-width: 12.5rem;
  font-size: var(--text-sm);
  line-height: var(--leading-normal);
  color: var(--color-text);
}

.cookie-text p {
  margin: 0;
}

.cookie-link {
  color: var(--color-text);
  text-decoration: underline;
  text-underline-offset: 0.15em;
  white-space: nowrap;
}

@media (hover: hover) {
  .cookie-link:hover {
    text-decoration-thickness: 2px;
  }
}

.cookie-actions {
  display: flex;
  gap: var(--space-2);
  flex-shrink: 0;
  flex-wrap: wrap;
}

.btn-reject,
.btn-accept {
  min-height: 2.75rem;
  padding: var(--space-2) var(--space-4);
  font: inherit;
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  border-radius: var(--radius-md);
  cursor: pointer;
  white-space: nowrap;
  transition: background-color var(--duration-fast) var(--ease-standard);
}

.btn-reject {
  color: var(--color-text);
  background: var(--color-surface);
  border: 1px solid var(--color-border-strong);
}

@media (hover: hover) {
  .btn-reject:hover {
    background: var(--color-surface-hover);
  }
}

/* Equal weight: accepting is not the view's primary action. */
.btn-accept {
  color: var(--color-text);
  background: var(--color-surface);
  border: 1px solid var(--color-border-strong);
}

@media (hover: hover) {
  .btn-accept:hover {
    background: var(--color-surface-hover);
  }
}

/* Persistent cookie settings button */
.cookie-settings-btn {
  position: fixed;
  bottom: calc(var(--space-5) + env(safe-area-inset-bottom, 0px));
  left: calc(var(--space-5) + env(safe-area-inset-left, 0px));
  z-index: 1000;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 2.75rem;
  height: 2.75rem;
  color: var(--color-text-secondary);
  background: var(--color-surface);
  border-radius: var(--radius-full);
  box-shadow: var(--shadow-menu);
  transition: background-color var(--duration-fast) var(--ease-standard), color var(--duration-fast) var(--ease-standard);
}

@media (hover: hover) {
  .cookie-settings-btn:hover {
    color: var(--color-text);
    background: var(--color-surface-hover);
  }
}

/* Slides up a few pixels and fades; under reduced motion it only fades */
.cookie-slide-enter-active,
.cookie-slide-leave-active {
  transition: opacity var(--duration-slow) var(--ease-standard), transform var(--duration-slow) var(--ease-standard);
}

.cookie-slide-enter-from,
.cookie-slide-leave-to {
  opacity: 0;
}

.cookie-banner.cookie-slide-enter-from,
.cookie-banner.cookie-slide-leave-to {
  transform: translateX(-50%) translateY(calc(2 * var(--motion-shift)));
}

@media (max-width: 480px) {
  .cookie-banner {
    bottom: calc(var(--space-4) + env(safe-area-inset-bottom, 0px));
  }

  .cookie-settings-btn {
    bottom: calc(var(--space-4) + env(safe-area-inset-bottom, 0px));
    left: calc(var(--space-4) + env(safe-area-inset-left, 0px));
  }

  .cookie-inner {
    flex-direction: column;
    align-items: stretch;
  }

  .cookie-actions {
    flex-direction: column;
  }

  .btn-reject,
  .btn-accept {
    width: 100%;
    text-align: center;
  }
}
</style>
