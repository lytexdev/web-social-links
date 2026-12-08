<script setup lang="ts">
import type { ImageView } from '#shared/types/public'

const props = defineProps<{ image: ImageView; eager?: boolean; alt?: string }>()
const aiLabel = inject('aiLabel', 'Mit KI erstellt')
const silent = computed(() => (props.alt ?? props.image.alt) === '')
</script>

<template>
  <span v-if="image.ai" class="p-ai">
    <picture>
      <source v-if="image.avif" type="image/avif" :srcset="image.avif" :sizes="image.sizes" />
      <source type="image/webp" :srcset="image.webp" :sizes="image.sizes" />
      <img
        :src="image.src"
        :width="image.width"
        :height="image.height"
        :alt="alt ?? image.alt"
        :loading="eager ? 'eager' : 'lazy'"
        :fetchpriority="eager ? 'high' : undefined"
        decoding="async"
      />
    </picture>
    <span class="p-ai-badge" :title="aiLabel" :aria-hidden="silent ? 'true' : undefined">
      <span aria-hidden="true">AI</span>
      <span class="sr-only">{{ aiLabel }}</span>
    </span>
  </span>
  <picture v-else>
    <source v-if="image.avif" type="image/avif" :srcset="image.avif" :sizes="image.sizes" />
    <source type="image/webp" :srcset="image.webp" :sizes="image.sizes" />
    <img
      :src="image.src"
      :width="image.width"
      :height="image.height"
      :alt="alt ?? image.alt"
      :loading="eager ? 'eager' : 'lazy'"
      :fetchpriority="eager ? 'high' : undefined"
      decoding="async"
    />
  </picture>
</template>
