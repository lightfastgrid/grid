<script setup lang="ts">
defineProps<{ message: string }>();
</script>

<template>
  <p class="demo-status" role="status">
    <span aria-live="polite">{{ message }}</span>
  </p>
</template>
