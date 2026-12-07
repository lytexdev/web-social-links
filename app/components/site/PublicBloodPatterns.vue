<script setup lang="ts">
import type { PatternsView } from '#shared/types/blood-guide'

defineProps<{ page: PatternsView; base: string }>()
const levels = [
  { value: 'niedrig', label: 'niedrig' },
  { value: 'normal', label: 'im Bereich' },
  { value: 'hoch', label: 'hoch' },
]
const levelLabel = (value: string) =>
  ({ niedrig: 'niedrig', normal: 'im Bereich', hoch: 'hoch', beliebig: 'beliebig' })[value] ?? value
</script>

<template>
  <div class="b-patterns">
    <p v-if="page.patterns.length === 0" class="b-muted">Noch keine Muster hinterlegt.</p>
    <nav v-else class="b-subnav" aria-label="Muster">
      <ul class="r-chips">
        <li v-for="pattern in page.patterns" :key="pattern.slug">
          <a
            class="r-chip"
            :href="`${base}/muster?muster=${pattern.slug}`"
            :aria-current="pattern.slug === page.active ? 'true' : undefined"
            >{{ pattern.title }}</a
          >
        </li>
      </ul>
    </nav>
    <section
      v-for="pattern in page.patterns"
      :id="pattern.slug"
      :key="pattern.slug"
      class="b-section b-pattern"
      :hidden="pattern.slug !== page.active"
      :aria-labelledby="`${pattern.slug}-h`"
      data-b-pattern
    >
      <h2 :id="`${pattern.slug}-h`">{{ pattern.title }}</h2>
      <div class="p-prose" v-html="pattern.intro" />
      <form
        class="b-pattern-form"
        method="get"
        :action="`${base}/muster#${pattern.slug}`"
        data-b-pattern-form
      >
        <input type="hidden" name="muster" :value="pattern.slug" />
        <fieldset v-for="axis in pattern.axes" :key="axis.key" class="b-axis">
          <legend>
            <a :href="axis.marker.href">{{ axis.label }}</a>
          </legend>
          <label v-for="level in levels" :key="level.value" class="b-radio">
            <input
              type="radio"
              :name="axis.key"
              :value="level.value"
              :checked="axis.value === level.value"
            />
            {{ level.label }}
          </label>
        </fieldset>
        <button type="submit" class="p-button" data-b-calc-submit>Muster zeigen</button>
      </form>
      <div class="b-table-wrap">
        <table class="b-table b-pattern-table">
          <thead>
            <tr>
              <th v-for="axis in pattern.axes" :key="axis.key" scope="col">{{ axis.label }}</th>
              <th scope="col">Konstellation</th>
              <th scope="col">Einordnung</th>
              <th scope="col">Evidenz</th>
            </tr>
          </thead>
          <tbody>
            <tr
              v-for="(row, index) in pattern.rows"
              :key="index"
              :data-match="row.match ? '' : undefined"
              :data-when="JSON.stringify(row.when)"
            >
              <td
                v-for="axis in pattern.axes"
                :key="axis.key"
                :data-level="row.when[axis.key] ?? 'beliebig'"
              >
                {{ levelLabel(row.when[axis.key] ?? 'beliebig') }}
              </td>
              <th scope="row">{{ row.label }}</th>
              <td>
                <div class="p-prose" v-html="row.interpretation" />
                <p v-if="row.next.length > 0" class="b-related">
                  Weiter:
                  <template v-for="(link, position) in row.next" :key="link.href"
                    ><template v-if="position > 0">, </template
                    ><a :href="link.href">{{ link.label }}</a></template
                  >
                </p>
              </td>
              <td><PublicBloodGrade :grade="row.evidence" /></td>
            </tr>
          </tbody>
        </table>
      </div>
      <PublicBloodSources :sources="pattern.sources" />
    </section>
  </div>
</template>
