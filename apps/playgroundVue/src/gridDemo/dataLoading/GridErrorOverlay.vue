<script setup lang="ts">
import "./errorOverlay.css";

defineProps<{
  message: string;
}>();
</script>

<template>
  <div class="grid-demo-error-overlay-body">
    <p class="grid-demo-error-overlay-title">Failed to load dataset</p>
    <p class="grid-demo-error-overlay-message">{{ message }}</p>
  </div>
</template>
