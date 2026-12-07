<script setup lang="ts">
import type { BloodSourceView } from '#shared/types/blood-guide'

defineProps<{ sources: BloodSourceView[]; heading?: string }>()
</script>

<template>
  <section
    v-if="sources.length > 0"
    id="quellen"
    class="b-section b-sources"
    aria-labelledby="quellen-h"
  >
    <h2 id="quellen-h">{{ heading ?? 'Quellen' }}</h2>
    <ol>
      <li v-for="source in sources" :id="`q-${source.number}`" :key="source.id">
        <span class="b-source-citation">{{ source.citation }}</span>
        <span class="b-source-meta">
          <span class="p-tag">{{ source.type }}</span>
          <a v-if="source.doi" :href="`https://doi.org/${source.doi}`" rel="noopener"
            >DOI {{ source.doi }}</a
          >
          <a
            v-if="source.pmid"
            :href="`https://pubmed.ncbi.nlm.nih.gov/${source.pmid}/`"
            rel="noopener"
            >PMID {{ source.pmid }}</a
          >
          <a v-if="source.url && !source.doi && !source.pmid" :href="source.url" rel="noopener"
            >Quelle öffnen</a
          >
        </span>
      </li>
    </ol>
  </section>
</template>
