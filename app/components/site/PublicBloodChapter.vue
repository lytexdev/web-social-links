<script setup lang="ts">
import type { BloodChapterView } from '#shared/types/blood-guide'

defineProps<{ page: BloodChapterView }>()
</script>

<template>
  <article class="b-article">
    <div class="b-layout">
      <aside class="b-toc" aria-labelledby="b-toc-h">
        <h2 id="b-toc-h" class="p-label">Inhalt</h2>
        <ol>
          <li v-for="entry in page.toc" :key="entry.id">
            <a :href="`#${entry.id}`" data-b-toc>{{ entry.label }}</a>
          </li>
        </ol>
      </aside>
      <div class="b-body">
        <header class="b-hero">
          <p class="p-label">
            <a :href="page.category.href">{{ page.category.label }}</a>
          </p>
          <h1 class="p-name b-heading">{{ page.title }}</h1>
          <ul class="b-facts">
            <li v-if="page.evidence">
              <span class="b-fact-label">Evidenz</span> <PublicBloodGrade :grade="page.evidence" />
            </li>
            <li>
              <span class="b-fact-label">Geprüft</span>
              <time :datetime="page.lastReviewedIso">{{ page.lastReviewed }}</time>
            </li>
          </ul>
          <div class="p-prose b-summary" v-html="page.summary" />
        </header>
        <section v-if="page.tldr.length > 0" id="kurz" class="b-tldr" aria-labelledby="kurz-h">
          <h2 id="kurz-h">Kurz gesagt</h2>
          <ul>
            <li v-for="(line, index) in page.tldr" :key="index">{{ line }}</li>
          </ul>
        </section>
        <section
          v-for="section in page.sections"
          :id="section.id"
          :key="section.id"
          class="b-section"
        >
          <h2>{{ section.title }}</h2>
          <figure v-if="section.image" class="b-photo">
            <PublicPicture :image="section.image" />
          </figure>
          <div class="p-prose" v-html="section.html" />
        </section>
        <section
          v-if="page.figures.length > 0"
          id="grafiken"
          class="b-section"
          aria-labelledby="grafiken-h"
        >
          <h2 id="grafiken-h">Grafiken</h2>
          <PublicBloodFigure v-for="figure in page.figures" :id="figure" :key="figure" />
        </section>
        <section
          v-if="page.markers.length > 0"
          id="marker"
          class="b-section"
          aria-labelledby="marker-h"
        >
          <h2 id="marker-h">Marker</h2>
          <ul class="r-list">
            <li v-for="marker in page.markers" :key="marker.href">
              <a class="r-row" :href="marker.href">
                <span class="r-row-main">
                  <span class="r-row-title">{{ marker.label }}</span>
                  <span class="r-row-meta"><PublicBloodGrade :grade="marker.evidence" /></span>
                </span>
              </a>
            </li>
          </ul>
        </section>
        <PublicBloodSources :sources="page.sources" />
      </div>
    </div>
  </article>
</template>
