<template>
  <!-- VoiceUp always stands with ½M. ½M is set in type; swap the last span for the official logo file when there is one -->
  <span class="inline-flex items-center gap-2 sm:gap-2.5" dir="ltr">
    <svg viewBox="0 0 32 32" class="size-7" aria-hidden="true">
      <rect width="32" height="32" rx="7" fill="#84c6b2" />
      <path d="M11 7.5h10a4 4 0 0 1 4 4v6a4 4 0 0 1-4 4h-6.2L10.6 25.4a.6.6 0 0 1-1-.45V21.3A4 4 0 0 1 7 17.5v-6a4 4 0 0 1 4-4z" fill="#1d1b17" />
      <path d="M12 16.6l4-4 4 4" fill="none" stroke="#84c6b2" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
    <span class="text-[17px] font-semibold tracking-[-0.01em]">VoiceUp</span>
    <span class="h-5 w-px bg-line-strong" aria-hidden="true" />
    <span class="text-[18px] font-bold tracking-[-0.02em]">½M</span>
  </span>
</template>
