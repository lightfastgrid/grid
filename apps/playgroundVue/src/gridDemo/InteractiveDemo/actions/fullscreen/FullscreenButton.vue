<script setup lang="ts">
import { preventToolbarFocusSteal } from "../../shell/preventToolbarFocusSteal.ts";

import { toggleDemoFullscreen } from "./toggleDemoFullscreen.ts";
</script>

<template>
  <button
    type="button"
    class="interactive-demo-icon-btn"
    aria-label="Fullscreen"
    @mousedown="preventToolbarFocusSteal"
    @click="toggleDemoFullscreen"
  >
    ⛶
  </button>
</template>
