<script setup lang="ts">
// Inspira UI: 3D Card (https://inspira-ui.com, MIT). Still on touch screens and for people who prefer less motion.
import { provide, useTemplateRef } from "vue";
import { calm } from "../../../home/motion";
import { useMouseState } from "./useMouseState";

interface Props {
  class?: string;
  containerClass?: string;
}

const props = defineProps<Props>();

const containerRef = useTemplateRef("containerRef");

const mouseState = useMouseState(); // Use the composable
provide("use3DCardMouseState", mouseState);

function handleMouseMove(e: MouseEvent) {
  if (!containerRef.value || calm()) return;
  const { left, top, width, height } = containerRef.value.getBoundingClientRect();
  const x = (e.clientX - left - width / 2) / 30;
  const y = (e.clientY - top - height / 2) / 25;
  containerRef.value.style.transform = `rotateY(${x}deg) rotateX(${-y}deg)`;
}

function handleMouseEnter() {
  if (matchMedia("(hover: hover)").matches && !calm()) mouseState.setMouseEntered(true);
}

function handleMouseLeave() {
  if (!containerRef.value) return;

  mouseState.setMouseEntered(false);
  containerRef.value.style.transform = `rotateY(0deg) rotateX(0deg)`;
}
</script>

<template>
  <div
    style="perspective: 1000px"
    :class="props.containerClass"
  >
    <div
      ref="containerRef"
      style="transform-style: preserve-3d"
      :class="
        [`relative transition-transform duration-200 ease-linear`, props.class]
      "
      @mouseenter="handleMouseEnter"
      @mousemove="handleMouseMove"
      @mouseleave="handleMouseLeave"
    >
      <slot />
    </div>
  </div>
</template>
