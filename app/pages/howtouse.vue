<template>
  <div class="subpage">
    <article class="subpage-article">
      <h1 class="subpage-title">How to use</h1>
      <div class="richtext" v-html="content"></div>
    </article>
  </div>
</template>

<script setup>
const { content, load } = useWpContent(484)
if (import.meta.server) await load()
onMounted(load)
useSeoMeta({
  title: 'How to use | PublicTransport.is',
  description: 'How to use the PublicTransport.is map: find a place, see the routes that serve it, and book.',
})
</script>
