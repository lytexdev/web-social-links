<script setup lang="ts">
import type { BloodMarkerView } from '#shared/types/blood-guide'

const props = defineProps<{ page: BloodMarkerView; base: string }>()
const action = `${props.base}/${props.page.slug}`
</script>

<template>
  <article class="b-article">
    <div class="b-layout">
      <aside class="b-toc" aria-labelledby="b-toc-h">
        <h2 id="b-toc-h" class="p-label">Inhalt</h2>
        <ol>
          <li v-for="entry in page.toc" :key="entry.id" :data-expert="entry.expert || undefined">
            <a :href="`#${entry.id}`" data-b-toc>{{ entry.label }}</a>
          </li>
        </ol>
      </aside>
      <div class="b-body">
        <header class="b-hero">
          <p class="p-label">
            <a :href="page.category.href">{{ page.category.label }}</a>
          </p>
          <h1 class="p-name b-heading">{{ page.name }}</h1>
          <p class="b-aliases">
            <span v-if="page.abbreviations.length > 0">{{ page.abbreviations.join(', ') }}</span>
            <span lang="en">{{ page.englishName }}</span>
          </p>
          <ul class="b-facts">
            <li>
              <span class="b-fact-label">Evidenz</span>
              <PublicBloodGrade :grade="page.evidence" :text="page.evidenceText" />
            </li>
            <li data-expert><span class="b-fact-label">Matrix</span> {{ page.matrix }}</li>
            <li v-if="page.tube" data-expert>
              <span class="b-fact-label">Röhrchen</span> {{ page.tube }}
            </li>
            <li><span class="b-fact-label">Nüchtern</span> {{ page.preanalytics.fasting }}</li>
            <li>
              <span class="b-fact-label">Geprüft</span>
              <time :datetime="page.lastReviewedIso">{{ page.lastReviewed }}</time>
            </li>
          </ul>
          <ul v-if="page.tags.length > 0" class="r-chips">
            <li v-for="tag in page.tags" :key="tag.value">
              <a class="r-chip" :href="`${base}?tag=${tag.value}`">{{ tag.label }}</a>
            </li>
          </ul>
          <button
            type="button"
            class="b-link-button"
            hidden
            :data-b-bookmark="page.slug"
            :data-b-bookmark-name="page.name"
          >
            Merken
          </button>
        </header>

        <section v-if="page.tldr.length > 0" id="kurz" class="b-tldr" aria-labelledby="kurz-h">
          <h2 id="kurz-h">Kurz gesagt</h2>
          <ul>
            <li v-for="(line, index) in page.tldr" :key="index">{{ line }}</li>
          </ul>
        </section>

        <PublicBloodViewSwitch />

        <section id="kurzfassung" class="b-section b-summary" aria-labelledby="kurzfassung-h">
          <h2 id="kurzfassung-h" class="b-visually-hidden">Kurzfassung</h2>
          <div class="p-prose" v-html="page.html.summary" />
        </section>

        <PublicBloodGauge v-if="page.ranges.length > 0" :page="page" :action="action" />

        <section id="bereiche" class="b-section" aria-labelledby="bereiche-h">
          <h2 id="bereiche-h">Bereiche</h2>
          <p class="b-muted">
            Referenzbereiche beschreiben eine Population, Optimalbereiche ein Risiko.
            Laborspezifische Bereiche auf dem eigenen Befund haben Vorrang.
          </p>
          <p v-if="page.ranges.length === 0" class="b-muted">
            Für diesen Marker ist noch kein belegter Bereich hinterlegt. Maßgeblich ist der Bereich
            auf dem eigenen Befund.
          </p>
          <div v-else class="b-table-wrap">
            <table class="b-table">
              <thead>
                <tr>
                  <th scope="col">Art</th>
                  <th scope="col">Gruppe</th>
                  <th scope="col">Bereich</th>
                  <th scope="col">Evidenz</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="(range, index) in page.ranges" :key="index" :data-type="range.type">
                  <th scope="row">
                    {{ range.typeLabel }}
                    <span class="b-range-label">{{ range.label }}</span>
                  </th>
                  <td>{{ range.who }}</td>
                  <td>
                    {{ range.display }}
                    <span v-if="range.basis" class="b-range-basis" data-expert
                      >Grundlage: {{ range.basis }}</span
                    >
                  </td>
                  <td>
                    <PublicBloodGrade :grade="range.evidence" />
                    <sup class="b-cite"
                      ><template v-for="(number, position) in range.sources" :key="number"
                        ><template v-if="position > 0">, </template
                        ><a :href="`#q-${number}`">{{ number }}</a></template
                      ></sup
                    >
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
          <details v-if="page.units.length > 1" class="b-details" data-expert>
            <summary>Einheiten und Umrechnung</summary>
            <ul>
              <li v-for="unit in page.units" :key="unit.symbol">
                {{ unit.symbol }} ({{ unit.system === 'SI' ? 'SI' : 'konventionell' }})<template
                  v-if="unit.conversionNote"
                  >: {{ unit.conversionNote }}</template
                >
              </li>
            </ul>
            <a :href="`${base}/rechner/einheiten`">Zum Einheitenumrechner</a>
          </details>
        </section>

        <section id="physiologie" class="b-section" aria-labelledby="physiologie-h" data-expert>
          <h2 id="physiologie-h">Physiologie und Mechanismus</h2>
          <div class="p-prose" v-html="page.html.physiology" />
          <div class="p-prose" v-html="page.html.mechanism" />
          <template v-if="page.html.halfLife">
            <h3>Halbwertszeit und Kinetik</h3>
            <div class="p-prose" v-html="page.html.halfLife" />
          </template>
        </section>

        <section
          v-if="page.causes.length > 0"
          id="ursachen"
          class="b-section"
          aria-labelledby="ursachen-h"
        >
          <h2 id="ursachen-h">Ursachen für hohe und niedrige Werte</h2>
          <div class="b-causes">
            <div
              v-for="group in page.causes"
              :key="group.direction"
              class="b-cause-group"
              :data-direction="group.direction"
            >
              <h3>{{ group.title }}</h3>
              <ul>
                <li v-for="(item, index) in group.items" :key="index">
                  <span class="b-cause-text">{{ item.text }}</span>
                  <span v-if="item.frequency" class="p-tag">{{ item.frequency }}</span>
                  <div
                    v-if="item.mechanism"
                    data-expert
                    class="p-prose b-cause-mechanism"
                    v-html="item.mechanism"
                  />
                </li>
              </ul>
            </div>
          </div>
        </section>

        <section id="praeanalytik" class="b-section" aria-labelledby="praeanalytik-h">
          <h2 id="praeanalytik-h">Präanalytik und Störfaktoren</h2>
          <dl class="b-defs">
            <dt>Nüchtern</dt>
            <dd>{{ page.preanalytics.fasting }}</dd>
            <template v-if="page.preanalytics.timeOfDay">
              <dt>Tageszeit</dt>
              <dd class="p-prose" v-html="page.preanalytics.timeOfDay" />
            </template>
            <template v-if="page.preanalytics.trainingPause">
              <dt>Trainingspause</dt>
              <dd class="p-prose" v-html="page.preanalytics.trainingPause" />
            </template>
          </dl>
          <div v-if="page.preanalytics.interferences.length > 0" data-expert>
            <h3>Interferenzen</h3>
            <ul class="b-list">
              <li v-for="(item, index) in page.preanalytics.interferences" :key="index">
                {{ item }}
              </li>
            </ul>
          </div>
          <template v-if="page.confounders.length > 0">
            <h3>Störfaktoren</h3>
            <ul class="b-list">
              <li v-for="(item, index) in page.confounders" :key="index">{{ item }}</li>
            </ul>
          </template>
        </section>

        <section
          v-if="page.html.pedTrt"
          id="ped-trt"
          class="b-section"
          aria-labelledby="ped-trt-h"
          data-expert
        >
          <h2 id="ped-trt-h">PED- und TRT-Kontext</h2>
          <p class="b-muted">Monitoring-Wissen, keine Anwendungs- oder Dosierungsempfehlung.</p>
          <div class="p-prose" v-html="page.html.pedTrt" />
        </section>

        <section id="kapillar" class="b-section" aria-labelledby="kapillar-h">
          <h2 id="kapillar-h">Kapillar-Eignung</h2>
          <ul class="b-facts">
            <li>
              <span class="b-fact-label">Fingerprick</span>
              <span class="b-capillary" :data-value="page.capillary.fingerprick.value">{{
                page.capillary.fingerprick.label
              }}</span>
            </li>
            <li>
              <span class="b-fact-label">Tasso und ähnliche</span>
              <span class="b-capillary" :data-value="page.capillary.tasso.value">{{
                page.capillary.tasso.label
              }}</span>
            </li>
          </ul>
          <div class="p-prose" v-html="page.capillary.note" />
        </section>

        <section
          v-if="page.pitfalls.length > 0"
          id="fallstricke"
          class="b-section"
          aria-labelledby="fallstricke-h"
        >
          <h2 id="fallstricke-h">Fallstricke</h2>
          <ul class="b-list">
            <li v-for="(item, index) in page.pitfalls" :key="index">{{ item }}</li>
          </ul>
        </section>

        <section
          v-if="page.figures.length > 0"
          id="grafiken"
          class="b-section"
          aria-labelledby="grafiken-h"
        >
          <h2 id="grafiken-h">Grafiken</h2>
          <PublicBloodFigure v-for="figure in page.figures" :id="figure" :key="figure" />
        </section>

        <section
          v-if="page.cluster.length > 0 || page.calculators.length > 0"
          id="cluster"
          class="b-section"
          aria-labelledby="cluster-h"
        >
          <h2 id="cluster-h">Im Zusammenhang lesen</h2>
          <ul v-if="page.cluster.length > 0" class="r-chips">
            <li v-for="link in page.cluster" :key="link.href">
              <a class="r-chip" :href="link.href">{{ link.label }}</a>
            </li>
          </ul>
          <template v-if="page.calculators.length > 0">
            <h3>Rechner</h3>
            <ul class="r-chips">
              <li v-for="link in page.calculators" :key="link.href">
                <a class="r-chip" :href="link.href">{{ link.label }}</a>
              </li>
            </ul>
          </template>
          <p>
            <a
              class="r-chip"
              :href="`${base}/vergleich?m=${[page.slug, ...page.cluster.slice(0, 2).map((link) => link.href.split('/').pop())].join(',')}`"
              >Mit verwandten Markern vergleichen</a
            >
          </p>
        </section>

        <section v-if="page.faq.length > 0" id="faq" class="b-section" aria-labelledby="faq-h">
          <h2 id="faq-h">Häufige Fragen</h2>
          <details v-for="(entry, index) in page.faq" :key="index" class="b-details">
            <summary>{{ entry.question }}</summary>
            <div class="p-prose" v-html="entry.answer" />
          </details>
        </section>

        <p class="b-simple-note" data-simple-only>
          Fachliche Abschnitte wie Physiologie, Mechanismus und Evidenz sind in der einfachen
          Ansicht ausgeblendet. Die ausführliche Ansicht zeigt alles.
        </p>

        <section id="evidenz" class="b-section" aria-labelledby="evidenz-h" data-expert>
          <h2 id="evidenz-h">Evidenz</h2>
          <p><PublicBloodGrade :grade="page.evidence" /> {{ page.evidenceText }}</p>
          <div class="p-prose" v-html="page.html.evidenceSummary" />
        </section>

        <PublicBloodSources :sources="page.sources" />
      </div>
    </div>
  </article>
</template>
