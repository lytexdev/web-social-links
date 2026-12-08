<script setup lang="ts">
import { IconExternalLink } from '@tabler/icons-vue'
import { BLOOD_IMAGE_SLOTS } from '#shared/schemas/blood-guide'
import { CALCULATOR_KEYS, type CalculatorKey } from '#shared/schemas/settings'

definePageMeta({ layout: 'admin', middleware: 'admin' })

const { t, f } = useAdminI18n()
const store = useSettings()
const settings = computed(() => store.settings.value)
const keys = CALCULATOR_KEYS as readonly CalculatorKey[]
const segments: Record<CalculatorKey, string> = {
  calories: 'kalorien',
  peptide: 'peptide',
  halflife: 'wirkstoff-abbau',
}

useHead({ title: () => t.value.calculators.title })
onBeforeRouteLeave(() => store.flushAll())
onMounted(() => store.load())

const basePath = computed(() => `/guides/${settings.value?.calculators.path ?? ''}`)
const anyEnabled = computed(() => keys.some((key) => settings.value?.calculators[key].enabled))
</script>

<template>
  <div v-if="settings" class="max-w-[64rem]">
    <PublishBar :title="t.calculators.title" />
    <p class="max-w-[44rem] text-sm text-muted">{{ t.calculators.intro }}</p>

    <section class="a-section mt-6 grid gap-4" aria-labelledby="calc-guides">
      <h2 id="calc-guides" class="a-subheading">{{ t.calculators.guides }}</h2>
      <p class="max-w-[44rem] text-sm text-muted">{{ t.calculators.guidesIntro }}</p>
      <AdminField
        v-slot="field"
        :label="t.calculators.guidesTitle"
        :error="store.error('guides', 'title')"
      >
        <input
          :id="field.id"
          v-model="settings.guides.title"
          class="a-input sm:max-w-[30rem]"
          maxlength="70"
          :aria-invalid="field.invalid"
          @input="store.queue('guides')"
        />
      </AdminField>
      <AdminField
        v-slot="field"
        :label="t.calculators.guidesText"
        optional
        :error="store.error('guides', 'intro')"
      >
        <textarea
          :id="field.id"
          v-model="settings.guides.intro"
          class="a-textarea"
          maxlength="600"
          :aria-describedby="field.describedby"
          @input="store.queue('guides')"
        />
      </AdminField>
    </section>

    <section class="a-section grid gap-4" aria-labelledby="calc-blood">
      <h2 id="calc-blood" class="a-subheading">{{ t.calculators.blood }}</h2>
      <p class="max-w-[44rem] text-sm text-muted">{{ t.calculators.bloodIntro }}</p>
      <label class="flex items-center gap-3 text-sm">
        <input
          v-model="settings.guides.blood.enabled"
          type="checkbox"
          class="a-check"
          @change="store.queue('guides', 0)"
        />
        {{ t.calculators.bloodEnabled }}
      </label>
      <AdminField
        v-slot="field"
        :label="t.calculators.bloodTitle"
        :error="store.error('guides', 'blood.title')"
      >
        <input
          :id="field.id"
          v-model="settings.guides.blood.title"
          class="a-input sm:max-w-[30rem]"
          maxlength="70"
          :aria-invalid="field.invalid"
          @input="store.queue('guides')"
        />
      </AdminField>
      <AdminField
        v-slot="field"
        :label="t.calculators.bloodText"
        optional
        :error="store.error('guides', 'blood.intro')"
      >
        <textarea
          :id="field.id"
          v-model="settings.guides.blood.intro"
          class="a-textarea"
          maxlength="600"
          :aria-describedby="field.describedby"
          @input="store.queue('guides')"
        />
      </AdminField>
      <h3 class="a-label">{{ t.calculators.bloodImages }}</h3>
      <p class="max-w-[44rem] text-sm text-muted">{{ t.calculators.bloodImagesIntro }}</p>
      <div class="grid gap-4 sm:grid-cols-2">
        <MediaField
          v-for="slot in BLOOD_IMAGE_SLOTS"
          :key="slot"
          v-model="settings.guides.blood.images[slot]"
          :label="t.calculators.bloodImageSlots[slot]"
          @update:model-value="store.queue('guides', 0)"
        />
      </div>
    </section>

    <section class="a-section grid gap-4" aria-labelledby="calc-base">
      <h2 id="calc-base" class="a-subheading">{{ t.calculators.base }}</h2>
      <div class="grid gap-4 sm:grid-cols-2">
        <AdminField
          v-slot="field"
          :label="t.calculators.path"
          :hint="f(t.calculators.pathHint, { path: settings.calculators.path })"
          :error="store.error('calculators', 'path')"
        >
          <div class="flex items-center gap-1">
            <span class="text-muted" aria-hidden="true">/</span>
            <input
              :id="field.id"
              v-model="settings.calculators.path"
              class="a-input"
              maxlength="32"
              autocomplete="off"
              spellcheck="false"
              :aria-invalid="field.invalid"
              :aria-describedby="field.describedby"
              @input="store.queue('calculators')"
            />
          </div>
        </AdminField>
        <AdminField
          v-slot="field"
          :label="t.calculators.indexTitle"
          :error="store.error('calculators', 'indexTitle')"
        >
          <input
            :id="field.id"
            v-model="settings.calculators.indexTitle"
            class="a-input"
            maxlength="70"
            :aria-invalid="field.invalid"
            @input="store.queue('calculators')"
          />
        </AdminField>
      </div>
      <AdminField
        v-slot="field"
        :label="t.calculators.indexIntro"
        optional
        :hint="t.calculators.indexIntroHint"
        :error="store.error('calculators', 'indexIntro')"
      >
        <textarea
          :id="field.id"
          v-model="settings.calculators.indexIntro"
          class="a-textarea"
          maxlength="600"
          :aria-describedby="field.describedby"
          @input="store.queue('calculators')"
        />
      </AdminField>
      <p v-if="anyEnabled">
        <a class="a-btn a-btn-sm" :href="basePath" target="_blank" rel="noopener">
          <IconExternalLink :size="16" aria-hidden="true" />
          {{ t.calculators.viewIndex }}
        </a>
      </p>
      <p class="a-hint">{{ t.calculators.publishHint }}</p>
    </section>

    <section
      v-for="key in keys"
      :key="key"
      class="a-section grid gap-4"
      :aria-labelledby="`calc-${key}`"
    >
      <h2 :id="`calc-${key}`" class="a-subheading">{{ t.calculators.names[key] }}</h2>
      <p class="max-w-[44rem] text-sm text-muted">{{ t.calculators.descriptions[key] }}</p>
      <label class="flex items-center gap-3 text-sm">
        <input
          v-model="settings.calculators[key].enabled"
          type="checkbox"
          class="a-check"
          @change="store.queue('calculators', 0)"
        />
        {{ f(t.calculators.enabled, { path: `${basePath}/${segments[key]}` }) }}
      </label>
      <AdminField
        v-slot="field"
        :label="t.calculators.heading"
        :error="store.error('calculators', `${key}.title`)"
      >
        <input
          :id="field.id"
          v-model="settings.calculators[key].title"
          class="a-input"
          maxlength="70"
          :placeholder="t.calculators.names[key]"
          :aria-invalid="field.invalid"
          @input="store.queue('calculators')"
        />
      </AdminField>
      <AdminField
        v-slot="field"
        :label="t.calculators.introText"
        optional
        :error="store.error('calculators', `${key}.intro`)"
      >
        <textarea
          :id="field.id"
          v-model="settings.calculators[key].intro"
          class="a-textarea"
          maxlength="600"
          @input="store.queue('calculators')"
        />
      </AdminField>
      <AdminField
        v-slot="field"
        :label="t.calculators.content"
        optional
        :hint="t.calculators.contentHint"
        :error="store.error('calculators', `${key}.content`)"
      >
        <textarea
          :id="field.id"
          v-model="settings.calculators[key].content"
          class="a-textarea min-h-32"
          maxlength="8000"
          :aria-describedby="field.describedby"
          @input="store.queue('calculators')"
        />
      </AdminField>
      <p v-if="settings.calculators[key].enabled">
        <a
          class="a-btn a-btn-sm"
          :href="`${basePath}/${segments[key]}`"
          target="_blank"
          rel="noopener"
        >
          <IconExternalLink :size="16" aria-hidden="true" />
          {{ t.calculators.viewPage }}
        </a>
      </p>
    </section>
  </div>
</template>
