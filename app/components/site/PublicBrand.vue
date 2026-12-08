<script setup lang="ts">
import type { ChromeModel } from '#shared/types/public'

defineProps<{ brand: ChromeModel['brand']; label: string; tag?: 'header' | 'div' }>()
</script>

<template>
  <component :is="tag ?? 'div'" v-if="brand.name || brand.logo" class="p-brand">
    <a href="/" class="p-brand-link" :aria-label="`${brand.name}, ${label}`">
      <span v-if="brand.logo" class="p-brand-logo" aria-hidden="true">
        <PublicPicture :image="brand.logo" alt="" />
      </span>
      <span v-if="brand.name" class="p-brand-name" aria-hidden="true">{{ brand.name }}</span>
    </a>
  </component>
</template>
