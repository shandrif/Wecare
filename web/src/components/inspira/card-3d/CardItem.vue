<script setup lang="ts">
// Inspira UI: 3D Card (https://inspira-ui.com, MIT). Still on touch screens and for people who prefer less motion.
import { inject, ref, watch } from "vue";
import type { useMouseState } from "./useMouseState";

interface Props {
  as?: string;
  class?: string;

  translateX?: number;
  translateY?: number;
  translateZ?: number;

  rotateX?: number;
  rotateY?: number;
  rotateZ?: number;
}

const {
  as = "div",
  translateX = 0,
  translateY = 0,
  translateZ = 0,
  rotateX = 0,
  rotateY = 0,
  rotateZ = 0,
  ...props
} = defineProps<Props>();

const refElement = ref<HTMLElement | null>(null);

const mouseState = inject("use3DCardMouseState") as ReturnType<typeof useMouseState>;

function handleAnimation(isMouseEntered: boolean) {
  if (!refElement.value) return;

  if (isMouseEntered) {
    refElement.value.style.transform = `translateX(${translateX}px) translateY(${translateY}px) translateZ(${translateZ}px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) rotateZ(${rotateZ}deg)`;
  } else {
    refElement.value.style.transform = `translateX(0px) translateY(0px) translateZ(0px) rotateX(0deg) rotateY(0deg) rotateZ(0deg)`;
  }
}

watch(mouseState.isMouseEntered, (v) => handleAnimation(v));
</script>

<template>
  <component
    :is="as"
    ref="refElement"
    :class="[`w-fit transition duration-500 ease-in-out`, props.class]"
  >
    <slot />
  </component>
</template>
