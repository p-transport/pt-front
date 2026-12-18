<template>
  <div class="app-shell">
    <a href="#main" class="skip-link">Skip to content</a>
    <Navbar />
    <main id="main" tabindex="-1" class="app-main">
      <slot />
    </main>
    <CookieBanner />
  </div>
</template>

<script setup>
import CookieBanner from '~/components/CookieBanner.vue'

const wp434 = useWpContent(434)
const wp484 = useWpContent(484)

onMounted(() => {
  wp434.load()
  wp484.load()
})
</script>

<style>
.app-shell {
  min-height: 100vh;
  min-height: 100dvh;
  display: flex;
  flex-direction: column;
  background: var(--color-canvas);
}

.app-main {
  flex-grow: 1;
  padding-left: env(safe-area-inset-left, 0px);
  padding-right: env(safe-area-inset-right, 0px);
  padding-bottom: env(safe-area-inset-bottom, 0px);
}

.app-main:focus {
  outline: none;
}

.skip-link {
  position: absolute;
  top: var(--space-2);
  left: var(--space-2);
  z-index: 100;
  padding: var(--space-2) var(--space-4);
  background: var(--color-action);
  color: var(--color-on-action);
  font-weight: var(--weight-semibold);
  border-radius: var(--radius-md);
  transform: translateY(-200%);
}

.skip-link:focus {
  transform: none;
}
</style>
