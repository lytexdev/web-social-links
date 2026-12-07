<script setup lang="ts">
import type { BloodMarkerView } from '#shared/types/blood-guide'

const props = defineProps<{ page: BloodMarkerView; action: string }>()
const data = JSON.stringify({ units: props.page.units, ranges: props.page.rangesRaw })
</script>

<template>
  <section
    id="einordner"
    class="b-section b-gauge"
    aria-labelledby="einordner-h"
    :data-b-gauge="data"
  >
    <h2 id="einordner-h">Werte-Einordner</h2>
    <p class="b-muted">
      Zeigt, wo ein eigener Wert relativ zu den publizierten Bereichen liegt. Keine Bewertung, keine
      Diagnose. Der Wert bleibt im Browser.
    </p>
    <form class="b-gauge-form" method="get" :action="`${action}#einordner`" data-b-gauge-form>
      <div class="b-field">
        <label for="g-wert">Eigener Wert</label>
        <div class="b-field-row">
          <input
            id="g-wert"
            class="r-input"
            name="wert"
            inputmode="decimal"
            autocomplete="off"
            :value="page.gauge.value"
            maxlength="12"
          />
          <select
            v-if="page.gauge.units.length > 1"
            id="g-unit"
            name="unit"
            aria-label="Einheit"
            class="r-input"
          >
            <option
              v-for="unit in page.gauge.units"
              :key="unit"
              :value="unit"
              :selected="unit === page.gauge.unit"
            >
              {{ unit }}
            </option>
          </select>
          <span v-else class="b-unit-fixed">{{ page.gauge.unit }}</span>
          <input
            v-if="page.gauge.units.length <= 1"
            type="hidden"
            name="unit"
            :value="page.gauge.unit"
          />
        </div>
      </div>
      <div class="b-field">
        <label for="g-sex">Geschlecht</label>
        <select id="g-sex" name="sex" class="r-input">
          <option value="" :selected="page.gauge.sex === ''">Alle Bereiche</option>
          <option value="m" :selected="page.gauge.sex === 'm'">Männlich</option>
          <option value="f" :selected="page.gauge.sex === 'f'">Weiblich</option>
        </select>
      </div>
      <div class="b-field">
        <label for="g-age">Alter</label>
        <input
          id="g-age"
          class="r-input"
          name="age"
          inputmode="numeric"
          autocomplete="off"
          maxlength="3"
          :value="page.gauge.age"
        />
      </div>
      <div v-if="page.gauge.phases.length > 0" class="b-field">
        <label for="g-phase">Zyklusphase</label>
        <select id="g-phase" name="phase" class="r-input">
          <option value="" :selected="page.gauge.phase === ''">Keine Angabe</option>
          <option
            v-for="phase in page.gauge.phases"
            :key="phase.value"
            :value="phase.value"
            :selected="page.gauge.phase === phase.value"
          >
            {{ phase.label }}
          </option>
        </select>
      </div>
      <button type="submit" class="p-button" data-b-gauge-submit>Einordnen</button>
    </form>

    <p v-if="page.gauge.missing" class="b-muted">
      Für diese Angaben ist kein passender Bereich hinterlegt.
    </p>
    <div class="b-gauge-chart" data-b-gauge-chart>
      <div
        v-for="(band, index) in page.gauge.bands"
        :key="index"
        class="b-gauge-row"
        :data-type="band.type"
      >
        <span class="b-gauge-label"
          >{{ band.label }} <PublicBloodGrade :grade="band.evidence"
        /></span>
        <svg
          class="b-gauge-track"
          viewBox="0 0 100 12"
          preserveAspectRatio="none"
          aria-hidden="true"
          focusable="false"
        >
          <rect class="b-gauge-base" x="0" y="4" width="100" height="4" rx="2" />
          <rect
            class="b-gauge-band"
            :x="band.from"
            y="2"
            :width="Math.max(0.5, band.to - band.from)"
            height="8"
            rx="2"
          />
          <line
            v-if="page.gauge.marker !== null"
            class="b-gauge-marker"
            :x1="page.gauge.marker"
            :x2="page.gauge.marker"
            y1="0"
            y2="12"
            vector-effect="non-scaling-stroke"
          />
        </svg>
      </div>
      <div v-if="page.gauge.bands.length > 0" class="b-gauge-axis" aria-hidden="true">
        <span>{{ page.gauge.minLabel }}</span
        ><span>{{ page.gauge.unit }}</span
        ><span>{{ page.gauge.maxLabel }}</span>
      </div>
    </div>
    <ul class="b-gauge-text" role="status" aria-live="polite" data-b-gauge-text>
      <li v-for="(statement, index) in page.gauge.statements" :key="index">{{ statement }}</li>
    </ul>
    <button type="button" class="b-link-button" hidden data-b-gauge-clear>Eingabe löschen</button>
  </section>
</template>
