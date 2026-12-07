<script setup lang="ts">
import type { ConverterView } from '#shared/types/blood-guide'

const props = defineProps<{ page: ConverterView; base: string }>()
const units = JSON.stringify(
  Object.fromEntries(props.page.analytes.map((entry) => [entry.value, entry.units])),
)
</script>

<template>
  <div class="b-calculator" data-b-converter :data-b-units="units">
    <form
      class="b-calc-form"
      method="get"
      :action="`${base}/rechner/einheiten`"
      data-b-converter-form
    >
      <div class="b-field">
        <label for="u-analyt">Analyt</label>
        <select id="u-analyt" name="analyt" class="r-input">
          <option
            v-for="entry in page.analytes"
            :key="entry.value"
            :value="entry.value"
            :selected="entry.value === page.analyte"
          >
            {{ entry.label }}
          </option>
        </select>
      </div>
      <div class="b-field">
        <label for="u-wert">Wert</label>
        <div class="b-field-row">
          <input
            id="u-wert"
            class="r-input"
            name="wert"
            inputmode="decimal"
            autocomplete="off"
            maxlength="12"
            :value="page.value"
          />
          <select name="von" class="r-input" aria-label="Ausgangseinheit">
            <option
              v-for="unit in page.analytes.find((entry) => entry.value === page.analyte)?.units ??
              []"
              :key="unit"
              :value="unit"
              :selected="unit === page.from"
            >
              {{ unit }}
            </option>
          </select>
        </div>
      </div>
      <button type="submit" class="p-button" data-b-calc-submit>Umrechnen</button>
    </form>
    <section class="b-section b-results" aria-labelledby="umrechnung-h">
      <h2 id="umrechnung-h">Ergebnis</h2>
      <dl class="b-result-list" role="status" aria-live="polite" data-b-converter-results>
        <div v-for="row in page.results" :key="row.unit" class="b-result">
          <dt>{{ row.unit }}</dt>
          <dd>{{ row.value }}</dd>
        </div>
      </dl>
      <p v-if="page.note" class="b-muted">{{ page.note }}</p>
      <p v-if="page.approximate" class="b-muted">{{ page.approximate }}</p>
    </section>
    <PublicBloodSources :sources="page.sources" />
  </div>
</template>
