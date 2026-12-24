<script setup lang="ts">
// Small host for Inspira UI's shader backgrounds (https://inspira-ui.com, MIT). The pointer is eased, so the surface follows the hand softly.
// Draws nothing while off screen, and one still frame for people who asked for less motion. Without WebGL the parent's own colour shows.
import { onMounted, onUnmounted, ref } from 'vue'
import { calm } from '../../home/motion'

const props = withDefaults(defineProps<{ frag: string; speed?: number; scale?: number }>(), { speed: 1, scale: 1 })
const el = ref<HTMLCanvasElement | null>(null)
let stop = () => {}

onMounted(() => {
  const c = el.value!, host = c.parentElement!.parentElement!
  const gl = c.getContext('webgl', { antialias: false, alpha: false })
  if (!gl) { c.style.display = 'none'; return }
  const shader = (type: number, src: string) => { const s = gl.createShader(type)!; gl.shaderSource(s, src); gl.compileShader(s); return s }
  const p = gl.createProgram()!
  gl.attachShader(p, shader(gl.VERTEX_SHADER, 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}'))
  gl.attachShader(p, shader(gl.FRAGMENT_SHADER, `precision highp float;uniform vec2 uRes;uniform vec2 uMouse;uniform float uTime;uniform float uOn;\n${props.frag}`))
  gl.linkProgram(p)
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) { console.error(gl.getProgramInfoLog(p)); c.style.display = 'none'; return }
  gl.useProgram(p)
  gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW)
  const loc = gl.getAttribLocation(p, 'p')
  gl.enableVertexAttribArray(loc)
  gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0)
  const u = (n: string) => gl.getUniformLocation(p, n)
  const uRes = u('uRes'), uMouse = u('uMouse'), uTime = u('uTime'), uOn = u('uOn')

  const still = calm()
  const to = { x: 0.3, y: 0.5, on: 0 }, at = { ...to }
  let raf = 0, time = 20, last = 0
  const draw = () => {
    gl.uniform2f(uRes, c.width, c.height); gl.uniform2f(uMouse, at.x, at.y); gl.uniform1f(uOn, at.on); gl.uniform1f(uTime, time)
    gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000); last = now
    time += dt * props.speed
    const k = 1 - Math.exp(-dt * 5)
    at.x += (to.x - at.x) * k; at.y += (to.y - at.y) * k; at.on += (to.on - at.on) * k * 0.6
    draw(); raf = requestAnimationFrame(frame)
  }
  const size = new ResizeObserver(() => {
    c.width = Math.max(1, Math.round(c.clientWidth * props.scale)); c.height = Math.max(1, Math.round(c.clientHeight * props.scale))
    gl.viewport(0, 0, c.width, c.height); draw()
  })
  size.observe(c)
  const move = (e: PointerEvent) => { const r = c.getBoundingClientRect(); to.x = (e.clientX - r.left) / r.width; to.y = 1 - (e.clientY - r.top) / r.height; to.on = 1 }
  const leave = () => { to.on = 0 }
  const seen = new IntersectionObserver(([e]) => { cancelAnimationFrame(raf); if (e.isIntersecting && !still) { last = performance.now(); raf = requestAnimationFrame(frame) } })
  seen.observe(c)
  if (!still) { host.addEventListener('pointermove', move, { passive: true }); host.addEventListener('pointerdown', move, { passive: true }); host.addEventListener('pointerleave', leave) }
  stop = () => {
    cancelAnimationFrame(raf); size.disconnect(); seen.disconnect()
    host.removeEventListener('pointermove', move); host.removeEventListener('pointerdown', move); host.removeEventListener('pointerleave', leave)
    gl.getExtension('WEBGL_lose_context')?.loseContext()
  }
})
onUnmounted(() => stop())
</script>

<template><canvas ref="el" class="absolute inset-0 size-full" aria-hidden="true" /></template>
