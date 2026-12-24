import { type Ref, onMounted, onUnmounted, ref } from 'vue'

export const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/** How far an element has travelled, 0 to 1. `from` and `to` are where its top edge sits in the window (1 = bottom, 0 = top). */
export function useProgress(el: Ref<HTMLElement | null>, from = 1, to = 0, whole = false) {
  const p = ref(0)
  let frame = 0
  const read = () => {
    frame = 0
    if (!el.value) return
    if (calm()) { p.value = 1; return }
    const r = el.value.getBoundingClientRect(), h = innerHeight
    // whole: runs until the element's bottom, not its top, reaches `to`
    const start = h * from, end = h * to - (whole ? r.height : 0)
    p.value = Math.min(1, Math.max(0, (start - r.top) / (start - end)))
  }
  const ask = () => { frame ||= requestAnimationFrame(read) }
  onMounted(() => { read(); addEventListener('scroll', ask, { passive: true }); addEventListener('resize', ask) })
  onUnmounted(() => { cancelAnimationFrame(frame); removeEventListener('scroll', ask); removeEventListener('resize', ask) })
  return p
}
