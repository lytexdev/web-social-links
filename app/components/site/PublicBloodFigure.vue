<script setup lang="ts">
import type { FigureId } from '#shared/schemas/blood-guide'
import { FIGURE_TEXT } from '#shared/constants/blood-figures'

const props = defineProps<{ id: FigureId }>()
const text = FIGURE_TEXT[props.id]
const titleId = `fig-${props.id}-t`
const descId = `fig-${props.id}-d`
const hours = [0, 4, 8, 12, 16, 20, 24]
</script>

<template>
  <figure class="b-figure f-figure" :data-figure="id">
    <svg
      viewBox="0 0 640 300"
      role="img"
      :aria-labelledby="titleId"
      :aria-describedby="descId"
      class="f-svg"
    >
      <title :id="titleId">{{ text.title }}</title>
      <desc :id="descId">{{ text.caption }}</desc>
      <defs>
        <marker
          :id="`arrow-${id}`"
          viewBox="0 0 10 10"
          refX="9"
          refY="5"
          markerWidth="7"
          markerHeight="7"
          orient="auto-start-reverse"
        >
          <path d="M0 0 L10 5 L0 10 z" class="f-head" />
        </marker>
      </defs>

      <g v-if="id === 'zentrifuge'">
        <g
          v-for="(tube, index) in ['Serum', 'Plasma', 'Vollblut']"
          :key="tube"
          :transform="`translate(${90 + index * 190} 30)`"
        >
          <rect x="0" y="0" width="70" height="210" rx="10" class="f-outline" />
          <template v-if="index === 0">
            <rect x="4" y="40" width="62" height="80" class="f-pale" />
            <rect x="4" y="120" width="62" height="86" class="f-red f-settle" />
            <text x="35" y="85" class="f-label" text-anchor="middle">Serum</text>
            <text x="35" y="170" class="f-label f-on-red" text-anchor="middle">Gerinnsel</text>
          </template>
          <template v-else-if="index === 1">
            <rect x="4" y="40" width="62" height="88" class="f-pale" />
            <rect x="4" y="128" width="62" height="6" class="f-buffy" />
            <rect x="4" y="134" width="62" height="72" class="f-red f-settle" />
            <text x="35" y="88" class="f-label" text-anchor="middle">Plasma</text>
            <text x="35" y="175" class="f-label f-on-red" text-anchor="middle">Erys</text>
          </template>
          <template v-else>
            <rect x="4" y="40" width="62" height="166" class="f-red" />
            <text x="35" y="128" class="f-label f-on-red" text-anchor="middle">gemischt</text>
          </template>
          <text x="35" y="268" class="f-title" text-anchor="middle">{{ tube }}</text>
          <text x="35" y="288" class="f-small" text-anchor="middle">
            {{ ['ohne Zusatz', 'EDTA, Heparin, Citrat', 'nicht zentrifugiert'][index] }}
          </text>
        </g>
        <text x="225" y="160" class="f-small" text-anchor="middle">Buffy Coat</text>
        <line x1="258" y1="157" x2="282" y2="160" class="f-line" />
      </g>

      <g v-else-if="id === 'testmodalitaeten'">
        <g
          v-for="(item, index) in ['Venös', 'Oberarm-Gerät', 'Fingerprick']"
          :key="item"
          :transform="`translate(${40 + index * 200} 40)`"
        >
          <rect x="0" y="0" width="160" height="150" rx="12" class="f-box" />
          <circle cx="80" cy="70" :r="[44, 30, 16][index]" class="f-red f-pulse" />
          <text x="80" y="178" class="f-title" text-anchor="middle">{{ item }}</text>
          <text x="80" y="198" class="f-small" text-anchor="middle">
            {{
              ['Venenblut, mehrere ml', 'Kapillarblut, unter 1 ml', 'Tropfen, oft getrocknet'][
                index
              ]
            }}
          </text>
        </g>
        <line x1="60" y1="262" x2="580" y2="262" class="f-line" :marker-end="`url(#arrow-${id})`" />
        <text x="320" y="285" class="f-small" text-anchor="middle">
          steigende Variabilität, Hämolyse und Gewebeflüssigkeit
        </text>
      </g>

      <g v-else-if="id === 'erythrozyten-lebenszyklus'">
        <g
          v-for="(step, index) in [
            'Niere: EPO',
            'Knochenmark',
            'Retikulozyt',
            'Erythrozyt',
            'Milz: Abbau',
          ]"
          :key="step"
          :transform="`translate(${30 + index * 122} 110)`"
        >
          <circle cx="45" cy="40" r="38" :class="index === 3 ? 'f-red' : 'f-box'" />
          <text x="45" y="110" class="f-label" text-anchor="middle">{{ step }}</text>
        </g>
        <path
          v-for="index in 4"
          :key="index"
          :d="`M${115 + (index - 1) * 122} 150 L${150 + (index - 1) * 122} 150`"
          class="f-line f-flow"
          :marker-end="`url(#arrow-${id})`"
        />
        <text x="440" y="90" class="f-small" text-anchor="middle">
          rund 120 Tage, Hämoglobin glykiert
        </text>
        <text x="320" y="40" class="f-title" text-anchor="middle">Bildung, Zirkulation, Abbau</text>
      </g>

      <g v-else-if="id === 'hpg-achse' || id === 'hpt-achse' || id === 'gh-igf1-achse'">
        <template
          v-for="(node, index) in id === 'hpg-achse'
            ? ['Hypothalamus: GnRH', 'Hypophyse: LH, FSH', 'Hoden, Ovar: Testosteron, Estradiol']
            : id === 'hpt-achse'
              ? ['Hypothalamus: TRH', 'Hypophyse: TSH', 'Schilddrüse: T4, T3']
              : ['Hypothalamus: GHRH, Somatostatin', 'Hypophyse: GH', 'Leber: IGF-1']"
          :key="node"
        >
          <rect :x="170" :y="20 + index * 95" width="300" height="56" rx="10" class="f-box" />
          <text x="320" :y="54 + index * 95" class="f-label" text-anchor="middle">{{ node }}</text>
        </template>
        <line
          x1="320"
          y1="78"
          x2="320"
          y2="112"
          class="f-line f-flow"
          :marker-end="`url(#arrow-${id})`"
        />
        <line
          x1="320"
          y1="173"
          x2="320"
          y2="207"
          class="f-line f-flow"
          :marker-end="`url(#arrow-${id})`"
        />
        <path
          d="M472 238 C 560 238, 560 48, 472 48"
          class="f-inhibit"
          :marker-end="`url(#arrow-${id})`"
        />
        <path
          d="M472 238 C 530 238, 530 143, 472 143"
          class="f-inhibit"
          :marker-end="`url(#arrow-${id})`"
        />
        <text x="560" y="150" class="f-small" text-anchor="middle">Hemmung</text>
        <template v-if="id === 'hpg-achse'">
          <rect x="20" y="210" width="120" height="56" rx="10" class="f-accent-box" />
          <text x="80" y="236" class="f-label" text-anchor="middle">exogene</text>
          <text x="80" y="254" class="f-label" text-anchor="middle">Androgene</text>
          <path
            d="M80 208 C 80 80, 120 50, 168 48"
            class="f-inhibit f-strong"
            :marker-end="`url(#arrow-${id})`"
          />
        </template>
        <template v-if="id === 'hpt-achse'">
          <text x="90" y="250" class="f-small" text-anchor="middle">Gewebe: T4 zu T3 oder rT3</text>
          <line x1="168" y1="245" x2="150" y2="245" class="f-line" />
        </template>
        <template v-if="id === 'gh-igf1-achse'">
          <text x="90" y="245" class="f-small" text-anchor="middle">IGF-1 an IGFBP3</text>
          <text x="90" y="262" class="f-small" text-anchor="middle">stabil im Blut</text>
        </template>
      </g>

      <g v-else-if="id === 'eisenstoffwechsel'">
        <rect x="20" y="40" width="130" height="60" rx="10" class="f-box" />
        <text x="85" y="76" class="f-label" text-anchor="middle">Darm</text>
        <rect x="20" y="190" width="130" height="60" rx="10" class="f-box" />
        <text x="85" y="226" class="f-label" text-anchor="middle">Makrophagen</text>
        <rect x="250" y="110" width="150" height="70" rx="35" class="f-red" />
        <text x="325" y="142" class="f-label f-on-red" text-anchor="middle">Blut</text>
        <text x="325" y="160" class="f-small f-on-red" text-anchor="middle">Transferrin</text>
        <rect x="490" y="40" width="130" height="60" rx="10" class="f-box" />
        <text x="555" y="76" class="f-label" text-anchor="middle">Knochenmark</text>
        <rect x="490" y="190" width="130" height="60" rx="10" class="f-box" />
        <text x="555" y="218" class="f-label" text-anchor="middle">Leber</text>
        <text x="555" y="236" class="f-small" text-anchor="middle">Ferritin, Hepcidin</text>
        <path d="M152 75 L248 130" class="f-line f-flow" :marker-end="`url(#arrow-${id})`" />
        <path d="M152 220 L248 160" class="f-line f-flow" :marker-end="`url(#arrow-${id})`" />
        <path d="M402 130 L488 75" class="f-line f-flow" :marker-end="`url(#arrow-${id})`" />
        <path d="M402 160 L488 215" class="f-line f-flow" :marker-end="`url(#arrow-${id})`" />
        <path
          d="M490 270 C 300 300, 210 290, 200 120"
          class="f-inhibit"
          :marker-end="`url(#arrow-${id})`"
        />
        <text x="330" y="292" class="f-small" text-anchor="middle">
          Hepcidin blockiert Ferroportin
        </text>
        <text x="200" y="100" class="f-small" text-anchor="middle">Ferroportin</text>
      </g>

      <g v-else-if="id === 'lipoproteine'">
        <g
          v-for="(item, index) in [
            ['Chylomikron', 70],
            ['VLDL', 50],
            ['IDL', 36],
            ['LDL', 28],
            ['Lp(a)', 30],
            ['HDL', 16],
          ]"
          :key="String(item[0])"
        >
          <circle
            :cx="60 + index * 104"
            cy="130"
            :r="Number(item[1])"
            :class="item[0] === 'HDL' ? 'f-box' : 'f-pale'"
          />
          <circle
            v-if="item[0] !== 'HDL'"
            :cx="60 + index * 104"
            :cy="130 - Number(item[1])"
            r="6"
            class="f-accent-dot"
          />
          <text :x="60 + index * 104" y="228" class="f-label" text-anchor="middle">
            {{ item[0] }}
          </text>
        </g>
        <circle cx="200" cy="268" r="6" class="f-accent-dot" />
        <text x="214" y="273" class="f-small">ein ApoB je atherogenem Partikel</text>
        <line x1="40" y1="40" x2="600" y2="40" class="f-line" :marker-end="`url(#arrow-${id})`" />
        <text x="320" y="30" class="f-small" text-anchor="middle">kleiner und dichter</text>
      </g>

      <g v-else-if="id === 'nephron'">
        <circle cx="120" cy="140" r="60" class="f-box" />
        <path d="M90 140 C 100 110, 140 110, 150 140 C 140 170, 100 170, 90 140" class="f-red" />
        <text x="120" y="230" class="f-label" text-anchor="middle">Glomerulus</text>
        <path
          d="M180 140 C 260 140, 260 60, 340 60 C 420 60, 420 220, 500 220 L 600 220"
          class="f-tube f-flow"
        />
        <text x="300" y="45" class="f-label" text-anchor="middle">proximaler Tubulus</text>
        <text x="540" y="250" class="f-label" text-anchor="middle">Urin</text>
        <text x="330" y="110" class="f-small" text-anchor="middle">Cystatin C wird abgebaut</text>
        <text x="420" y="190" class="f-small" text-anchor="middle">
          Kreatinin: filtriert, wenig sezerniert
        </text>
        <text x="120" y="270" class="f-small" text-anchor="middle">
          Albumin bleibt im Blut, wenn die Barriere intakt ist
        </text>
      </g>

      <g v-else-if="id === 'leberzonierung'">
        <polygon points="320,30 470,105 470,235 320,290 170,235 170,105" class="f-box" />
        <circle cx="320" cy="160" r="18" class="f-red" />
        <text x="320" y="200" class="f-small" text-anchor="middle">Zentralvene, Zone 3</text>
        <g
          v-for="(corner, index) in [
            [320, 30],
            [470, 105],
            [470, 235],
            [320, 290],
            [170, 235],
            [170, 105],
          ]"
          :key="index"
        >
          <circle :cx="corner[0]" :cy="corner[1]" r="9" class="f-accent-dot" />
          <line :x1="corner[0]" :y1="corner[1]" x2="320" y2="160" class="f-line f-flow" />
        </g>
        <text x="40" y="60" class="f-small">Periportalfeld, Zone 1</text>
        <text x="500" y="80" class="f-small">GPT: Zytosol</text>
        <text x="500" y="100" class="f-small">GOT: Zytosol, Mitochondrien</text>
        <text x="500" y="120" class="f-small">GLDH: Mitochondrien</text>
        <text x="500" y="250" class="f-small">GGT, AP: Gallenkanälchen</text>
      </g>

      <g v-else-if="id === 'glukose-insulin'">
        <line x1="60" y1="250" x2="600" y2="250" class="f-axis" />
        <line x1="60" y1="250" x2="60" y2="30" class="f-axis" />
        <path
          d="M60 200 C 140 200, 160 90, 220 90 C 300 90, 340 200, 600 200"
          class="f-curve f-draw"
        />
        <path
          d="M60 230 C 140 230, 170 150, 230 150 C 300 150, 350 230, 600 230"
          class="f-curve-alt f-draw"
        />
        <path
          d="M60 225 C 140 225, 170 60, 250 60 C 330 60, 380 225, 600 225"
          class="f-curve-alt f-dash f-draw"
        />
        <text x="250" y="80" class="f-small">Glukose</text>
        <text x="260" y="170" class="f-small">Insulin, sensitiv</text>
        <text x="270" y="50" class="f-small">Insulin, resistent</text>
        <text x="330" y="280" class="f-small" text-anchor="middle">Zeit nach der Mahlzeit</text>
      </g>

      <g v-else-if="id === 'zirkadian'">
        <line x1="60" y1="250" x2="600" y2="250" class="f-axis" />
        <text
          v-for="hour in hours"
          :key="hour"
          :x="60 + hour * 22.5"
          y="272"
          class="f-small"
          text-anchor="middle"
        >
          {{ hour }} Uhr
        </text>
        <path
          d="M60 220 C 150 220, 170 70, 230 60 C 320 50, 450 210, 600 220"
          class="f-curve f-draw"
        />
        <path
          d="M60 200 C 150 200, 180 110, 240 110 C 330 110, 450 190, 600 200"
          class="f-curve-alt f-draw"
        />
        <path
          d="M60 150 C 200 200, 330 220, 450 200 C 520 180, 560 130, 600 140"
          class="f-curve-alt f-dash f-draw"
        />
        <text x="230" y="50" class="f-small" text-anchor="middle">Cortisol</text>
        <text x="300" y="120" class="f-small">Testosteron</text>
        <text x="520" y="120" class="f-small">TSH</text>
        <text x="320" y="292" class="f-small" text-anchor="middle">
          schematisch, Amplituden nicht maßstäblich
        </text>
      </g>

      <g v-else-if="id === 'akute-phase'">
        <line x1="60" y1="250" x2="600" y2="250" class="f-axis" />
        <path
          d="M60 240 C 90 240, 100 60, 140 70 C 180 80, 200 230, 600 240"
          class="f-curve-alt f-dash f-draw"
        />
        <path
          d="M60 240 C 140 240, 160 50, 210 50 C 260 50, 300 230, 600 238"
          class="f-curve f-draw"
        />
        <path
          d="M60 240 C 200 240, 260 130, 340 130 C 440 130, 520 200, 600 215"
          class="f-curve-alt f-draw"
        />
        <path
          d="M60 180 C 200 180, 260 220, 360 222 C 480 222, 560 195, 600 185"
          class="f-curve-muted f-draw"
        />
        <text x="140" y="60" class="f-small" text-anchor="middle">IL-6</text>
        <text x="215" y="40" class="f-small" text-anchor="middle">CRP</text>
        <text x="350" y="120" class="f-small">Ferritin</text>
        <text x="380" y="236" class="f-small">Albumin, Transferrin</text>
        <text x="320" y="280" class="f-small" text-anchor="middle">
          Tage nach dem Entzündungsreiz, schematisch
        </text>
      </g>

      <g v-else-if="id === 'trough-peak'">
        <line x1="60" y1="250" x2="600" y2="250" class="f-axis" />
        <path
          d="M60 220 L 80 80 C 120 90, 190 200, 220 210 L 240 80 C 280 90, 350 200, 380 210 L 400 80 C 440 90, 510 200, 540 210 L 560 80"
          class="f-curve f-draw"
        />
        <circle cx="80" cy="80" r="6" class="f-accent-dot" />
        <circle cx="220" cy="210" r="6" class="f-red" />
        <circle cx="300" cy="150" r="6" class="f-box" />
        <text x="80" y="66" class="f-small" text-anchor="middle">Spitze</text>
        <text x="220" y="232" class="f-small" text-anchor="middle">Tal</text>
        <text x="300" y="140" class="f-small" text-anchor="middle">Mitte</text>
        <text x="320" y="280" class="f-small" text-anchor="middle">
          Zeit, jeder steile Anstieg ist eine Gabe
        </text>
      </g>
    </svg>
    <figcaption>
      <strong>{{ text.title }}.</strong> {{ text.caption }}
    </figcaption>
  </figure>
</template>
