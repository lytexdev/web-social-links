<script setup lang="ts">
import type { CalculatorView } from '#shared/types/blood-guide'

const props = defineProps<{ page: CalculatorView; base: string }>()
const digits = JSON.stringify(props.page.digits)
</script>

<template>
  <div class="b-calculator" :data-b-calculator="page.id" :data-b-digits="digits">
    <form class="b-calc-form" method="get" :action="`${base}/rechner/${page.id}`" data-b-calc-form>
      <div v-for="field in page.fields" :key="field.key" class="b-field">
        <label :for="`c-${field.key}`">{{ field.label }}</label>
        <div class="b-field-row">
          <input
            :id="`c-${field.key}`"
            class="r-input"
            :name="field.key"
            inputmode="decimal"
            autocomplete="off"
            maxlength="12"
            :value="field.value"
            :aria-describedby="field.hint ? `c-${field.key}-hint` : undefined"
          />
          <select
            v-if="field.units.length > 1"
            :name="`${field.key}Unit`"
            class="r-input"
            :aria-label="`Einheit ${field.label}`"
          >
            <option
              v-for="unit in field.units"
              :key="unit"
              :value="unit"
              :selected="unit === field.unit"
            >
              {{ unit }}
            </option>
          </select>
          <template v-else>
            <span class="b-unit-fixed">{{ field.units[0] }}</span>
            <input type="hidden" :name="`${field.key}Unit`" :value="field.units[0]" />
          </template>
        </div>
        <p v-if="field.hint" :id="`c-${field.key}-hint`" class="b-hint">{{ field.hint }}</p>
      </div>
      <div v-for="select in page.selects" :key="select.key" class="b-field">
        <label :for="`c-${select.key}`">{{ select.label }}</label>
        <select :id="`c-${select.key}`" :name="select.key" class="r-input">
          <option
            v-for="option in select.options"
            :key="option.value"
            :value="option.value"
            :selected="option.value === select.value"
          >
            {{ option.label }}
          </option>
        </select>
      </div>
      <button type="submit" class="p-button" data-b-calc-submit>Berechnen</button>
    </form>

    <section class="b-section b-results" aria-labelledby="ergebnis-h">
      <h2 id="ergebnis-h">Ergebnis</h2>
      <p class="b-muted" :hidden="page.ready" data-b-calc-empty>
        Werte eingeben, um das Ergebnis zu sehen.
      </p>
      <dl class="b-result-list" role="status" aria-live="polite">
        <div
          v-for="output in page.outputs"
          :key="output.key + output.unit"
          class="b-result"
          :hidden="output.hidden"
          :data-b-when="output.when ?? undefined"
          data-b-output
        >
          <dt>{{ output.label }}</dt>
          <dd>
            <span :data-b-value="output.key">{{ output.value }}</span>
            <span v-if="output.unit">{{ output.unit }}</span>
          </dd>
        </div>
      </dl>
      <ul class="b-notes">
        <li
          v-for="(note, index) in page.notes"
          :key="index"
          :hidden="note.hidden"
          :data-b-when="note.when ?? undefined"
        >
          {{ note.text }}
        </li>
      </ul>
      <button type="button" class="b-link-button" hidden data-b-calc-clear>Eingabe löschen</button>
    </section>

    <section class="b-section" aria-labelledby="formel-h">
      <h2 id="formel-h">Formel</h2>
      <ul class="b-formula">
        <li v-for="(line, index) in page.formula" :key="index">
          <code>{{ line }}</code>
        </li>
      </ul>
    </section>

    <section v-if="page.markers.length > 0" class="b-section" aria-labelledby="calc-markers-h">
      <h2 id="calc-markers-h">Zugehörige Marker</h2>
      <ul class="r-chips">
        <li v-for="link in page.markers" :key="link.href">
          <a class="r-chip" :href="link.href">{{ link.label }}</a>
        </li>
      </ul>
    </section>

    <PublicBloodSources :sources="page.sources" />
  </div>
</template>
