<script setup lang="ts">
import type { NetworkView } from '#shared/types/blood-guide'

defineProps<{ page: NetworkView }>()
</script>

<template>
  <div class="b-network" data-b-network>
    <p v-if="page.nodes.length === 0" class="b-muted">Noch keine Marker hinterlegt.</p>
    <figure v-else class="b-figure">
      <svg
        class="b-network-svg"
        :viewBox="`0 0 ${page.width} ${page.height}`"
        role="group"
        aria-labelledby="b-network-title b-network-desc"
      >
        <title id="b-network-title">Cluster-Netzwerk der Blutwerte</title>
        <desc id="b-network-desc">
          Jeder Punkt ist ein Marker, Linien verbinden Marker, die gemeinsam gelesen werden. Die
          Liste unter der Grafik enthält dieselben Verbindungen als Text.
        </desc>
        <g class="b-network-edges">
          <line
            v-for="edge in page.edges"
            :key="`${edge.from}-${edge.to}`"
            :x1="edge.x1"
            :y1="edge.y1"
            :x2="edge.x2"
            :y2="edge.y2"
            :data-from="edge.from"
            :data-to="edge.to"
          />
        </g>
        <g class="b-network-nodes">
          <a
            v-for="node in page.nodes"
            :key="node.slug"
            :href="node.href"
            class="b-node"
            :data-slug="node.slug"
            :data-neighbors="node.neighbors.join(' ')"
            :data-cat="page.categories.find((entry) => entry.id === node.category)?.index ?? 0"
          >
            <title>{{ node.name }}</title>
            <circle :cx="node.x" :cy="node.y" r="9" />
            <text :x="node.x" :y="node.y - 14" text-anchor="middle">{{ node.title }}</text>
          </a>
        </g>
      </svg>
      <figcaption>
        <ul class="b-network-legend">
          <li v-for="category in page.categories" :key="category.id" :data-cat="category.index">
            {{ category.title }}
          </li>
        </ul>
      </figcaption>
    </figure>
    <details class="b-details">
      <summary>Verbindungen als Liste</summary>
      <dl class="b-defs">
        <template v-for="entry in page.list" :key="entry.slug">
          <dt>
            <a :href="entry.href">{{ entry.name }}</a>
          </dt>
          <dd>
            <template v-for="(link, index) in entry.neighbors" :key="link.href"
              ><template v-if="index > 0">, </template
              ><a :href="link.href">{{ link.label }}</a></template
            >
          </dd>
        </template>
      </dl>
    </details>
  </div>
</template>
