<script setup lang="ts">
import type { BloodPageModel } from '#shared/types/blood-guide'

defineProps<{ model: BloodPageModel }>()
</script>

<template>
  <div class="p-document b-page" :data-unit-system="model.unitSystem" data-blood>
    <PublicBrand :brand="model.brand" :label="model.text.home" tag="header" />
    <nav class="b-crumbs" aria-label="Brotkrumen">
      <ol>
        <li v-for="(crumb, index) in model.crumbs" :key="crumb.href">
          <a
            :href="crumb.href"
            :aria-current="index === model.crumbs.length - 1 ? 'page' : undefined"
            >{{ crumb.label }}</a
          >
        </li>
      </ol>
    </nav>
    <nav v-if="model.nav.length > 0" class="b-nav" aria-label="Blutwerte-Guide">
      <ul>
        <li v-for="item in model.nav" :key="item.href">
          <a :href="item.href" :aria-current="item.current ? 'page' : undefined">{{
            item.label
          }}</a>
        </li>
      </ul>
    </nav>
    <main id="main" class="b-main">
      <header v-if="model.page.view !== 'marker' && model.page.view !== 'chapter'" class="b-hero">
        <h1 class="p-name b-heading">{{ model.heading }}</h1>
        <p v-if="model.intro" class="b-intro">{{ model.intro }}</p>
      </header>
      <div v-if="model.unitToggle" class="b-units" role="group" aria-label="Einheitensystem">
        <span class="b-units-label">Einheiten</span>
        <a
          class="b-units-option"
          :href="model.unitToggle.konventionell"
          data-unit-choice="konventionell"
          :aria-current="model.unitSystem === 'konventionell' ? 'true' : undefined"
          >Konventionell</a
        >
        <a
          class="b-units-option"
          :href="model.unitToggle.SI"
          data-unit-choice="SI"
          :aria-current="model.unitSystem === 'SI' ? 'true' : undefined"
          >SI</a
        >
      </div>
      <PublicBloodIndex
        v-if="model.page.view === 'index'"
        :page="model.page"
        :base="model.basePath"
        :legend="model.legend"
      />
      <PublicBloodMarker
        v-else-if="model.page.view === 'marker'"
        :page="model.page"
        :base="model.basePath"
      />
      <PublicBloodChapter v-else-if="model.page.view === 'chapter'" :page="model.page" />
      <PublicBloodCalculator
        v-else-if="model.page.view === 'calculator'"
        :page="model.page"
        :base="model.basePath"
      />
      <PublicBloodConverter
        v-else-if="model.page.view === 'converter'"
        :page="model.page"
        :base="model.basePath"
      />
      <PublicBloodPatterns
        v-else-if="model.page.view === 'patterns'"
        :page="model.page"
        :base="model.basePath"
      />
      <PublicBloodCompare
        v-else-if="model.page.view === 'compare'"
        :page="model.page"
        :base="model.basePath"
      />
      <PublicBloodPanel
        v-else-if="model.page.view === 'panel'"
        :page="model.page"
        :base="model.basePath"
      />
      <PublicBloodChecklist v-else-if="model.page.view === 'checklist'" :page="model.page" />
      <PublicBloodNetwork v-else-if="model.page.view === 'network'" :page="model.page" />
      <section v-else-if="model.page.view === 'calculators'" aria-label="Rechner">
        <ul class="b-cards">
          <li v-for="item in model.page.items" :key="item.href">
            <a class="b-card" :href="item.href">
              <span class="b-card-title">{{ item.label }}</span>
              <span v-if="item.detail" class="b-card-text">{{ item.detail }}</span>
            </a>
          </li>
        </ul>
      </section>
      <dl v-else-if="model.page.view === 'glossary'" class="b-glossary">
        <template v-for="term in model.page.terms" :key="term.slug">
          <dt :id="term.slug">{{ term.term }}</dt>
          <dd>
            <div class="p-prose" v-html="term.html" />
            <p v-if="term.related.length > 0" class="b-related">
              Siehe
              <template v-for="(link, index) in term.related" :key="link.href"
                ><template v-if="index > 0">, </template
                ><a :href="link.href">{{ link.label }}</a></template
              >
            </p>
          </dd>
        </template>
      </dl>
      <div v-else-if="model.page.view === 'figures'" class="b-figures">
        <PublicBloodFigure v-for="figure in model.page.figures" :id="figure" :key="figure" />
      </div>
      <div v-else-if="model.page.view === 'info'" class="b-info">
        <section
          v-for="section in model.page.sections"
          :id="section.id"
          :key="section.id"
          class="b-section"
        >
          <h2>{{ section.title }}</h2>
          <div class="p-prose" v-html="section.html" />
        </section>
      </div>
    </main>
    <aside class="b-disclaimer" aria-label="Hinweis">
      <p>
        {{ model.footerNote }}
        <a :href="`${model.basePath}/hinweise`">Mehr zu Zweck und Datenschutz</a>
      </p>
    </aside>
    <PublicFooter :footer="model.footer" :text="model.text" :brand="model.brand" />
    <PublicThemeToggle :chrome="model" />
    <PublicToTop :label="model.text.toTop" :icon="model.icons.top" />
  </div>
</template>
