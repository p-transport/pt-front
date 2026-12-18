<!--
  The mode filter (spec, "Interface decisions"): three toggles, bus, ferry and
  flight, each a button with a pressed state.

  Props: `filter`, which choices are on. Emits `toggle` with the choice.
-->
<template>
  <div class="mode-filter" role="group" aria-label="Show on the map">
    <button
      v-for="c in choices"
      :key="c.choice"
      type="button"
      class="mode-toggle"
      :aria-pressed="filter[c.choice]"
      :title="c.label"
      @click="emit('toggle', c.choice)"
    >
      <!-- On is told by the check as well as the fill. -->
      <Check v-if="filter[c.choice]" :size="14" :stroke-width="3" aria-hidden="true" />
      <component :is="c.icon" :size="20" aria-hidden="true" />
      <span class="mode-label">{{ c.label }}</span>
    </button>
  </div>
</template>

<script setup lang="ts">
import { Bus, Check, Plane, Ship } from '@lucide/vue'
import type { FilterChoice, ModeFilter } from '~~/shared/utils/selection'

defineProps<{ filter: ModeFilter }>()
const emit = defineEmits<{ toggle: [choice: FilterChoice] }>()

const choices: { choice: FilterChoice, label: string, icon: typeof Bus }[] = [
  { choice: 'bus', label: 'Bus', icon: Bus },
  { choice: 'ferry', label: 'Ferry', icon: Ship },
  { choice: 'flight', label: 'Flight', icon: Plane },
]
</script>

<style scoped>
.mode-filter {
  display: flex;
  border-radius: var(--radius-md);
  box-shadow: var(--shadow-panel);
}

.mode-toggle {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: var(--space-2);
  min-width: 44px;
  min-height: 44px;
  padding: 0 var(--space-3);
  border: 1px solid var(--color-border-strong);
  background: var(--color-surface);
  color: var(--color-text);
  font: inherit;
  font-size: var(--text-sm);
  font-weight: var(--weight-semibold);
  cursor: pointer;
  transition: background-color var(--duration-fast) var(--ease-standard);
}

.mode-toggle + .mode-toggle {
  margin-left: -1px;
}

.mode-toggle:first-child {
  border-radius: var(--radius-md) 0 0 var(--radius-md);
}

.mode-toggle:last-child {
  border-radius: 0 var(--radius-md) var(--radius-md) 0;
}

@media (hover: hover) {
  .mode-toggle:hover {
    background: var(--color-surface-hover);
  }
}

/* On: the filled state, with a check before the icon as well as the fill. */
.mode-toggle[aria-pressed='true'] {
  background: var(--color-text);
  border-color: var(--color-text);
  color: var(--color-surface);
}

@media (hover: hover) {
  .mode-toggle[aria-pressed='true']:hover {
    background: var(--color-text-secondary);
  }
}

.mode-toggle:focus-visible {
  position: relative;
  outline: 2px solid var(--color-focus);
  outline-offset: 2px;
}

/* Icons alone on narrow screens, so the filter clears the buttons top right. */
.mode-label {
  display: none;
}

@media (min-width: 480px) {
  .mode-label {
    display: inline;
  }
}
</style>
