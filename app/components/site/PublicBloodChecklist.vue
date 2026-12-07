<script setup lang="ts">
import type { ChecklistView } from '#shared/types/blood-guide'

defineProps<{ page: ChecklistView }>()
</script>

<template>
  <div class="b-checklist" data-b-checklist>
    <section class="b-section b-print" aria-labelledby="checklist-h">
      <h2 id="checklist-h">Allgemein</h2>
      <ul class="b-checks">
        <li v-for="item in page.items" :key="item.id">
          <label class="b-check">
            <input type="checkbox" :data-b-check="item.id" />
            <span>{{ item.text }}</span>
          </label>
          <div v-if="item.detail" class="p-prose b-check-detail" v-html="item.detail" />
          <p v-if="item.markers.length > 0" class="b-related">
            Betrifft
            <template v-for="(link, index) in item.markers" :key="link.href"
              ><template v-if="index > 0">, </template
              ><a :href="link.href">{{ link.label }}</a></template
            >
          </p>
        </li>
      </ul>
    </section>
    <section v-if="page.panels.length > 0" class="b-section" aria-labelledby="checklist-panels-h">
      <h2 id="checklist-panels-h">Für ein Panel</h2>
      <ul class="r-chips">
        <li v-for="panel in page.panels" :key="panel.slug">
          <a class="r-chip" :href="panel.href" :aria-current="panel.active ? 'true' : undefined">{{
            panel.title
          }}</a>
        </li>
      </ul>
    </section>
    <section v-if="page.panel" class="b-section b-print" aria-labelledby="checklist-panel-h">
      <h2 id="checklist-panel-h">{{ page.panel.title }}</h2>
      <ul class="b-checks">
        <li v-for="item in page.panel.items" :key="item.id">
          <label class="b-check">
            <input type="checkbox" :data-b-check="item.id" />
            <span>{{ item.text }}</span>
          </label>
        </li>
      </ul>
    </section>
    <p class="b-actions">
      <button type="button" class="p-button" hidden data-b-print>Drucken</button>
      <button type="button" class="b-link-button" hidden data-b-checks-clear>
        Häkchen löschen
      </button>
    </p>
  </div>
</template>
