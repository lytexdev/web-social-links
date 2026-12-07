<script setup lang="ts">
import type { CompareView } from '#shared/types/blood-guide'

defineProps<{ page: CompareView; base: string }>()
const slots = [0, 1, 2]
</script>

<template>
  <div class="b-compare">
    <form class="b-calc-form" method="get" :action="`${base}/vergleich`" data-b-compare-form>
      <div v-for="slot in slots" :key="slot" class="b-field">
        <label :for="`v-${slot}`">Marker {{ slot + 1 }}</label>
        <select :id="`v-${slot}`" class="r-input" data-b-compare-slot>
          <option value="">Keiner</option>
          <option
            v-for="option in page.options"
            :key="option.value"
            :value="option.value"
            :selected="page.selected[slot] === option.value"
          >
            {{ option.label }}
          </option>
        </select>
      </div>
      <input type="hidden" name="m" :value="page.selected.join(',')" data-b-compare-value />
      <button type="submit" class="p-button">Vergleichen</button>
    </form>
    <p v-if="page.presets.length > 0" class="b-related">
      Häufige Vergleiche:
      <template v-for="(preset, index) in page.presets" :key="preset.href"
        ><template v-if="index > 0"> · </template
        ><a :href="preset.href">{{ preset.label }}</a></template
      >
    </p>
    <div v-if="page.columns.length > 0" class="b-table-wrap">
      <table class="b-table b-compare-table">
        <thead>
          <tr>
            <th scope="col"><span class="b-visually-hidden">Merkmal</span></th>
            <th v-for="column in page.columns" :key="column.slug" scope="col">
              <a :href="column.href">{{ column.name }}</a>
            </th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(row, index) in page.columns[0]?.rows ?? []" :key="row.label">
            <th scope="row">{{ row.label }}</th>
            <td
              v-for="column in page.columns"
              :key="column.slug"
              v-html="column.rows[index]?.html ?? ''"
            />
          </tr>
        </tbody>
      </table>
    </div>
    <p v-else class="b-muted">Zwei oder drei Marker auswählen.</p>
  </div>
</template>
