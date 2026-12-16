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
onMounted(load)
</script>
