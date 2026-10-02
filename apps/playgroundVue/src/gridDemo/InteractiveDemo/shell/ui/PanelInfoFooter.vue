<script setup lang="ts">
</script>

<template>
  <div class="interactive-demo-panel-info">
    <span class="interactive-demo-panel-info-icon" aria-hidden="true">
      <svg
        width="14"
        height="14"
        viewBox="0 0 24 24"
        fill="none"
        stroke="currentColor"
        stroke-width="2"
        stroke-linecap="round"
        stroke-linejoin="round"
      >
        <circle cx="12" cy="12" r="10" />
        <path d="M12 16v-4" />
        <path d="M12 8h.01" />
      </svg>
    </span>
    <p class="interactive-demo-panel-info-text"><slot /></p>
  </div>
</template>
