<script setup lang="ts">
import type { PanelView } from '#shared/types/blood-guide'

defineProps<{ page: PanelView; base: string }>()
</script>

<template>
  <div class="b-panel">
    <nav class="b-subnav" aria-label="Ziele">
      <ul class="b-cards">
        <li v-for="panel in page.panels" :key="panel.slug">
          <a class="b-card" :href="panel.href" :aria-current="panel.active ? 'true' : undefined">
            <span class="b-card-title">{{ panel.title }}</span>
          </a>
        </li>
      </ul>
    </nav>
    <p v-if="page.panels.length === 0" class="b-muted">Noch keine Panels hinterlegt.</p>
    <section v-if="page.active" class="b-section b-print" aria-labelledby="panel-h">
      <h2 id="panel-h">{{ page.active.title }}</h2>
      <div class="p-prose" v-html="page.active.intro" />
      <h3>Vorbereitung</h3>
      <ul class="b-list">
        <li v-for="(line, index) in page.active.summary" :key="index">{{ line }}</li>
      </ul>
      <div class="b-table-wrap">
        <table class="b-table">
          <thead>
            <tr>
              <th scope="col">Marker</th>
              <th scope="col">Matrix</th>
              <th scope="col">Nüchtern</th>
              <th scope="col">Tageszeit und Training</th>
              <th scope="col">Fingerprick</th>
            </tr>
          </thead>
          <tbody>
            <tr v-for="marker in page.active.markers" :key="marker.slug">
              <th scope="row">
                <a :href="marker.href">{{ marker.name }}</a>
              </th>
              <td>{{ marker.matrix }}</td>
              <td>{{ marker.fasting }}</td>
              <td>
                <span v-if="marker.timeOfDay">{{ marker.timeOfDay }}</span>
                <span v-if="marker.trainingPause"> {{ marker.trainingPause }}</span>
              </td>
              <td>{{ marker.fingerprick }}</td>
            </tr>
          </tbody>
        </table>
      </div>
      <ul v-if="page.active.notes.length > 0" class="b-notes">
        <li v-for="(note, index) in page.active.notes" :key="index">{{ note }}</li>
      </ul>
      <p class="b-actions">
        <button type="button" class="p-button" hidden data-b-print>
          Drucken oder als PDF speichern
        </button>
        <a :href="`${base}/checkliste?ziel=${page.active.slug}`">Checkliste für dieses Panel</a>
      </p>
      <PublicBloodSources :sources="page.active.sources" />
    </section>
  </div>
</template>
