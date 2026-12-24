<script setup lang="ts">
// Inspira UI: Aurora Background (https://inspira-ui.com, MIT). Slow-moving bands of light behind content.
// Recoloured to HM teal, mint and tan.
// fixed: pinned to the viewport behind the whole page (used once in App.vue)
withDefaults(defineProps<{ class?: string; radialGradient?: boolean; fixed?: boolean }>(), { radialGradient: true, fixed: false })
</script>

<template>
  <div class="relative" :class="$props.class">
    <div class="pointer-events-none inset-0 overflow-hidden" :class="fixed ? 'fixed' : 'absolute'" aria-hidden="true">
      <div class="aurora" :class="{ radial: radialGradient }" />
    </div>
    <div class="relative"><slot /></div>
  </div>
</template>

<style scoped>
.aurora {
  position: absolute; inset: -10px; opacity: 0.55; filter: blur(10px); will-change: transform;
  --stripes: repeating-linear-gradient(100deg, #f5ede3 0%, #f5ede3 7%, transparent 10%, transparent 12%, #f5ede3 16%);
  --lights: repeating-linear-gradient(100deg, #84c6b2 10%, #d4b38b 15%, #9fd3c2 20%, #e8d5bb 25%, #267c68 30%);
  background-image: var(--stripes), var(--lights);
  background-size: 300%, 200%; background-position: 50% 50%, 50% 50%;
}
.aurora::after {
  content: ''; position: absolute; inset: 0; background-image: var(--stripes), var(--lights);
  background-size: 200%, 100%; background-attachment: fixed; mix-blend-mode: multiply;
  animation: aurora 60s linear infinite;
}
.aurora.radial { mask-image: radial-gradient(ellipse at 100% 0%, #000 10%, transparent 70%); }
@keyframes aurora { from { background-position: 50% 50%, 50% 50%; } to { background-position: 350% 50%, 350% 50%; } }
@media (prefers-reduced-motion: reduce) { .aurora::after { animation: none; } }
</style>
