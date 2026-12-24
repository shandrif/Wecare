<script setup lang="ts">
// Silent loop. Battery and data savers can block autoplay, so it tries again on the first tap and when the page comes back into view.
import { onMounted, onUnmounted, ref } from 'vue'

const media = `${import.meta.env.BASE_URL}media/`
const video = ref<HTMLVideoElement | null>(null)
const start = () => { const v = video.value; if (v?.paused) { v.muted = true; v.play().catch(() => {}) } }
const onVisible = () => { if (!document.hidden) start() }
onMounted(() => {
  video.value?.setAttribute('muted', '')
  start()
  document.addEventListener('pointerdown', start, { once: true, passive: true })
  document.addEventListener('visibilitychange', onVisible)
})
onUnmounted(() => { document.removeEventListener('pointerdown', start); document.removeEventListener('visibilitychange', onVisible) })
</script>

<template>
  <video ref="video" class="size-full object-cover" :src="`${media}hero-8cae377a.mp4`" :poster="`${media}hero-poster-8cae377a.jpg`" muted autoplay loop playsinline disablepictureinpicture disableremoteplayback preload="auto" aria-hidden="true" tabindex="-1" />
</template>
