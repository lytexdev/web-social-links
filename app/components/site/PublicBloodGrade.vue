<script setup lang="ts">
defineProps<{ grade: string; text?: string }>()
</script>

<template>
  <span class="b-grade" :data-grade="grade" :title="text">
    <span class="b-visually-hidden">Evidenzgrad </span>{{ grade }}
  </span>
</template>
