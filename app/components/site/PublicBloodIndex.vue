<script setup lang="ts">
import type { BloodIndexView } from '#shared/types/blood-guide'

defineProps<{
  page: BloodIndexView
  base: string
  legend: Array<{ grade: string; text: string }>
}>()
</script>

<template>
  <div class="b-index">
    <form class="b-search" role="search" method="get" :action="base" data-b-search-form>
      <label for="b-q" class="b-search-label">Marker, Abkürzung oder Begriff suchen</label>
      <div class="b-search-row">
        <input
          id="b-q"
          class="r-input"
          type="search"
          name="q"
          :value="page.query.q"
          placeholder="z. B. Zuckerwert, LDL, Fingerprick"
          autocomplete="off"
          enterkeyhint="search"
          maxlength="100"
          aria-controls="b-suggest"
          aria-autocomplete="list"
          data-b-search
        />
        <template v-for="(value, key) in page.query" :key="key">
          <input v-if="key !== 'q'" type="hidden" :name="key" :value="value" />
        </template>
        <button type="submit" class="p-button">Suchen</button>
      </div>
      <ul
        id="b-suggest"
        class="b-suggest"
        role="listbox"
        aria-label="Vorschläge"
        hidden
        data-b-suggest
      />
      <p class="b-visually-hidden" role="status" aria-live="polite" data-b-suggest-status />
    </form>

    <section class="b-bookmarks" aria-labelledby="b-bookmarks-h" hidden data-b-bookmarks>
      <h2 id="b-bookmarks-h" class="p-label">Gemerkte Marker</h2>
      <ul class="r-chips" data-b-bookmark-list />
      <button type="button" class="b-link-button" data-b-bookmarks-clear>
        Alle gemerkten Marker löschen
      </button>
    </section>

    <nav class="b-categories" aria-label="Kategorien">
      <ul>
        <li v-for="category in page.categories" :key="category.id">
          <a
            class="b-category"
            :href="category.href"
            :aria-current="page.query.kategorie === category.id ? 'true' : undefined"
            :data-empty="category.count === 0 ? '' : undefined"
          >
            <span class="b-category-icon" aria-hidden="true" v-html="category.icon" />
            <span class="b-category-title">{{ category.title }}</span>
            <span class="b-category-count">{{ category.count }}</span>
          </a>
        </li>
      </ul>
    </nav>

    <details
      class="b-filters"
      :open="Object.keys(page.query).some((key) => key !== 'q' && key !== 'kategorie')"
    >
      <summary class="r-filter-label">Filter</summary>
      <div v-for="group in page.filters" :key="group.key" class="b-filter-group">
        <h2 class="p-label">{{ group.label }}</h2>
        <ul class="r-chips">
          <li v-for="option in group.options" :key="option.value">
            <a
              class="r-chip"
              :href="option.href"
              :aria-current="option.active ? 'true' : undefined"
              :data-empty="option.count === 0 ? '' : undefined"
              >{{ option.label }} <span class="r-chip-count">{{ option.count }}</span></a
            >
          </li>
        </ul>
      </div>
    </details>

    <div class="r-status">
      <p class="r-count" role="status">{{ page.shown }} von {{ page.total }} Einträgen</p>
      <a v-if="page.resetHref" class="r-reset" :href="page.resetHref">Filter zurücksetzen</a>
    </div>

    <p v-if="page.groups.length === 0" class="r-empty">
      Keine Treffer. Andere Schreibweise, Abkürzung oder englischen Namen versuchen.
    </p>

    <section
      v-for="group in page.groups"
      :key="group.id"
      class="r-group"
      :aria-labelledby="`b-group-${group.id}`"
    >
      <h2 :id="`b-group-${group.id}`" class="p-label r-group-label">{{ group.title }}</h2>
      <ul class="r-list">
        <li v-for="item in group.items" :key="item.slug">
          <a class="r-row" :href="item.href">
            <span class="r-row-main">
              <span class="r-row-title">{{ item.name }}</span>
              <span class="r-row-meta">
                <PublicBloodGrade v-if="item.evidence" :grade="item.evidence" />
                <span v-if="item.detail">{{ item.detail }}</span>
                <span v-if="item.matrix">{{ item.matrix }}</span>
              </span>
            </span>
          </a>
        </li>
      </ul>
    </section>

    <section v-if="page.methods.length > 0" class="b-section" aria-labelledby="b-methods-h">
      <h2 id="b-methods-h">Methodik</h2>
      <ul class="b-cards">
        <li v-for="item in page.methods" :key="item.href">
          <a class="b-card" :href="item.href"
            ><span class="b-card-title">{{ item.label }}</span></a
          >
        </li>
      </ul>
    </section>

    <section class="b-section" aria-labelledby="b-tools-h">
      <h2 id="b-tools-h">Werkzeuge</h2>
      <ul class="b-cards">
        <li v-for="item in page.tools" :key="item.href">
          <a class="b-card" :href="item.href">
            <span class="b-card-title">{{ item.label }}</span>
            <span class="b-card-text">{{ item.detail }}</span>
          </a>
        </li>
      </ul>
    </section>

    <section class="b-section" aria-labelledby="b-legend-h">
      <h2 id="b-legend-h">Evidenzgrade</h2>
      <dl class="b-legend">
        <template v-for="entry in legend" :key="entry.grade">
          <dt><PublicBloodGrade :grade="entry.grade" /></dt>
          <dd>{{ entry.text }}</dd>
        </template>
      </dl>
    </section>
  </div>
</template>
