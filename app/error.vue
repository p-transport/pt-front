<template>
  <NuxtLayout>
    <div class="subpage">
      <article class="subpage-article">
        <h1 class="subpage-title">{{ notFound ? 'This page doesn’t exist.' : 'Something went wrong.' }}</h1>
        <p class="richtext">
          <a href="/" @click.prevent="clearError({ redirect: '/' })">Go to the map</a>
        </p>
      </article>
    </div>
  </NuxtLayout>
</template>

<script setup lang="ts">
import type { NuxtError } from '#app'

const props = defineProps<{ error: NuxtError }>()
const notFound = computed(() => props.error.statusCode === 404)

const title = computed(() => `${notFound.value ? 'Page not found' : 'Error'} | PublicTransport.is`)
useHead({ title })
// An address the static host has no page for loads the app shell and fails
// before head updates resume, so the browser's title is set here as well.
onMounted(() => { document.title = title.value })
</script>
