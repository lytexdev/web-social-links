<script setup lang="ts">
import type { IndexListModel } from '#shared/types/public'

defineProps<{ model: IndexListModel }>()
</script>

<template>
  <div class="p-document r-page">
    <PublicBrand :brand="model.brand" :label="model.text.home" tag="header" />
    <a :href="model.back.href" class="p-back"
      ><span aria-hidden="true" v-html="model.icons.back" />{{ model.back.label }}</a
    >
    <main id="main">
      <header class="r-hero">
        <h1 class="r-title">{{ model.heading }}</h1>
        <p v-if="model.intro" class="r-intro">{{ model.intro }}</p>
      </header>
      <ol class="r-list c-index">
        <li v-for="item in model.items" :key="item.href">
          <a class="r-row" :href="item.href">
            <span class="r-row-main">
              <span class="r-row-title">{{ item.title }}</span>
              <span v-if="item.intro" class="r-row-topics">{{ item.intro }}</span>
            </span>
            <span class="p-arrow r-row-arrow" aria-hidden="true" v-html="model.icons.chevron" />
          </a>
        </li>
      </ol>
    </main>
    <PublicFooter :footer="model.footer" :text="model.text" :brand="model.brand" />
    <PublicThemeToggle :chrome="model" />
    <PublicToTop :label="model.text.toTop" :icon="model.icons.top" />
  </div>
</template>
