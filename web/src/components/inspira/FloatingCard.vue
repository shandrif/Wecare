<script lang="ts" setup>
// Inspira UI: Floating Card (https://inspira-ui.com, MIT). Lifts and tilts under the mouse.
// Changed from the original: no light following the cursor, a softer shadow, and still for people who prefer less motion.
import { useMotionTemplate, useMotionValue, useSpring, useTransform } from "motion-v";
import { onBeforeUnmount, onMounted, useTemplateRef } from "vue";
import { calm } from "../../home/motion";

export interface Props {
  rotateDepth?: number;
  translateDepth?: number;
  class?: string;
}

const { rotateDepth = 9, translateDepth = 8, ...props } = defineProps<Props>();

const floatingCardRef = useTemplateRef<HTMLElement>("floatingCardRef");
const cardRef = useTemplateRef<HTMLElement>("cardRef");

const x = useMotionValue(0);
const y = useMotionValue(0);
const scaleTarget = useMotionValue(1);
const zTarget = useMotionValue(0);

const mouseXSpring = useSpring(x);
const mouseYSpring = useSpring(y);
const scale = useSpring(scaleTarget, { damping: 22, stiffness: 260 });
const z = useSpring(zTarget, { damping: 22, stiffness: 260 });

const rotateX = useTransform(
  mouseYSpring,
  [-0.5, 0.5],
  [`-${rotateDepth}deg`, `${rotateDepth}deg`],
);
const rotateY = useTransform(
  mouseXSpring,
  [-0.5, 0.5],
  [`${rotateDepth}deg`, `-${rotateDepth}deg`],
);

const translateX = useTransform(
  mouseXSpring,
  [-0.5, 0.5],
  [`-${translateDepth}px`, `${translateDepth}px`],
);
const translateY = useTransform(
  mouseYSpring,
  [-0.5, 0.5],
  [`${translateDepth}px`, `-${translateDepth}px`],
);

const cardTransform = useMotionTemplate`translateX(${translateX}) translateY(${translateY}) translateZ(${z}px) rotateX(${rotateX}) rotateY(${rotateY}) scale(${scale})`;

const cleanupFns: Array<() => void> = [];

function bindMotionValue<T>(
  value: { get: () => T; on: (event: "change", handler: (latest: T) => void) => () => void },
  handler: (latest: T) => void,
) {
  handler(value.get());
  cleanupFns.push(value.on("change", handler));
}

onMounted(() => {
  if (cardRef.value) {
    bindMotionValue(cardTransform, (latest) => {
      cardRef.value!.style.transform = latest;
    });
  }
});

onBeforeUnmount(() => {
  cleanupFns.forEach((cleanup) => cleanup());
});

function handlePointerMove(e: PointerEvent) {
  if (e.pointerType === "touch" || calm() || !floatingCardRef.value) return;

  const rect = floatingCardRef.value.getBoundingClientRect();

  const width = rect.width;
  const height = rect.height;

  if (!width || !height) return;

  const xPct = (e.clientX - rect.left) / width - 0.5;
  const yPct = (e.clientY - rect.top) / height - 0.5;

  x.set(xPct);
  y.set(yPct);
}

function handlePointerEnter(e: PointerEvent) {
  if (e.pointerType === "touch" || calm()) return;

  scaleTarget.set(1.03);
  zTarget.set(30);
}

function resetCard() {
  x.set(0);
  y.set(0);
  scaleTarget.set(1);
  zTarget.set(0);
}
</script>

<template>
  <div
    ref="floatingCardRef"
    :class="['perspective-distant transform-3d hover:z-10 relative', props.class]"
    @pointerenter="handlePointerEnter"
    @pointermove="handlePointerMove"
    @pointerleave="resetCard"
    @pointercancel="resetCard"
  >
    <div
      ref="cardRef"
      :style="{
        transformStyle: 'preserve-3d',
        willChange: 'transform',
        boxShadow: '0 2px 6px rgb(29 27 23 / 0.06), 0 24px 40px -22px rgb(29 27 23 / 0.38)',
      }"
      class="relative h-full rounded-[22px]"
    >
      <slot />
    </div>
  </div>
</template>
