<script setup lang="ts">
import type { CalculatorPageModel } from '#shared/types/public'
import {
  DOSE_UNITS,
  PEPTIDE_FIELDS,
  SYRINGE,
  SYRINGE_SCALES,
  syringeFill,
} from '#shared/calc/peptide.js'

const props = defineProps<{ model: CalculatorPageModel }>()
const t = computed(() => props.model.labels.peptide)
const scales = SYRINGE_SCALES as Array<{ key: string; unitsPerMl: number }>
const doseUnits = DOSE_UNITS as string[]
type Field = { min: number; max: number; step: number }
const fields = PEPTIDE_FIELDS as Record<'vial' | 'solvent' | 'dose', Field>
const ticks = Array.from({ length: 19 }, (_, index) => index + 1)
const bar = SYRINGE as { start: number; span: number; seal: number }
const fillWidth = computed(() => syringeFill(props.model.fill) as number)
const sealX = computed(() => bar.start + fillWidth.value)

function format(template: string, values: Record<string, string>): string {
  return template.replace(/\{(\w+)\}/g, (_, key: string) => values[key] ?? '')
}
</script>

<template>
  <div class="c-grid">
    <div class="c-inputs">
      <p class="p-label c-inputs-label">{{ model.labels.common.inputs }}</p>
      <PublicCalcStep :index="1" :title="t.groupVial" :step="model.labels.common.step">
        <p class="c-field">
          <label for="c-vial">{{ t.vial }}</label>
          <input
            id="c-vial"
            class="c-input"
            type="number"
            name="vial"
            inputmode="decimal"
            aria-describedby="c-vial-hint"
            :min="fields.vial.min"
            :max="fields.vial.max"
            :step="fields.vial.step"
            :value="model.form.vial"
          />
          <span id="c-vial-hint" class="c-hint">{{ t.vialHint }}</span>
        </p>
        <p class="c-field">
          <label for="c-solvent">{{ t.solvent }}</label>
          <input
            id="c-solvent"
            class="c-input"
            type="number"
            name="solvent"
            inputmode="decimal"
            aria-describedby="c-solvent-hint"
            :min="fields.solvent.min"
            :max="fields.solvent.max"
            :step="fields.solvent.step"
            :value="model.form.solvent"
          />
          <span id="c-solvent-hint" class="c-hint">{{ t.solventHint }}</span>
        </p>
      </PublicCalcStep>
      <PublicCalcStep :index="2" :title="t.groupDose" :step="model.labels.common.step">
        <p class="c-field">
          <label for="c-dose">{{ t.dose }}</label>
          <span class="c-pair">
            <input
              id="c-dose"
              class="c-input"
              type="number"
              name="dose"
              inputmode="decimal"
              :min="fields.dose.min"
              :max="fields.dose.max"
              :step="fields.dose.step"
              :value="model.form.dose"
            />
            <select name="unit" class="c-input c-unit" :aria-label="t.unit">
              <option
                v-for="item in doseUnits"
                :key="item"
                :value="item"
                :selected="model.form.unit === item"
              >
                {{ t.units[item] }}
              </option>
            </select>
          </span>
        </p>
      </PublicCalcStep>
      <PublicCalcStep :index="3" :title="t.groupDevice" :step="model.labels.common.step" wide>
        <p class="c-field c-field-wide" data-calc-when="isSyringe" :hidden="model.flags.isSpray">
          <label for="c-scale">{{ t.syringe }}</label>
          <span class="c-pair">
            <select id="c-scale" name="scale" class="c-input" aria-describedby="c-scale-hint">
              <option
                v-for="item in scales"
                :key="item.key"
                :value="item.key"
                :selected="model.form.scale === item.key"
              >
                {{ t.scales[item.key] }}
              </option>
            </select>
            <select name="size" class="c-input" :aria-label="t.size">
              <option
                v-for="item in model.sizes"
                :key="item.value"
                :value="item.value"
                :selected="Number(model.form.size) === item.value"
              >
                {{
                  format(t.sizeOption, {
                    ml: item.label,
                    units: String(item.value * Number(model.form.unitsPerMl ?? 100)),
                  })
                }}
              </option>
            </select>
          </span>
          <span id="c-scale-hint" class="c-hint">{{ t.scaleHint }}</span>
        </p>
        <p class="c-field" data-calc-when="isSpray" :hidden="!model.flags.isSpray">
          <label for="c-spray">{{ t.sprayVolume }}</label>
          <input
            id="c-spray"
            class="c-input"
            type="number"
            name="spray"
            inputmode="numeric"
            aria-describedby="c-spray-hint"
            :min="20"
            :max="250"
            :step="10"
            :value="model.form.spray"
          />
          <span id="c-spray-hint" class="c-hint">{{ t.sprayVolumeHint }}</span>
        </p>
      </PublicCalcStep>
    </div>

    <section class="c-result" aria-live="polite">
      <h2 class="p-label c-result-label">{{ model.labels.common.result }}</h2>
      <div class="c-headline">
        <div class="c-headline-text">
          <p class="c-hero-value" data-calc-when="isSyringe" :hidden="model.flags.isSpray">
            <span class="c-hero-number" data-calc="units">{{ model.values.units }}</span>
            <span class="c-hero-unit">{{ t.drawUnit }}</span>
            <span class="c-hero-name">{{ t.draw }}</span>
          </p>
          <p class="c-hero-value" data-calc-when="isSpray" :hidden="!model.flags.isSpray">
            <span class="c-hero-number" data-calc="spraysPerDose">{{
              model.values.spraysPerDose
            }}</span>
            <span class="c-hero-unit">{{ t.sprays }}</span>
            <span class="c-hero-name">{{ t.drawSpray }}</span>
          </p>
          <p class="p-notice" data-calc-when="overCapacity" :hidden="!model.flags.overCapacity">
            {{ t.overCapacity }}
          </p>
          <p class="p-notice" data-calc-when="tooSmall" :hidden="!model.flags.tooSmall">
            {{ t.tooSmall }}
          </p>
          <p class="c-hint" data-calc-when="isSpray" :hidden="!model.flags.isSpray">
            {{ t.sprayPictureHint }}
          </p>
        </div>
        <div class="c-headline-art">
          <figure class="c-syringe" data-calc-when="isSyringe" :hidden="model.flags.isSpray">
            <svg viewBox="0 0 316 84" role="img" :aria-label="`${t.draw}: ${model.values.units}`">
              <line x1="6" y1="40" x2="26" y2="40" class="c-needle" />
              <polygon points="26,34 44,29 44,51 26,46" class="c-hub" />
              <rect x="50" y="37" width="246" height="6" rx="3" class="c-rod" />
              <rect x="44" y="24" width="240" height="32" rx="4" class="c-barrel" />
              <rect
                x="44"
                y="24"
                :width="fillWidth"
                height="32"
                rx="4"
                class="c-fill"
                data-calc-fill
              />
              <line
                v-for="tick in ticks"
                :key="tick"
                :x1="44 + tick * 12"
                :y1="tick % 5 === 0 ? 13 : 17"
                :x2="44 + tick * 12"
                y2="24"
                :class="tick % 5 === 0 ? 'c-tick c-tick-major' : 'c-tick'"
              />
              <rect :x="sealX" y="21" width="6" height="38" rx="2" class="c-seal" data-calc-seal />
              <rect x="284" y="16" width="7" height="48" rx="2" class="c-barrel" />
              <rect x="296" y="26" width="9" height="28" rx="3" class="c-barrel" />
              <text x="44" y="76" class="c-scale-text">0</text>
              <text
                x="104"
                y="76"
                text-anchor="middle"
                class="c-scale-text"
                data-calc="scaleQuarter"
              >
                {{ model.values.scaleQuarter }}
              </text>
              <text x="164" y="76" text-anchor="middle" class="c-scale-text" data-calc="scaleHalf">
                {{ model.values.scaleHalf }}
              </text>
              <text x="224" y="76" text-anchor="middle" class="c-scale-text" data-calc="scaleThree">
                {{ model.values.scaleThree }}
              </text>
              <text x="284" y="76" text-anchor="end" class="c-scale-text" data-calc="capacityUnits">
                {{ model.values.capacityUnits }}
              </text>
            </svg>
            <figcaption class="c-hint" data-scale-text>
              {{ t.scales[model.form.scale ?? 'u100'] }}
            </figcaption>
          </figure>

          <figure class="c-spray" data-calc-when="isSpray" :hidden="!model.flags.isSpray">
            <svg viewBox="0 0 190 276" role="img" :aria-label="t.sprayPicture">
              <g class="c-plume" data-plume>
                <circle cx="70" cy="18" r="3.5" />
                <circle cx="56" cy="11" r="2.5" />
                <circle cx="84" cy="11" r="2.5" />
                <circle cx="70" cy="4" r="2" />
              </g>
              <rect x="64" y="26" width="12" height="12" rx="2" class="c-barrel" />
              <rect x="57" y="38" width="26" height="26" rx="4" class="c-barrel" />
              <line x1="65" y1="44" x2="65" y2="58" class="c-ridge" />
              <line x1="75" y1="44" x2="75" y2="58" class="c-ridge" />
              <rect x="52" y="64" width="36" height="14" rx="3" class="c-barrel" />
              <rect x="46" y="78" width="48" height="186" rx="14" class="c-barrel" />
              <rect x="52" y="100" width="36" height="156" rx="9" class="c-liquid" />
              <rect
                x="52"
                y="100"
                width="36"
                :height="Math.max(2, Math.round(model.doseShare * 156))"
                rx="6"
                class="c-dose-slice"
                data-calc-dose
              />
              <line x1="90" y1="110" x2="102" y2="110" class="c-lead" />
              <line x1="90" y1="226" x2="102" y2="226" class="c-lead" />
              <text x="106" y="114" class="c-scale-text">{{ t.sprayDose }}</text>
              <text x="106" y="230" class="c-scale-text">{{ t.sprayVial }}</text>
            </svg>
            <figcaption>
              <span class="c-dots">
                <span class="sr-only" data-spray-text
                  >{{ t.drawSpray }}: {{ model.values.spraysPerDose }}</span
                >
                <span
                  v-for="(level, index) in model.sprayDots"
                  :key="index"
                  class="c-dot-spray"
                  :data-level="level"
                  :data-dot="index"
                  aria-hidden="true"
                />
              </span>
            </figcaption>
          </figure>
        </div>
      </div>

      <dl class="c-stats">
        <div>
          <dt>{{ t.concentration }}</dt>
          <dd>
            <span data-calc="concentrationMgMl">{{ model.values.concentrationMgMl }}</span> mg/ml
          </dd>
        </div>
        <div>
          <dt>{{ t.volume }}</dt>
          <dd>
            <span data-calc="volumeMl">{{ model.values.volumeMl }}</span> ml
          </dd>
        </div>
        <div data-calc-when="isSyringe" :hidden="model.flags.isSpray">
          <dt>{{ t.mcgPerUnit }}</dt>
          <dd>
            <span data-calc="mcgPerUnit">{{ model.values.mcgPerUnit }}</span> mcg
          </dd>
        </div>
        <div data-calc-when="isSpray" :hidden="!model.flags.isSpray">
          <dt>{{ t.perSpray }}</dt>
          <dd>
            <span data-calc="mcgPerSpray">{{ model.values.mcgPerSpray }}</span> mcg
          </dd>
        </div>
        <div data-calc-when="isSpray" :hidden="!model.flags.isSpray">
          <dt>{{ t.spraysPerVial }}</dt>
          <dd data-calc="spraysPerVial">{{ model.values.spraysPerVial }}</dd>
        </div>
        <div>
          <dt>{{ t.coverage }}</dt>
          <dd>
            {{ t.coverageValue.split('{whole}')[0]
            }}<span data-calc="wholeDoses">{{ model.values.wholeDoses }}</span
            >{{ t.coverageValue.split('{whole}')[1] }}
          </dd>
        </div>
        <div>
          <dt>{{ t.rest }}</dt>
          <dd>
            <span data-calc="restMcg">{{ model.values.restMcg }}</span> mcg
          </dd>
        </div>
      </dl>

      <h3 id="c-alt" class="p-label c-result-label">{{ t.alternatives }}</h3>
      <p class="c-hint">{{ t.alternativesHint }}</p>
      <div class="c-table-wrap" tabindex="0" role="group" aria-labelledby="c-alt">
        <table class="c-table">
          <thead>
            <tr>
              <th scope="col">{{ t.columnSolvent }}</th>
              <th scope="col">{{ t.columnConcentration }}</th>
              <th scope="col">{{ t.columnUnits }}</th>
              <th scope="col">{{ t.columnFits }}</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="item in model.alternatives"
              :key="item.index"
              :data-alt="item.index"
              :data-current="item.current ? 'true' : undefined"
            >
              <th scope="row">{{ item.solvent }} ml</th>
              <td>
                <span data-alt-conc>{{ item.conc }}</span> mg/ml
              </td>
              <td data-alt-units>{{ item.units }}</td>
              <td>
                <span data-alt-fits :hidden="!item.fits">{{ t.fits }}</span>
                <span data-alt-unfit class="c-muted" :hidden="item.fits">{{ t.unsuitable }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <details class="r-legend c-steps">
        <summary>{{ model.labels.common.steps }}</summary>
        <ol class="c-step-list">
          <li>
            {{ t.stepConcentration }}
            <span class="c-mono"
              >{{ model.form.vial }} mg / {{ model.form.solvent }} ml =
              <span data-calc="concentrationMgMl">{{ model.values.concentrationMgMl }}</span>
              mg/ml</span
            >
          </li>
          <li>
            {{ t.stepDose }}
            <span class="c-mono"
              ><span data-calc="doseMcg">{{ model.values.doseMcg }}</span> mcg</span
            >
          </li>
          <li>
            {{ t.stepVolume }}
            <span class="c-mono"
              ><span data-calc="doseMcg">{{ model.values.doseMcg }}</span> mcg /
              <span data-calc="concentrationMcgMl">{{ model.values.concentrationMcgMl }}</span>
              mcg/ml = <span data-calc="volumeMl">{{ model.values.volumeMl }}</span> ml</span
            >
          </li>
          <li data-calc-when="isSpray" :hidden="!model.flags.isSpray">
            {{ t.stepSpray }}
          </li>
          <li data-calc-when="isSyringe" :hidden="model.flags.isSpray">
            {{ format(t.stepUnits, { unitsPerMl: model.form.unitsPerMl ?? '' }) }}
            <span class="c-mono"
              ><span data-calc="volumeMl">{{ model.values.volumeMl }}</span> ml ×
              {{ model.form.unitsPerMl }} =
              <span data-calc="units">{{ model.values.units }}</span></span
            >
          </li>
          <li>
            {{ t.stepCoverage }}
            <span class="c-mono"
              ><span data-calc="vialMcg">{{ model.values.vialMcg }}</span> mcg /
              <span data-calc="doseMcg">{{ model.values.doseMcg }}</span> mcg =
              <span data-calc="dosesPerVial">{{ model.values.dosesPerVial }}</span></span
            >
          </li>
        </ol>
      </details>
    </section>
  </div>
</template>
