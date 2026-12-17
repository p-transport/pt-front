<template>
  <div class="subpage">
    <article class="subpage-article">
      <h1 class="subpage-title">About</h1>
      <div class="richtext" v-html="content"></div>

      <ul class="about-partners">
        <li>
          <a href="http://www.hjolafaerni.is/" target="_blank" rel="noopener" class="about-partner">
            <img src="/logos/hjolafaerni.png" alt="Hjólafærni á Íslandi (opens in a new tab)">
          </a>
        </li>
        <li class="about-partner">
          <img src="/logos/hugarflug.png" alt="Hugarflug">
        </li>
        <li class="about-partner">
          <img src="/logos/leidalykill.png" alt="Leiðalykill">
        </li>
        <li>
          <a href="http://www.vegagerdin.is/" target="_blank" rel="noopener" class="about-partner">
            <img src="/logos/vegagerdin.png" alt="Vegagerðin (opens in a new tab)">
          </a>
        </li>
        <li>
          <a href="http://www.ferdamalastofa.is/" target="_blank" rel="noopener" class="about-partner">
            <img src="/logos/istourist.png" alt="Icelandic Tourist Board (opens in a new tab)">
          </a>
        </li>
      </ul>
    </article>
  </div>
</template>

<script setup>
const { content, load } = useWpContent(434)
if (import.meta.server) await load()
onMounted(load)
useSeoMeta({
  title: 'About | PublicTransport.is',
  description: 'About PublicTransport.is, the map of scheduled public transport in Iceland, and the partners behind it.',
})
</script>

<style>
.about-partners {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(8.5rem, 1fr));
  gap: var(--space-5);
  align-items: center;
  margin: var(--space-7) 0 0;
  padding: var(--space-5) 0 0;
  border-top: 1px solid var(--color-border);
  list-style: none;
}

.about-partner {
  display: block;
  border-radius: var(--radius-sm);
}

.about-partner img {
  display: block;
  max-width: 100%;
  height: auto;
}

a.about-partner {
  transition: opacity var(--duration-fast) var(--ease-standard);
}

@media (hover: hover) {
  a.about-partner:hover {
    opacity: 0.8;
  }
}
</style>
